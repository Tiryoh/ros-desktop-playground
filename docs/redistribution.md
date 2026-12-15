# Screenshot credit and runtime redistribution

## README screenshot

The [published screenshot](images/lyrical-desktop.png) already reproduces the **Jazzy Jalisco** turtle, rotated clockwise on the blue canvas.[12] Lyrical is the running ROS distribution, not the sprite name: turtlesim selects an image at random.[10]

The silhouette matches `jazzy.png` rotated 90° (excluding the trail rows).[11] The local Lyrical archive's `share/turtlesim/images/jazzy.png`, the 1.10.9 source image and ROS artwork's `JazzyJalisco_turtlesim_icon.png` have identical SHA-256: `fea92e50cc3219b22585378345ce5e12c1f5c27675de004cd4ff2c930822964b`.[11][12]

ROS credits Joshua Ellingson for distribution illustrations; this is a series credit, not separate confirmation of who prepared the sprite.[9]
The artwork repository specifies **CC BY-NC 4.0** and points to ROS trademark policy; the turtlesim package's BSD declaration is not a substitute.[2][1]
Keep the credit, source and license links with copies, identify changes, avoid implying endorsement and do not impose additional restrictions on the artwork.[3]
The license limits use to noncommercial purposes; attribution alone does not resolve whether this publication or a downstream use qualifies.[3]
Review that question now, independently of any demo; if the use is not covered, obtain permission or replace the depiction with cleared artwork.[3] The capture shows terminal output, not a distribution of the xterm.js or Qt binaries.

## Future runtime

Publish the project sources separately from the runtime. The [MIT license](../LICENSE) covers this project's own code. It does not clear a hosted demo, an offline bundle or a mirror of `.images/`. Treat downloads to a visitor's browser as distribution for this review, even when split into blocks.

### Browser assets

Versions below match `package-lock.json` and the installed manifests. The installed xterm license and unkernel third-party notice matched upstream byte for byte.[4][5]

- `@xterm/xterm` 6.0.0: include `node_modules/@xterm/xterm/LICENSE` with `xterm.mjs` and `xterm.css`, preserving notices for the xterm.js authors, SourceLair Private Company and Christopher Jeffrey.[4]
- `unkernel` 0.3.0-261211-8c60aa6: `node_modules/unkernel/package.json` declares `MIT AND GPL-2.0-only`, not a choice of licenses. Review `LICENSE-MIT` and `THIRD-PARTY.md` against the files actually served.[5]
- Retain the SDK MIT notice. Upstream describes its own non-SDK core as GPL-2.0-or-later and lists Linux 7.3 and Alpine BusyBox 1.37.0 in `unkernel.wasm`; reconcile file-level terms with the manifest rather than applying one label to all files.[5]
- Audit what `server.mjs` exposes, not just the boot trace: `/sdk/` also permits installed `virgl.mjs`, `virgl.wasm`, `kwvk-naga.wasm` and chunks. Restrict the release to reviewed files or include their separate terms and notices too.[5]
- Even for the base shell, include GPLv2 text and notices and provide equivalent access at the same download location to complete matching source, including patches, configuration and build/install scripts (§3); a moving branch is insufficient.[6]

### Docker-derived files

Local ARM64 snapshots, not promises about future tag contents (`usr/lib/os-release`, turtlesim `package.xml`, QtCore filenames and platform plugins in `.images/`):

| Archive | Ubuntu | turtlesim | QtCore | Platform plugin |
| --- | --- | --- | --- | --- |
| `turtlesim.tar` | 26.04.1 LTS | 1.10.9 | 6.10.2 | `qt6/plugins/platforms/libqlinuxfb.so` |
| `jazzy-turtlesim.tar` | 24.04.5 LTS | 1.8.4 | 5.15.13 | `qt5/plugins/platforms/libqlinuxfb.so` |

Both local manifests say BSD, as does upstream 1.10.9.[1] Preserve applicable code notices, conditions and disclaimers; check **every** shipped sprite separately, including ones never shown in the README.[2][10]

For each Qt module and plugin, verify the exact package license and selected option.[7] Where using LGPLv3, include notices and license texts, provide matching library source including modifications, allow reverse engineering for debugging modifications and verify users can replace or relink and run the result with required installation information.[7] Dynamic linking alone is not verification.[7]

Do not assume the unmodified Ubuntu image policy covers these selected and combined files.[8] Canonical describes approval for modified versions associated with its marks, otherwise trademark replacement and recompilation, while preserving individual open-source license rights.[8] Determine applicability to these exports before release.[8]

1. Record the ARM64 image digests for both `ros` and `tiryoh/ros2-desktop-vnc` and inventory the exact packages and files from each export **before** selection. Include files not owned by a package.
2. Map every shipped file to its copyright, license, notices and any corresponding source.[4][6][7] `gui-libs.py` follows ELF dependencies and symlinks but does not collect their `/usr/share/doc/*/copyright` files as a set. Include DejaVu Sans and transitive libraries in the review.
3. Check the applicable registry terms and Ubuntu redistribution and trademark conditions for the modified filesystem. Inspect exports for credentials, machine identifiers, histories and logs. Stage only reviewed assets in a clean release directory, not the build cache or intermediate desktop tar.

**Unverified:** the complete package inventory, image-specific rights, notices, matching source bundles and privacy of generated files. Do not redistribute generated images or serve the runtime publicly on the strength of this checklist.

## Sources

[1] https://raw.githubusercontent.com/ros/ros_tutorials/1.10.9/turtlesim/package.xml
[2] https://raw.githubusercontent.com/ros-infrastructure/artwork/master/README.md
[3] https://creativecommons.org/licenses/by-nc/4.0
[4] https://raw.githubusercontent.com/xtermjs/xterm.js/6.0.0/LICENSE
[5] https://raw.githubusercontent.com/pithings/unkernel/8c60aa6/THIRD-PARTY.md
[6] https://www.gnu.org/licenses/old-licenses/gpl-2.0.en.html
[7] https://www.qt.io/development/open-source-lgpl-obligations
[8] https://ubuntu.com/legal/intellectual-property-policy
[9] https://www.ros.org/blog/media
[10] https://raw.githubusercontent.com/ros/ros_tutorials/1.10.9/turtlesim/src/turtle_frame.cpp
[11] https://raw.githubusercontent.com/ros/ros_tutorials/1.10.9/turtlesim/images/jazzy.png
[12] https://raw.githubusercontent.com/ros-infrastructure/artwork/master/distributions/jazzy/JazzyJalisco_turtlesim_icon.png