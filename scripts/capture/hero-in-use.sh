#!/bin/zsh
# A real site on the laptop of a generated film of someone using it. The plate's screen is plain grey; the site is filmed apart and put on.
#   scripts/capture/hero-in-use.sh <plate.mp4, 24 fps> <address of the site> <work folder> <out without extension>
# Before it: read the finger movements off the plate and put them in hero-laptop-site.mjs (FLICKS). The clip gets no fade: the page decides how it ends.
set -e
plate=$1; url=$2; w=$3; out=$4; here=${0:A:h}
mkdir -p $w/plate $w/screen $w/put
ffmpeg -v error -y -i $plate $w/plate/%04d.png
node $here/hero-laptop-site.mjs $url $w/site.mp4
node $here/hero-laptop-browser.mjs $w/chrome.png
ffmpeg -v error -y -ss 0.8 -i $w/site.mp4 -i $w/chrome.png -filter_complex "[0]fps=24,pad=1920:1247:0:147[a];[a][1]overlay=0:0,tpad=stop_mode=clone:stop_duration=1" -frames:v $(ls $w/plate | wc -l | tr -d ' ') -q:v 2 $w/screen/s_%04d.jpg
node $here/screen-replace.mjs track $w/plate $w/corners.json 1180,520
node $here/screen-replace.mjs put $w/plate $w/corners.json $w/screen $w/put
$here/hero-finish.sh $w/put $out
