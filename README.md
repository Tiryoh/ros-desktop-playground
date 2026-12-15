# ROS Desktop Playground

Run ARM64 Linux and ROS 2 inside Chrome using [unkernel](https://github.com/pithings/unkernel). The local server serves assets, not a remote desktop. Docker is needed to **build** ROS archives, not to run prepared ones.

## Run locally

Use Node.js 26 and a recent desktop Chrome. From the repository root:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm start
```

Open [the base Linux shell](http://127.0.0.1:8080/) and try `uname -a`. The server listens on IPv4 loopback only. For ROS, generate the archives below or place trusted, matching archives in `.images/` before opening these pages:

| Path | Archive | What runs |
| --- | --- | --- |
| `/lyrical` | `lyrical.tar` | Lyrical shell with ROS sourced |
| `/turtlesim` | `turtlesim.tar` | Lyrical `turtlesim_node` and `turtle_teleop_key` |
| `/jazzy` | `jazzy.tar` | Jazzy shell with ROS sourced |
| `/jazzy-turtlesim` | `jazzy-turtlesim.tar` | Jazzy turtlesim and teleop |

Click the display and use the arrow keys after the turtle appears. Qt writes directly to the guest framebuffer; this demo does not start a desktop environment. Each command in the input field runs in a fresh shell. Reloading discards guest state.

## Generate images

On Linux with Docker, Python 3, GNU tar and binutils (`readelf`):

```sh
sh build-ros.sh lyrical
sh build-gui.sh
# Or build the Jazzy pair:
sh build-ros.sh jazzy
sh build-gui.sh jazzy
```

The scripts export ARM64 containers without executing them on the host. The GUI builder selects turtlesim, fonts, the Qt LinuxFB plugin and linked libraries from `tiryoh/ros2-desktop-vnc` for use with the official `ros` core image. VNC is not used at runtime. Allow space for Docker layers and the uncompressed desktop export (about 11 GiB for Lyrical). Lyrical core and GUI archives are about 600 and 676 MiB respectively. Generated files are ignored by Git. Check third-party licenses before redistribution.

## Verify

```sh
npm test
ROS_TEST=lyrical npm test
ROS_TEST=turtlesim npm test
ROS_TEST=jazzy npm test
ROS_TEST=jazzy-turtlesim npm test
```

Set `CHROME` to a Chrome executable if `google-chrome` is not on PATH. Tests launch headless Chrome with an isolated profile. They check the ARM64 kernel, a unique message between `ros2 topic pub` and `echo` over Fast DDS in one guest, or a frame change after keyboard input. These are separate test modes.

## Limits

See [MVP criteria](docs/mvp.md) for required transfer and interaction tests.

ROS runs in a chroot inside the bundled Linux guest, not a full Ubuntu boot. Each ROS page reserves 1792 MiB of guest memory and streams its tar into memory at startup. Expect tens of seconds before the first command. No host ROS networking or persistence is configured. Do not expose the development server publicly. Rolling and Noetic are not implemented.
