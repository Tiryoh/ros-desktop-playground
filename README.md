# ROS Desktop Playground

An experimental project to run a ROS desktop in a browser without installing Docker on the user's machine. This repository currently contains the project scaffold only.

## First milestone

Open a URL, launch `turtlesim` in a Linux guest, and move the turtle with `turtle_teleop_key` from a second terminal. ROS 2 communication stays inside the guest.

## Planned distributions

- ROS 2 Jazzy and Lyrical: initial LTS targets.
- ROS 2 Rolling: candidate for daily builds gated by browser tests.
- ROS 2 Humble and ROS 1 Noetic: legacy candidates. Noetic is end-of-life and intended for disposable, offline sessions only.
