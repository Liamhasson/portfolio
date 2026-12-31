#!/usr/bin/env bash
# The Challenges' picture: nine of the thirteen cameras in the Dopamine live video, in the brand's black and white.
# Usage: tools/marni-came/angles.sh   (reads public/playground/dopamine.mp4)
set -euo pipefail
cd "$(dirname "$0")/../.."
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
n=0
for t in 92 27.3 99.1 20.3 93.6 19 27.82 97 113; do
  ffmpeg -v error -y -ss "$t" -i public/playground/dopamine.mp4 -frames:v 1 -vf "scale=-2:374,crop=568:374,format=gray,curves=all='0/0 0.25/0.12 0.6/0.55 0.85/0.88 1/0.94',noise=alls=9:allf=t,format=rgb24,colorchannelmixer=rr=1:gg=0.98:bb=0.94" "$tmp/$n.png"
  n=$((n + 1))
done
ffmpeg -v error -y -i "$tmp/%d.png" -vf "tile=3x3:padding=8:color=0x0a0908" -frames:v 1 -q:v 4 public/case-studies/marni-came/dopamine-cameras.jpg
