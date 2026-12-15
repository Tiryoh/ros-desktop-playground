# Before distributing a demo

Publish the project sources separately from the runtime. The [MIT license](../LICENSE) covers this project's own code. It does not clear a hosted demo, an offline bundle or a mirror of `.images/`. Treat downloads to a visitor's browser as distribution for this review, even when split into blocks.

## Browser assets

The following references are to the upstream files installed by `npm ci` under `node_modules/`:

- `@xterm/xterm` 6.0.0: retain all copyright lines and the permission notice from `@xterm/xterm/LICENSE` with copies of the terminal assets.
- `unkernel` 0.3.0-261211-8c60aa6: `unkernel/package.json` declares `MIT AND GPL-2.0-only`, not a choice of licenses. `unkernel/README.md` distinguishes the MIT JavaScript SDK from the packaged Linux kernel and BusyBox. Review `unkernel/LICENSE-MIT` and `unkernel/THIRD-PARTY.md` against the files actually served.
- For GPLv2 binaries, plan to offer complete matching source, including applicable patches and build/install scripts, alongside the binaries. `unkernel/LICENSE` §3 describes this option as “equivalent access to copy the source code from the same place”. A link to a moving upstream branch does not identify the source for this build. This check applies even to the base shell without ROS.

## Docker-derived files

1. Record the ARM64 image digests for both `ros` and `tiryoh/ros2-desktop-vnc` and inventory the exact packages and files from each export **before** selection. Include files not owned by a package.
2. Map every shipped file to its copyright, license, notices and any corresponding source. `gui-libs.py` follows ELF dependencies and symlinks but does not collect their `/usr/share/doc/*/copyright` files as a set. Check turtlesim resources, DejaVu Sans, Qt 5 (Jazzy) or Qt 6 (Lyrical), the LinuxFB plugin and transitive libraries separately. Check library replacement and relinking requirements where LGPL applies.
3. Check the applicable registry terms and Ubuntu redistribution and trademark conditions for the modified filesystem. Inspect exports for credentials, machine identifiers, histories and logs. Stage only reviewed assets in a clean release directory, not the build cache or intermediate desktop tar.

**Unverified:** the complete package inventory, image-specific rights, notices, matching source bundles and privacy of generated files. Do not redistribute generated images or serve the runtime publicly on the strength of this checklist.