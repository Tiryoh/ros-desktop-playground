import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { cpus, release, totalmem } from 'node:os';

const output = process.argv[2];
if (!output) throw Error('Specify a new output directory');
const text = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
const environment = {
  commit: text('git', 'rev-parse', 'HEAD'), node: process.version,
  chrome: text(process.env.CHROME || 'google-chrome', '--version'),
  platform: `${process.platform} ${release()} ${process.arch}`,
  cpu: cpus()[0].model, logicalCPUs: cpus().length, memoryBytes: totalmem(),
};
mkdirSync(output, { recursive: true });
for (const route of ['desktop#tar', 'desktop', 'jazzy-desktop', 'turtlesim', 'jazzy-turtlesim']) {
  for (let pair = 1; pair <= 5; pair++) {
    const file = `${output}/${route.replace('#', '-')}-${pair}.json`;
    if (existsSync(file)) throw Error(`Refusing to replace ${file}`);
    const started = new Date();
    const env = { ...process.env, ROS_TEST: route.split('#')[0], MEASURE: '1',
      FULL_TAR: route.endsWith('#tar') ? '1' : '', EXPECT_MISSING_SDK: '', DESKTOP_PNG: '' };
    const { stdout, stderr, status, error } = spawnSync(process.execPath,
      ['--test', '--test-reporter=tap', 'browser.test.mjs'], { env, encoding: 'utf8' });
    const samples = stdout.split('\n').filter(line => line.startsWith('# {"distro":'))
      .map(line => JSON.parse(line.slice(2))).filter(row => row.stage !== 'in progress');
    const controls = samples.filter(row => row.stage === 'controls');
    const passed = status === 0 && controls.map(row => row.visit).join() === 'cold,repeat'
      && controls.every(row => row.tar === Boolean(env.FULL_TAR));
    writeFileSync(file, JSON.stringify({ ...environment, route, pair, started, status, passed, samples }, null, 2) + '\n', { flag: 'wx' });
    console.log(file, passed);
    if (!passed) {
      console.error(error, stdout, stderr);
      process.exitCode = 1;
    }
  }
}
