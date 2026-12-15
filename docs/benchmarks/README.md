# Chrome benchmarks

- [0001 — Initial PoC](0001-initial-poc.md) · [JSON by pair](results/0001/)
- [Method and limitations](methodology.md)
- [Lyrical desktop during keyboard movement](../images/lyrical-desktop.png). Capture separately from timing runs with `DESKTOP_PNG=desktop-new.png ROS_TEST=desktop node --test browser.test.mjs` (new file only, no `MEASURE`).

From the repository root, use Node 24.24.0 for the original benchmark (the project setup recommends Node 26), Google Chrome and the dependencies and images from the [local setup](../../README.md). Prepare both distributions, including the GUI archives and indexes. To reproduce 0001, use the commit linked in its report and a new output directory:

```sh
node docs/benchmarks/run.mjs "$TMPDIR/ros-benchmark-new"
```

Use the reporting checkout for analysis (the summarizer was added after measurement):

```sh
node docs/benchmarks/summarize.mjs "$TMPDIR/ros-benchmark-new"
node docs/benchmarks/summarize.mjs docs/benchmarks/results/0001
```

Set `TMPDIR` to an existing writable scratch directory first. Do not run another suite concurrently. Each finished pair is saved immediately; existing files are not overwritten. Failed pairs cause a nonzero exit after the batch. Inspect stderr for test diagnostics. The summarizer requires all planned files, including failures.
