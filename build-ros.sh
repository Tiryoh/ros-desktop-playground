#!/bin/sh
set -eu
cd "$(dirname "$0")"
distro=${1:-lyrical}
case "$distro" in
  lyrical) image=ros@sha256:db1376a2739e7a7b40434c38e57398842c10f7a4d88b3098ea5ac879d592b436 ;;
  jazzy) image=ros@sha256:7b9ccba83ab1c6128fb4c168b6ec4a46f805b509f3169fc1bc3d3b3087be7d77 ;;
  *) exit 2 ;;
esac
mkdir -p .images
container=$(docker create --platform linux/arm64 "$image")
trap 'docker rm "$container" >/dev/null' EXIT
archive=.images/$distro.tar
docker export -o "$archive.part" "$container"
tar -tf "$archive.part" "opt/ros/$distro/setup.bash" "opt/ros/$distro/bin/ros2"
mv "$archive.part" "$archive"
python3 pack.py "$archive"
