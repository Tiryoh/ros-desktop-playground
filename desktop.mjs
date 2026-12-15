import { Terminal } from '/xterm.mjs';

export async function desktop(guest, canvas, distro) {
  const workspace = document.createElement('main');
  workspace.className = 'desktop';
  canvas.before(workspace);
  canvas.setAttribute('aria-label', 'Guest framebuffer');
  canvas.removeAttribute('tabindex');
  workspace.append(canvas);
  const sheets = ['/xterm.css', '/desktop.css'].map(href => new Promise((resolve, reject) => {
    const link = document.createElement('link');
    Object.assign(link, { rel: 'stylesheet', href, onload: resolve, onerror: reject });
    document.head.append(link);
  }));
  await Promise.all(sheets);
  const terminals = await Promise.all(['turtlesim_node', 'turtle_teleop_key'].map(async (name, i) => {
    const pane = document.createElement('section');
    const header = document.createElement('header');
    header.textContent = `Terminal ${i + 1}  ·  ros2 run turtlesim ${name}`;
    const body = document.createElement('div');
    pane.append(header, body);
    workspace.append(pane);
    const term = new Terminal({
      cols: 64, rows: 13, fontSize: 13, cursorBlink: true,
      theme: { background: '#08131a', foreground: '#edf7fc', cursor: '#82ecd1' },
    });
    term.open(body);
    pane.onclick = () => term.focus();
    const tty = await guest.spawn('/bin/sh', ['-c', `
      export TERM=xterm-256color LANG=C.UTF-8 HOME=/root PS1='${distro}:${i + 1} $ '
      export QT_QPA_PLATFORM=linuxfb QT_QPA_FB_DISABLE_INPUT=1 QT_QPA_FONTDIR=/usr/share/fonts/truetype/dejavu
      exec chroot /ros /bin/bash --rcfile /opt/ros/${distro}/setup.bash -i
    `], { cols: term.cols, rows: term.rows });
    const keyboard = term.onData(text => tty.write(text).catch(error => term.writeln(String(error))));
    tty.output.pipeTo(new WritableStream({
      write(bytes) { return new Promise(resolve => term.write(bytes, resolve)); },
    })).catch(error => term.writeln(String(error))).finally(() => {
      keyboard.dispose();
      term.writeln('\r\nShell closed. Reload to restart the guest.');
    });
    return term;
  }));
  terminals[0].focus();
}
