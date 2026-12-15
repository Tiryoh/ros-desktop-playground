# Where ROS runs

The loopback Node server supplies files. Chrome runs an ARM64 Linux guest through unkernel. The base shell needs no ROS image. On ROS routes the guest runs programs in a `/ros` chroot, not a second kernel or a remote Docker container. The two desktop terminals share this filesystem and can communicate through ROS in the same guest.

## From an archive to a running guest

1. **Build locally.** Export a core filesystem. For GUI routes, `gui-libs.py` selects turtlesim, fonts, the Qt LinuxFB plugin and runtime dependencies from the desktop export. The browser does not connect to a VNC server.
2. **Pack.** `pack.py` produces a compressed index and content-addressed blocks. Keep the index and its blocks together. Regenerate the index after replacing a tar.
3. **Boot.** With an index, the guest reads the lower filesystem over 9p. The browser requests compressed blocks as needed; CLI and manual desktop routes also preload selected Python files. Without an index, or with `#tar`, expect a full archive download.
4. **Reload.** The writable overlay disappears. Cached blocks may survive, but Linux and the nodes still start again. A small repeat transfer does not imply a fast resume. See [storage alternatives](adr/0001-on-demand-guest-files.md) and [measurements](mvp.md).

## Which window gets the keys?

`gui.mjs` copies the guest framebuffer to a canvas every 50 ms. This is a polling interval, not a guaranteed frame rate. Qt draws directly to LinuxFB with Qt input disabled.

- **Automatic:** the page starts both executables and forwards arrow keys from the focused canvas to the teleop terminal.
- **Manual:** `desktop.mjs` connects each xterm.js pane to a separate interactive Bash PTY. The canvas only displays output. Launch the node in Terminal 1, then run teleop and keep focus in Terminal 2. A blank canvas before launch is expected.

The separate command field starts a fresh shell per submission. Use a desktop terminal when shell state must survive between commands.