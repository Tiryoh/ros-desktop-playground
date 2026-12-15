# Browser MVP acceptance criteria

- Boot ARM64 Linux in Chrome with no runtime Docker or remote ROS service.
- Run real Lyrical and Jazzy nodes; verify a unique DDS message within one guest.
- Keep the direct framebuffer demo. Allow manual launch of `turtlesim_node` and `turtle_teleop_key` in independent guest terminals and verify keyboard-driven movement.
- **Transfer efficiency is mandatory.** Avoid fetching the entire root archive. Fetch data on demand and reuse cached data on a same-version revisit. Measure actual HTTP bytes including HTML, scripts, SDK, Wasm and guest data, plus elapsed time from navigation to usable controls, for both a fresh profile and a second navigation in that profile. Compare like-for-like interactions. A cache hit must not be counted as a network download.

The storage format and numeric thresholds are open. EROFS with HTTP Range is one candidate, not a requirement. Keep a working fallback while evaluating alternatives. An optimization must retain the Linux, DDS and keyboard tests.

## Reading the tests

Use the [verification commands](../README.md#verify) for each profile. A shell prompt alone does not prove DDS delivery. The CLI test matches a unique message. Compare `controls` to `controls`, not to `shell` or `movement verified`. `controls` measures display and prompt readiness, not when input first works. Three seconds later the GUI test captures a fresh canvas PNG, sends six ArrowUp presses and compares the final PNG. A difference does not establish causality, turtle displacement or input latency.

Use `FULL_TAR=1` on the same route for a full-transfer baseline. The manual desktop commands match, but initialization differs: full extraction and ROS `setup.bash` versus a 9p overlay, Python bundle extraction and direct environment exports. Elapsed time compares complete startup paths, not transfer alone. See the [measurement limits and transfer checks](benchmarks/methodology.md).

## Preliminary local measurements

`MEASURE=1 ROS_TEST=<path> npm test` starts Chrome with an empty profile, exercises the page, closes the tab and repeats with the same origin and profile. `httpBytes` is the delta of server socket `bytesWritten`, including HTTP response headers, SDK, Wasm, browser assets and guest data. It excludes requests, TCP/IP overhead and unrelated traffic. A cached response without a server request contributes zero. The `controls` checkpoint waits for both the blue framebuffer and the teleop keyboard prompt, polling once per second from navigation. It includes typing both commands via Chrome on the manual desktop. The test subsequently sends ArrowUp and checks that the frame changed.

Example, Chrome 155.0.8059.39 on loopback, one pair per path. Times vary with CPU load; other tests ran concurrently. These are observations, not performance thresholds.

| Path | Cold bytes | Cold ms | Repeat bytes | Repeat ms | Cold / repeat block requests |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/desktop#tar` (full transfer) | 714,550,259 | 68,057 | 708,483,290 | 70,349 | 0 / 0 |
| `/desktop` | 75,071,396 | 55,233 | 3,672 | 62,648 | 803 / 0 |
| `/jazzy-desktop` | 58,138,335 | 29,989 | 3,672 | 28,322 | 634 / 0 |
| `/turtlesim` | 39,577,067 | 14,376 | 2,448 | 10,322 | 366 / 0 |
| `/jazzy-turtlesim` | 34,432,963 | 12,592 | 2,448 | 9,883 | 322 / 0 |

No indexed run above requested a full tar. The cache avoided repeat block downloads but did not consistently shorten guest startup. The [proposed storage design](adr/0001-on-demand-guest-files.md) still needs evaluation on higher-latency links.