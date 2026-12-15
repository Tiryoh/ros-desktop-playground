#!/bin/sh
set -eu
cd "$(dirname "$0")"
distro=${1:-lyrical}
case "$distro" in
  lyrical) prefix=; digest=bbba0d49b7f0d445ec584b13906914035adccb33114cc44652e24bc4462f862f ;;
  jazzy) prefix=jazzy-; digest=3b6175318c5b97b58f5d700876b0181fb293b996110bb20a0fcc8fb80d525cc7 ;;
  *) exit 2 ;;
esac
test -s ".images/$distro.tar" || { echo "Run sh build-ros.sh $distro first" >&2; exit 1; }
image=tiryoh/ros2-desktop-vnc@sha256:$digest
container=$(docker create --platform linux/arm64 "$image")
trap 'docker rm "$container" >/dev/null' EXIT
docker export -o ".images/${prefix}desktop.tar" "$container"
python3 gui-libs.py "$distro"
target=.images/${prefix}turtlesim.tar
cp ".images/$distro.tar" "$target.part"
tar --concatenate -f "$target.part" ".images/${prefix}gui.tar"
mv "$target.part" "$target"
python3 pack.py "$target"
