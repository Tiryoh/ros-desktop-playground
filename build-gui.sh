#!/bin/sh
set -eu
cd "$(dirname "$0")"
image=tiryoh/ros2-desktop-vnc@sha256:bbba0d49b7f0d445ec584b13906914035adccb33114cc44652e24bc4462f862f
mkdir -p .images
container=$(docker create --platform linux/arm64 "$image")
trap 'docker rm "$container" >/dev/null' EXIT
docker export -o .images/desktop.tar "$container"
python3 gui-libs.py
cp .images/lyrical.tar .images/turtlesim.tar
tar --concatenate -f .images/turtlesim.tar .images/gui.tar
