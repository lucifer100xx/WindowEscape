#!/usr/bin/env bash
# Actual footage: Yahya, Kochikhali point, Sundarbans.webm, CC BY-SA 4.0.
# Usage: bash scripts/render-kochikhali.sh silent.webm output-dir
set -euo pipefail
source="$1"; out="$2"
mkdir -p "$out"; temp="$(mktemp -d)"; trap 'rm -rf "$temp"' EXIT
# Select only an unbroken landscape passage (no passengers/people), crop vignette,
# slow the original camera motion slightly. A one-second dissolve closes the loop.
ffmpeg -y -v error -threads 2 -ss 16 -t 15 -i "$source" -filter_threads 1 -vf "crop=1728:972:96:54,scale=1280:720:flags=lanczos,eq=contrast=1.035:saturation=1.05:brightness=-0.008,setpts=1.4*(PTS-STARTPTS),fps=24,tpad=stop_mode=clone:stop_duration=0.1,trim=end_frame=504,format=yuv420p" -an -c:v libx264 -threads 2 -preset fast -crf 18 -g 48 "$temp/master.mp4"
ffmpeg -y -v error -threads 2 -i "$temp/master.mp4" -filter_complex_threads 1 -filter_complex "[0:v]split=3[a][b][c];[a]trim=end_frame=24,setpts=PTS-STARTPTS,fps=24,settb=1/24[head];[b]trim=start_frame=24:end_frame=480,setpts=PTS-STARTPTS[mid];[c]trim=start_frame=480:end_frame=504,setpts=PTS-STARTPTS,fps=24,settb=1/24[tail];[tail][head]xfade=transition=fade:duration=1:offset=0[blend];[blend][mid]concat=n=2:v=1:a=0,fps=24,format=yuv420p[v]" -map '[v]' -an -c:v libx264 -threads 2 -preset fast -b:v 3200k -maxrate 3900k -bufsize 6400k -g 48 -movflags +faststart "$out/720p.mp4"
ffmpeg -y -v error -threads 2 -i "$out/720p.mp4" -vf "scale=854:480:flags=lanczos" -an -c:v libx264 -threads 2 -preset fast -b:v 1400k -maxrate 1700k -bufsize 2800k -g 48 -movflags +faststart "$out/480p.mp4"
ffmpeg -y -v error -ss 3 -i "$out/720p.mp4" -frames:v 1 -c:v libwebp -quality 92 "$out/poster.webp"
