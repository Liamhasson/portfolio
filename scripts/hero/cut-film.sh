#!/bin/bash
# The hero's film (public/hero/teaser/film.mp4; Liam, 2026-12-30: "something with more action"): the drums, the bass, the drums, the bass.
# bash scripts/hero/cut-film.sh
# each shot: from, to (s), where it is cut (px), what counts as black; its bloom taken out (each picture less its own soft light)
V=public/case-studies/marni-came/video/after-heartbreaks.mp4; out=public/hero/teaser/film.mp4; set -- "151.08 152.0 200 10" "152.04 152.76 200 22" "155.80 156.40 200 10" "156.56 157.28 300 14"; f=""; l=""; n=0
for s in "$@"; do set -- $s; f="$f[0:v]trim=$1:$2,setpts=PTS-STARTPTS,crop=1566:1080:$3:0,scale=696:480,format=gray,split[p$n][q$n];[q$n]gblur=sigma=16[r$n];[p$n][r$n]blend=all_expr='clip((A-0.62*B-$4)*3,0,255)'[s$n];"; l="$l[s$n]"; n=$((n+1)); done
ffmpeg -v error -y -i "$V" -filter_complex "$f${l}concat=n=$n:v=1,fps=60,format=rgb24,colorchannelmixer=rr=1:gg=0.94:bb=0.88,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -preset slow -crf 20 -movflags +faststart "$out"
