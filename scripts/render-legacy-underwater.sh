#!/usr/bin/env bash
# Genuine Egyptian Red Sea reef by Kora27, CC BY-SA 4.0; no source audio.
# Usage: bash scripts/render-legacy-underwater.sh silent.webm output-dir
set -euo pipefail
src="$1";out="$2";mkdir -p "$out";temp="$(mktemp -d)";trap 'rm -rf "$temp"' EXIT
ffmpeg -y -v error -threads 2 -ss 2 -t 14 -i "$src" -filter_threads 1 -vf 'eq=contrast=1.035:saturation=1.08:brightness=0.006,setpts=1.5*(PTS-STARTPTS),fps=24,tpad=stop_mode=clone:stop_duration=0.1,trim=end_frame=504,format=yuv420p' -an -c:v libx264 -threads 2 -preset fast -crf 18 -g 48 "$temp/master.mp4"
filter="[0:v]split=3[a][b][c];[a]trim=end_frame=24,setpts=PTS-STARTPTS,fps=24,settb=1/24[head];[b]trim=start_frame=24:end_frame=480,setpts=PTS-STARTPTS[mid];[c]trim=start_frame=480:end_frame=504,setpts=PTS-STARTPTS,fps=24,settb=1/24[tail];[tail][head]xfade=transition=fade:duration=1:offset=0[blend];[blend][mid]concat=n=2:v=1:a=0,fps=24,format=yuv420p[v]"
ffmpeg -y -v error -threads 2 -i "$temp/master.mp4" -filter_complex_threads 1 -filter_complex "$filter" -map '[v]' -an -c:v libx264 -threads 2 -preset fast -b:v 3900k -maxrate 4300k -bufsize 7800k -g 48 -movflags +faststart "$out/1080p.mp4"
for q in 720 480;do if [ "$q" = 720 ];then w=1280;b=2800k;m=3200k;buf=5600k;else w=854;b=1300k;m=1600k;buf=2600k;fi
ffmpeg -y -v error -threads 2 -i "$out/1080p.mp4" -vf "scale=$w:$q:flags=lanczos" -an -c:v libx264 -threads 2 -preset fast -b:v "$b" -maxrate "$m" -bufsize "$buf" -g 48 -movflags +faststart "$out/${q}p.mp4"
done
ffmpeg -y -v error -ss 4 -i "$out/1080p.mp4" -frames:v 1 -c:v libwebp -quality 91 "$out/poster.webp"
