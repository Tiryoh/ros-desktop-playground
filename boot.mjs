const status = document.querySelector('#status');
const output = document.querySelector('#output');
const input = document.querySelector('input');

try {
  const { createKernel } = await import('/sdk/web.mjs');
  const manual = location.pathname.endsWith('desktop');
  const profile = location.pathname.slice(1).replace('desktop', 'turtlesim');
  const gui = profile.endsWith('turtlesim');
  const distro = profile === 'turtlesim' ? 'lyrical' : profile.split('-')[0];
  let mounts;
  let python;
  if (distro && location.hash !== '#tar') {
    const index = await fetch(`/${profile}.json`);
    if (index.ok) {
      const { archiveFs, download } = await import('/archive.mjs');
      const manifest = await index.json();
      mounts = { '/lower': { fs: archiveFs(manifest), readOnly: true } };
      if ((!gui || manual) && manifest.python) {
        python = new ReadableStream({
          async pull(controller) {
            const hashes = manifest.python.splice(0, 8);
            if (!hashes.length) return controller.close();
            for (const bytes of await Promise.all(hashes.map(download))) controller.enqueue(bytes);
          },
        });
      }
    } else if (index.status !== 404) throw Error(`Archive index: ${index.status}`);
  }
  const guest = await createKernel(distro ? {
    mounts, memoryMiB: 1792, display: gui && { width: 500, height: 500 },
  } : {});
  let run = command => guest.exec('/bin/sh', ['-c', command]);
  if (distro) {
    status.textContent = `Booting ${distro}…`;
    if (mounts) {
      const dirs = await run('mkdir /ros /upper /work');
      if (dirs.exitCode !== 0) throw Error(dirs.stderr);
      if (python) await unpack(guest, python, '/upper');
      const overlay = await run('mount -t overlay overlay -o lowerdir=/lower,upperdir=/upper,workdir=/work /ros');
      if (overlay.exitCode !== 0) throw Error(overlay.stderr);
    } else {
      const image = await fetch(`/${profile}.tar`);
      if (!image.ok) throw Error(`Missing ${profile}.tar`);
      await unpack(guest, image.body, '/ros');
    }
    const init = await run(`set -e
      for dir in proc sys dev; do mount --bind /$dir /ros/$dir; done
      mount -t tmpfs tmpfs /ros/dev/shm
      ip link set lo up
    `);
    if (init.exitCode !== 0) throw Error(init.stderr);
    // Avoid scanning every ament package across 9p on each shell startup.
    const prefix = `/opt/ros/${distro}`;
    const setup = mounts ? `
      export ROS_VERSION=2 ROS_PYTHON_VERSION=3 ROS_DISTRO=${distro} AMENT_PREFIX_PATH=${prefix}
      export PATH=${prefix}/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin
      export LD_LIBRARY_PATH=${prefix}/lib/aarch64-linux-gnu:${prefix}/lib
      export PYTHONPATH=${prefix}/lib/python${distro === 'jazzy' ? '3.12' : '3.14'}/site-packages
    ` : `source ${prefix}/setup.bash`;
    const config = await guest.exec('/bin/sh', ['-c', 'cat > /ros/tmp/playground.bash'], { input: setup });
    if (config.exitCode !== 0) throw Error(config.stderr);
    run = command => guest.exec('/bin/sh', ['-c',
      'exec chroot /ros /bin/bash -c "$1"', 'sh',
      `source /tmp/playground.bash && ${command}`]);
    const check = await run(gui ? 'command -v ros2' : 'python3 -c "import rclpy; print(rclpy.__file__)"');
    if (check.exitCode !== 0) throw Error(check.stderr || JSON.stringify(check));
    output.textContent = check.stdout;
  }
  const probe = await run('uname -srm');
  if (probe.exitCode !== 0 || !/^Linux .+ aarch64$/.test(probe.stdout.trim())) {
    throw new Error(probe.stderr || probe.stdout || 'ARM64 probe failed');
  }
  output.append(probe.stdout);
  if (gui) {
    const { start } = await import('/gui.mjs');
    await start(guest, output, distro, manual);
    if (manual) input.form.hidden = true;
  }
  status.textContent = 'Guest ready';
  input.disabled = false;
  if (!gui) input.focus();
  input.form.onsubmit = async event => {
    event.preventDefault();
    const command = input.value;
    input.disabled = true;
    input.value = '';
    output.append(`$ ${command}\n`);
    try {
      const result = await run(command);
      output.append(result.stdout, result.stderr);
      if (result.exitCode !== 0) output.append(`Exit: ${result.exitCode ?? `signal ${result.signal}`}\n`);
    } catch (error) {
      output.append(`${error}\n`);
    } finally {
      input.disabled = false;
      input.focus();
    }
  };
} catch (error) {
  status.textContent = 'Boot failed';
  output.textContent = String(error);
}

async function unpack(guest, body, dir) {
  const tar = await guest.spawn('/bin/sh', ['-ec', 'mkdir -p "$1"; tar -xf - -C "$1"', 'sh', dir], { pty: false });
  const [, errors, end, transfer] = await Promise.all([
    tar.stdout.cancel(), new Response(tar.stderr).text(), tar.ended,
    body.pipeTo(tar.stdin).catch(error => error),
  ]);
  if (transfer || end.code !== 0) throw Error(errors || transfer || JSON.stringify(end));
}