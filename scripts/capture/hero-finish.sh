#!/bin/zsh
# The last pass over a composited hero: a light hand on the camera, a little sensor grain over room and screen alike, 60 fps, no fade.
#   scripts/capture/hero-finish.sh <frames folder> <out without extension>
set -e
ffmpeg -v error -y -framerate 24 -i $1/f_%04d.jpg -vf "scale=1984:1116:flags=lanczos,crop=1920:1080:x='32+7*sin(1.9*t)+4*sin(4.3*t+1)+1.6*sin(9.7*t)':y='18+5*sin(1.5*t+2)+3.5*sin(3.7*t)+1.4*sin(10.9*t+1)',eq=saturation=0.95,noise=c0s=5:c0f=t+u:c1s=2:c1f=t:c2s=2:c2f=t,fps=60,format=yuv420p" -c:v libx264 -preset slow -crf 23 -movflags +faststart -an $2.mp4
ffmpeg -v error -y -i $2.mp4 -frames:v 1 -q:v 3 $2.jpg
