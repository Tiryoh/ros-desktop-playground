# ROS Desktop Playground

Run ARM64 Linux and ROS 2 inside Chrome using [unkernel](https://github.com/pithings/unkernel). The local server serves assets, not a remote desktop. Docker is needed to **build** ROS archives, not to run prepared ones.

Start with `/` for Linux alone, `/turtlesim` to drive the turtle immediately after startup, or `/desktop` to launch both ROS nodes yourself. **Only `/` works without preparing guest data.** See [how it works](docs/architecture.md) and [preliminary transfer measurements](docs/mvp.md).

![Lyrical turtlesim with two guest terminals in Chrome](docs/images/lyrical-desktop.png)

Turtle in the screenshot: [Jazzy Jalisco](https://raw.githubusercontent.com/ros-infrastructure/artwork/master/distributions/jazzy/JazzyJalisco_turtlesim_icon.png), shown rotated in turtlesim. [ROS distribution illustrations by Joshua Ellingson](https://www.ros.org/blog/media/); [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), not MIT. See [image credit and reuse limits](docs/redistribution.md#readme-screenshot).

[Five-run benchmarks and raw data](docs/benchmarks/0001-initial-poc.md) · [Reproduce the measurements](docs/benchmarks/README.md)

## Run locally

Use Node.js 26 and a recent desktop Chrome. From the repository root:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm start
```

Open [the base Linux shell](http://127.0.0.1:8080/) and try `uname -a`. The server listens on IPv4 loopback only. For ROS, generate the images below or provide trusted matching indexes (`.json.gz`) and `.images/chunks/`. The archives listed here are also usable as a slower fallback.

| Path | Archive | What runs |
| --- | --- | --- |
| `/lyrical` | `lyrical.tar` | Lyrical shell with ROS environment |
| `/turtlesim` | `turtlesim.tar` | Lyrical `turtlesim_node` and `turtle_teleop_key` |
| `/jazzy` | `jazzy.tar` | Jazzy shell with ROS environment |
| `/jazzy-turtlesim` | `jazzy-turtlesim.tar` | Jazzy turtlesim and teleop |
| `/desktop` | `turtlesim.tar` | Lyrical manual launch |
| `/jazzy-desktop` | `jazzy-turtlesim.tar` | Jazzy manual launch |

For the automatic demos, click the display and use the arrow keys after the turtle appears. Each command in the input field runs in a fresh shell.

For [Lyrical desktop](http://127.0.0.1:8080/desktop) or [Jazzy desktop](http://127.0.0.1:8080/jazzy-desktop), wait for the two Bash prompts. The display starts blank.

1. Terminal 1: `ros2 run turtlesim turtlesim_node`
2. Terminal 2: `ros2 run turtlesim turtle_teleop_key`
3. Keep focus in **Terminal 2** and press arrow keys. Use Ctrl+C in each terminal to stop its process.

Both terminals are persistent PTYs in one guest. The browser tiles xterm.js panes alongside a single Qt LinuxFB display; this is not a guest X11 window manager. Reloading discards guest state.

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

The builders run `pack.py` after exporting each tar. To index existing archives without Docker:

```sh
python3 pack.py .images/lyrical.tar .images/turtlesim.tar
python3 pack.py .images/jazzy.tar .images/jazzy-turtlesim.tar
```

Each index points at immutable, gzip-compressed 256 KiB blocks shared by content hash. Chrome fetches them as Linux reads the 9p lower layer. CLI and desktop profiles also preload a Python subset to reduce small-file round trips. The writable overlay is temporary. Rebuild the index whenever its archive changes. Missing indexes or `#tar` in the URL select full transfer. Site data can be evicted; the cache is not offline storage.

## Verify

```sh
npm test
ROS_TEST=lyrical npm test
ROS_TEST=turtlesim npm test
ROS_TEST=jazzy npm test
ROS_TEST=jazzy-turtlesim npm test
MEASURE=1 ROS_TEST=desktop npm test
MEASURE=1 ROS_TEST=jazzy-desktop npm test
FULL_TAR=1 MEASURE=1 ROS_TEST=desktop npm test
```

Set `CHROME` to a Chrome executable if `google-chrome` is not on PATH. Tests launch headless Chrome with an isolated profile. They check the ARM64 kernel, a unique message between `ros2 topic pub` and `echo` over Fast DDS in one guest, or a frame change after keyboard input. These are separate test modes.

## Limits

The [MIT license](LICENSE) applies to this project's code, not the complete runtime. See the [redistribution checklist](docs/redistribution.md) before sharing generated files or hosting even the base Linux demo.

ROS runs in a chroot inside the bundled Linux guest, not a full Ubuntu boot. Each ROS page reserves 1792 MiB of guest memory. Indexed boot uses a minimal ROS environment for the pinned images, not every package's setup hook. Source `/opt/ros/$ROS_DISTRO/setup.bash` if additional hooks are required. No host ROS networking or guest persistence is configured. Do not expose the development server publicly. Rolling and Noetic are not implemented.
