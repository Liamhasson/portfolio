#!/usr/bin/env bash
# Bring a page's H.264 video to 60 frames a second by repeating its frames: the same picture, speed and length.
# Why: when two videos below 60 fps play at once, Chrome drops the whole page to 30 fps and keeps it there until a reload
# (measured 2026-12-26, first on /marni-came). At 60 it doesn't.
# Usage: scripts/video-60fps.sh <input.mp4> <output.mp4> [crf=20]
# Size, pixel format, colour tags and keyframe spacing stay the input's own (a changed colour tag shifts the dark tones).
set -euo pipefail
in="${1:?input}"; out="${2:?output}"; crf="${3:-20}"
[[ "$in" != "$out" ]] || { echo "error: write to another file, then move it over" >&2; exit 1; }
tag() { ffprobe -v error -select_streams v:0 -show_entries "stream=$1" -of default=nw=1:nk=1 "$in"; }
args=(-pix_fmt "$(tag pix_fmt)")
for pair in color_range:-color_range color_space:-colorspace color_primaries:-color_primaries color_transfer:-color_trc; do
  v="$(tag "${pair%%:*}")"; [[ -z "$v" || "$v" == unknown ]] || args+=("${pair#*:}" "$v")
done
# the widest gap between keyframes, in seconds, kept
gap="$(ffprobe -v error -select_streams v:0 -show_entries packet=pts_time,flags -of csv=p=0 "$in" | awk -F, '{ if ($1 > end) end = $1 } $2 ~ /K/ { if (seen && $1 - last > g) g = $1 - last; last = $1; seen = 1 } END { if (end - last > g) g = end - last; print int(g * 60) + 1 }')"
ffmpeg -v error -y -i "$in" -an -map 0:v:0 -vf fps=60 -c:v libx264 -preset slow -crf "$crf" -g "$gap" "${args[@]}" -movflags +faststart "$out"
