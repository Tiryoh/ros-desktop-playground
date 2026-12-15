const status = document.querySelector('#status');
const output = document.querySelector('#output');
const input = document.querySelector('input');

try {
  const { createKernel } = await import('/sdk/web.mjs');
  const manual = location.pathname.endsWith('desktop');
  const profile = location.pathname.slice(1).replace('desktop', 'turtlesim');
  const gui = profile.endsWith('turtlesim');
  const distro = profile === 'turtlesim' ? 'lyrical' : profile.split('-')[0];
  const guest = await createKernel(distro ? {
    memoryMiB: 1792, display: gui && { width: 500, height: 500 },
  } : {});
  let run = command => guest.exec('/bin/sh', ['-c', command]);
  if (distro) {
    status.textContent = `Booting ${distro}…`;
    const image = await fetch(`/${profile}.tar`);
    if (!image.ok) throw Error(`Missing ${profile}.tar`);
    const unpack = await guest.spawn('/bin/sh', ['-ec', `
      mkdir /ros
      tar -xf - -C /ros
      for dir in proc sys dev; do mount --bind /$dir /ros/$dir; done
      mount -t tmpfs tmpfs /ros/dev/shm
      ip link set lo up
    `], { pty: false });
    const [, errors, end, transfer] = await Promise.all([
      unpack.stdout.cancel(), new Response(unpack.stderr).text(), unpack.ended,
      image.body.pipeTo(unpack.stdin).catch(error => error),
    ]);
    if (transfer || end.code !== 0) throw Error(errors || transfer || JSON.stringify(end));
    run = command => guest.exec('/bin/sh', ['-c',
      'exec chroot /ros /bin/bash -c "$1"', 'sh',
      `source /opt/ros/${distro}/setup.bash && ${command}`]);
    const check = await run('python3 -c "import rclpy; print(rclpy.__file__)"');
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