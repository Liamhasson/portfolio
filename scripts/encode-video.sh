#!/usr/bin/env bash
# Encode a source clip into the site's web formats (AV1/WebM, H.264/MP4, JPEG poster).
# Usage: scripts/encode-video.sh <input> <output-path-without-extension> [max-width=1440] [poster-second=0] [drop-last-frames=0]
#   drop-last-frames: trim this many frames off the end (for loops whose last frame duplicates frame 0).
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: scripts/encode-video.sh <input> <output-path-without-extension> [max-width=1440] [poster-second=0] [drop-last-frames=0]" >&2
  exit 1
fi

in="$1"
out="$2"
width="${3:-1440}"
poster_at="${4:-0}"
drop="${5:-0}"

if [[ ! -f "$in" ]]; then
  echo "error: input file not found: $in" >&2
  exit 1
fi
if ! [[ "$width" =~ ^[0-9]+$ ]] || [[ "$width" -lt 1 ]]; then
  echo "error: max-width must be a positive integer, got: $width" >&2
  exit 1
fi
if ! [[ "$drop" =~ ^[0-9]+$ ]]; then
  echo "error: drop-last-frames must be a non-negative integer, got: $drop" >&2
  exit 1
fi
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "error: ffmpeg not found on PATH" >&2
  exit 1
fi
if ! ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libsvtav1; then
  echo "error: ffmpeg lacks libsvtav1" >&2
  exit 1
fi

scale="scale='min(${width},iw)':-2"
# Limited range, BT.709 matrix and primaries, sRGB transfer, tagged as such in both formats. Screen captures arrive full
# range (JPEG frames, yuvj420p, BT.601): kept full range, Chrome showed the AV1 twin range-expanded (Orbit's ground,
# 13,16,33, as 0,1,20). The transfer is sRGB because a screen capture is sRGB: tagged bt709 (or left unset), Chrome's
# H.264 path on macOS shifts dark tones (the same ground as 7,15,34). The scale converts range and matrix (it reads the
# source's own tags) with exact rounding (the chroma otherwise lands a step low: 11,16,31); setparams and the flags tag it.
colour="out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int+bitexact,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=iec61966-2-1"
tags=(-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1)

if [[ "$drop" -gt 0 ]]; then
  total="$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$in")"
  frames=$((total - drop))
  vf="trim=end_frame=${frames},setpts=PTS-STARTPTS,${scale}:${colour}"
else
  frames="$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$in")"
  vf="${scale}:${colour}"
fi

mkdir -p "$(dirname "$out")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

ffmpeg -v error -y -i "$in" -vf "$vf" -c:v libsvtav1 -crf 40 -preset 4 -g "$frames" -pix_fmt yuv420p "${tags[@]}" -cues_to_front 1 -an "$tmp/out.webm"
ffmpeg -v error -y -i "$in" -vf "$vf" -c:v libx264 -crf 28 -preset slow -profile:v high -g "$frames" -keyint_min "$frames" -sc_threshold 0 -pix_fmt yuv420p "${tags[@]}" -movflags +faststart -an "$tmp/out.mp4"
ffmpeg -v error -y -ss "$poster_at" -i "$in" -frames:v 1 -vf "$scale" -q:v 3 "$tmp/out.jpg"

mv "$tmp/out.webm" "${out}.webm"
mv "$tmp/out.mp4" "${out}.mp4"
mv "$tmp/out.jpg" "${out}.jpg"

ls -lh "${out}".webm "${out}".mp4 "${out}".jpg
