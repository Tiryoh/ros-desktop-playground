# Browser MVP acceptance criteria

- Boot ARM64 Linux in Chrome with no runtime Docker or remote ROS service.
- Run real Lyrical and Jazzy nodes; verify a unique DDS message within one guest.
- Keep the direct framebuffer demo. Allow manual launch of `turtlesim_node` and `turtle_teleop_key` in independent guest terminals and verify keyboard-driven movement.
- **Transfer efficiency is mandatory.** Avoid fetching the entire root archive. Fetch data on demand and reuse cached data on a same-version revisit. Measure actual HTTP bytes including HTML, scripts, SDK, Wasm and guest data, plus elapsed time from navigation to usable controls, for both a fresh profile and a second navigation in that profile. Compare like-for-like interactions. A cache hit must not be counted as a network download.

The storage format and numeric thresholds are open. EROFS with HTTP Range is one candidate, not a requirement. Keep a working fallback while evaluating alternatives. An optimization must retain the Linux, DDS and keyboard tests.