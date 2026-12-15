import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { playground } from './server.mjs';

// Chrome's debugging pipe uses NUL-delimited JSON, with no listening TCP port.
function debuggerPipe(browser) {
  let id = 0;
  let buffer = '';
  const pending = new Map();
  browser.stdio[4].setEncoding('utf8').on('data', chunk => {
    const messages = (buffer + chunk).split('\0');
    buffer = messages.pop();
    for (const message of messages) {
      const reply = JSON.parse(message);
      pending.get(reply.id)?.(reply);
      pending.delete(reply.id);
    }
  });
  return (method, params, sessionId) => new Promise((resolve, reject) => {
    pending.set(++id, reply => reply.error ? reject(Error(reply.error.message)) : resolve(reply.result));
    browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
}

const missing = process.env.EXPECT_MISSING_SDK === '1';
const distro = process.env.ROS_TEST || '';
const repeat = process.env.MEASURE === '1';
test(missing ? 'Chrome reports missing SDK' : 'Chrome runs ARM64 Linux commands', { timeout: repeat ? 600000 : distro ? 240000 : 60000 }, async t => {
  const server = playground().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const profile = await mkdtemp('.chrome-');
  const browser = spawn(process.env.CHROME || 'google-chrome', [
    '--headless', '--disable-background-networking', '--no-first-run', '--disable-sync',
    '--remote-debugging-pipe', `--user-data-dir=${process.cwd()}/${profile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  t.after(async () => {
    if (browser.kill()) await once(browser, 'exit');
    await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  });
  await once(browser, 'spawn');
  const send = debuggerPipe(browser);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const sockets = new Set();
  server.on('connection', socket => sockets.add(socket));
  const bytes = () => [...sockets].reduce((sum, socket) => sum + socket.bytesWritten, 0);
  const requests = [];
  server.on('request', req => requests.push(req.url));
  for (const visit of repeat ? ['cold', 'repeat'] : ['cold']) {
    const start = bytes();
    requests.length = 0;
    const report = (stage, ms) => console.log(JSON.stringify({
      distro, visit, stage, ms: Math.round(ms), httpBytes: bytes() - start,
      chunks: requests.filter(path => path.startsWith('/chunks/')).length,
      tar: requests.some(path => path.endsWith('.tar')),
    }));
    const clock = performance.now();
    const progress = setInterval(() => report('in progress', performance.now() - clock), 30000);
    try {
      await exercise(send, origin, report);
    } finally {
      clearInterval(progress);
    }
    if (repeat && distro && !missing) {
      const profile = distro.replace('desktop', 'turtlesim');
      const tar = process.env.FULL_TAR ? `/${profile}.tar` : null;
      const hashes = !tar && visit === 'cold'
        ? JSON.parse(gunzipSync(await readFile(`.images/${profile}.json.gz`))).hashes : [];
      checkTransfer(requests, visit, hashes, tar);
    }
  }
});

function checkTransfer(requests, visit, hashes, tar) {
  const chunks = new Set(requests.filter(path => path.startsWith('/chunks/')));
  if (tar) {
    assert.ok(requests.includes(tar), `Expected ${tar} on ${visit}`);
    assert.equal(chunks.size, 0, 'Unexpected blocks in tar baseline');
    return;
  }
  assert.ok(!requests.some(path => path.endsWith('.tar')), 'Unexpected tar fallback');
  if (visit === 'repeat') return assert.equal(chunks.size, 0, 'Blocks requested on revisit');
  // Python bundle requests do not count toward coverage of the root archive.
  const root = new Set(hashes);
  const fetched = [...root].filter(hash => chunks.has(`/chunks/${hash}`)).length;
  assert.ok(fetched > 0 && fetched < root.size, `Cold visit requested ${fetched}/${root.size} root blocks`);
}

test('indexed visits fetch a subset of root blocks once', () => {
  const hashes = ['a', 'a', 'b'];
  const cold = paths => checkTransfer(paths, 'cold', hashes, null);
  cold(['/chunks/a', '/chunks/a', '/chunks/python']);
  assert.throws(() => cold(['/chunks/python']), /0\/2 root blocks/);
  assert.throws(() => cold(['/chunks/a', '/chunks/b']), /2\/2 root blocks/);
  assert.throws(() => cold(['/chunks/a', '/guest.tar']), /tar fallback/);
  checkTransfer([], 'repeat', [], null);
  assert.throws(() => checkTransfer(['/chunks/python'], 'repeat', [], null), /revisit/);
});

test('tar baseline requires the archive and no blocks on both visits', () => {
  for (const visit of ['cold', 'repeat']) {
    const baseline = paths => checkTransfer(paths, visit, [], '/guest.tar');
    baseline(['/guest.tar']);
    assert.throws(() => baseline([]), /Expected/);
    assert.throws(() => baseline(['/guest.tar', '/chunks/a']), /Unexpected blocks/);
  }
});

async function exercise(send, origin, report) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  const capture = !repeat && distro.endsWith('desktop') && process.env.DESKTOP_PNG;
  if (capture) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1200, height: 900, deviceScaleFactor: 1, mobile: false,
    }, sessionId);
  }
  const start = performance.now();
  await send('Page.navigate', { url: `${origin}/${distro}${process.env.FULL_TAR ? '#tar' : ''}` }, sessionId);
  async function evaluate(expression) {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
    assert.ok(!reply.exceptionDetails, reply.exceptionDetails?.exception?.description);
    return reply.result.value;
  }
  const status = await evaluate(`(async () => {
    while (!document.querySelector('#status') || document.querySelector('#status').textContent.startsWith('Booting')) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    return document.querySelector('#status').textContent;
  })()`);
  const output = await evaluate(`document.querySelector('pre').textContent`);
  assert.equal(await evaluate('crossOriginIsolated'), true);
  assert.equal(status, missing ? 'Boot failed' : 'Guest ready', output);
  if (missing) return assert.match(output, /web\.mjs/);
  assert.match(output, /^Linux .+ aarch64/m);
  if (distro) assert.ok(output.includes(`/opt/ros/${distro.startsWith('jazzy') ? 'jazzy' : 'lyrical'}/`));
  console.log(output.trim());
  report('shell', performance.now() - start);
  const manual = distro.endsWith('desktop');
  if (manual) {
    for (const [i, name] of ['turtlesim_node', 'turtle_teleop_key'].entries()) {
      await evaluate(`document.querySelectorAll('.xterm-helper-textarea')[${i}].focus()`);
      await send('Input.insertText', { text: `ros2 run turtlesim ${name}` }, sessionId);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }, sessionId);
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }, sessionId);
    }
  }
  if (manual || distro.endsWith('turtlesim')) {
    const screen = () => evaluate(`(() => {
      const canvas = document.querySelector('canvas');
      const pixels = canvas.getContext('2d').getImageData(0,0,500,500).data;
      let blue = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i+2] > pixels[i]+60) blue++;
      const log = [...document.querySelectorAll('pre, .xterm-rows')].map(el => el.textContent).join(' ').replaceAll('\\u00a0', ' ');
      return { blue, png: canvas.toDataURL(), log };
    })()`);
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    let before;
    for (let i = 0; i < 90; i++) {
      before = await screen();
      if ((before.blue > 150000 && before.log.includes('Reading from keyboard')) || before.log.includes('ended:')) break;
      await delay(1000);
    }
    assert.ok(before.blue > 150000, before.log);
    assert.match(before.log, /Reading from keyboard/);
    report('controls', performance.now() - start);
    await delay(3000);
    before = await screen();
    for (let i = 0; i < 6; i++) {
      for (const type of ['keyDown', 'keyUp']) {
        await send('Input.dispatchKeyEvent', { type, key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 }, sessionId);
      }
      await delay(500);
      if (capture && i === 1) {
        // Show movement before the turtle hits the edge of the canvas.
        const { data } = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
        await writeFile(capture, Buffer.from(data, 'base64'), { flag: 'wx' });
      }
    }
    const after = await screen();
    assert.ok(after.blue > 150000 && before.png !== after.png && !after.log.includes('ended:'), after.log);
    assert.match(before.log, /Spawning turtle \[turtle1\]/);
    assert.match(after.log, /Reading from keyboard/);
    console.log(after.blue, 'blue pixels after ArrowUp, frame changed');
    report('movement verified', performance.now() - start);

    await send('Target.closeTarget', { targetId });
    return;
  }
  const command = text => evaluate(`(async () => {
    const input = document.querySelector('input');
    input.value = ${JSON.stringify(text)};
    input.form.requestSubmit();
    while (input.disabled) await new Promise(resolve => setTimeout(resolve, 50));
    return document.querySelector('pre').textContent;
  })()`);
  assert.match(await command('cat /proc/sys/kernel/ostype'), /^Linux$/m);
  if (distro) {
    const message = `hello-${crypto.randomUUID()}`;
    const result = await command(`export RMW_IMPLEMENTATION=rmw_fastrtps_cpp; timeout 150 ros2 topic echo --once /chatter std_msgs/msg/String & listener=$!; timeout 150 ros2 topic pub --once -w 1 /chatter std_msgs/msg/String '{data: ${message}}'; wait "$listener"`);
    assert.ok(result.split('\n').includes(`data: ${message}`), result);
    console.log(`DDS listener received: ${message}`);
    report('DDS received', performance.now() - start);
  }
  await send('Target.closeTarget', { targetId });
}
