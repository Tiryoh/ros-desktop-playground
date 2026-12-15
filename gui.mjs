export async function start(guest, output, distro, manual) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 500;
  canvas.tabIndex = 0;
  canvas.style.maxWidth = '100%';
  canvas.setAttribute('aria-label', 'Turtlesim — use arrow keys to drive');
  output.before(canvas);
  const context = canvas.getContext('2d');
  setInterval(() => {
    const frame = guest.frame();
    if (frame) context.putImageData(new ImageData(frame.data, frame.width, frame.height), 0, 0);
  }, 50);
  if (manual) {
    const { desktop } = await import('/desktop.mjs');
    return desktop(guest, canvas, distro);
  }
  const launch = async binary => {
    const tty = await guest.spawn('/bin/sh', ['-c', 'exec chroot /ros /bin/bash -c "$1"', 'sh', `
      source /opt/ros/${distro}/setup.bash
      export LANG=C.UTF-8 QT_QPA_PLATFORM=linuxfb QT_QPA_FB_DISABLE_INPUT=1 QT_QPA_FONTDIR=/usr/share/fonts/truetype/dejavu
      exec /opt/ros/${distro}/lib/turtlesim/${binary}
    `]);
    tty.output.pipeThrough(new TextDecoderStream()).pipeTo(new WritableStream({
      write(text) { output.append(text); },
    })).catch(error => output.append(String(error)));
    tty.ended.then(end => output.append(`${binary} ended: ${JSON.stringify(end)}\n`));
    return tty;
  };
  const [, keyboard] = await Promise.all([launch('turtlesim_node'), launch('turtle_teleop_key')]);
  const codes = { ArrowUp: 'A', ArrowDown: 'B', ArrowRight: 'C', ArrowLeft: 'D' };
  canvas.onkeydown = event => {
    if (!Object.hasOwn(codes, event.key)) return;
    event.preventDefault();
    keyboard.write(`\x1b[${codes[event.key]}`).catch(error => output.append(String(error)));
  };
  canvas.focus();
  output.append('Focus the display and use the arrow keys.\n');
}
