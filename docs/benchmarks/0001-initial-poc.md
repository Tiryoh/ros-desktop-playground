# 0001 — Initial PoC: transfer and time to controls

2026-12-15 · [Measured revision](https://github.com/Tiryoh/ros-desktop-playground/commit/7c9f703aedcf411f04dbc1feaf577aadcf7cf310) `7c9f703aedcf411f04dbc1feaf577aadcf7cf310`. Application and test code unchanged from `b5ca647c133cb4abd7ecf707110241d62d600f6b`. Used existing generated images, not a clean rebuild. Linux 7.0.0-38-generic x64, Intel Core i7-8650U (8 logical CPUs), Node v24.24.0, headless Google Chrome 155.0.8059.39, IPv4 loopback.

**25 pairs passed, none failed.** Each pair appears on both visit rows. Values are median [minimum–maximum] at `controls` (blue framebuffer and keyboard prompt). Input began three seconds later; a changed canvas PNG does not prove turtle displacement. The tar and indexed paths also initialize ROS differently, so time differences cannot be attributed to transfer alone. [Method](methodology.md) · [Raw JSON](results/0001/) · [Reproduce](README.md)

| Route | Visit | Passed | Failed | ms | HTTP bytes | Chunk requests |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `/desktop#tar` | cold | 5 | 0 | 54202 [53218–55702] | 714550259 [714550259–714550259] | 0 [0–0] |
| `/desktop#tar` | repeat | 5 | 0 | 53599 [52812–54918] | 708483290 [708483290–708483290] | 0 [0–0] |
| `/desktop` | cold | 5 | 0 | 43726 [42726–43811] | 75071396 [75071396–75071396] | 803 [803–803] |
| `/desktop` | repeat | 5 | 0 | 42365 [42193–42445] | 3672 [3672–3672] | 0 [0–0] |
| `/jazzy-desktop` | cold | 5 | 0 | 22924 [22865–22988] | 58138335 [58138335–58138335] | 634 [634–634] |
| `/jazzy-desktop` | repeat | 5 | 0 | 22568 [21508–22626] | 3672 [3672–3672] | 0 [0–0] |
| `/turtlesim` | cold | 5 | 0 | 6378 [5395–6461] | 39577067 [39577067–39577067] | 366 [366–366] |
| `/turtlesim` | repeat | 5 | 0 | 6162 [6118–6185] | 2448 [2448–2448] | 0 [0–0] |
| `/jazzy-turtlesim` | cold | 5 | 0 | 5106 [5087–5155] | 34292817 [34292817–34292817] | 320 [320–320] |
| `/jazzy-turtlesim` | repeat | 5 | 0 | 4856 [4832–4876] | 2448 [2448–2448] | 0 [0–0] |

On the same Lyrical manual desktop, indexing reduced median cold transfer from 714,550,259 to 75,071,396 bytes. No indexed revisit requested a chunk, but the manual Lyrical guest still took 42,365 ms at the median. Avoiding downloads does not avoid guest startup.

The [earlier single-pair examples](../mvp.md) ran alongside other tests. They are not part of this serial batch. A separate full-tar smoke pair before the batch is also excluded. No results were pooled across runs.
