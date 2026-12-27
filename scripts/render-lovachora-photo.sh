#!/usr/bin/env bash
# Source: Shahriar Islam, Lovachora Tea Garden.jpg (CC BY-SA 4.0).
# This generates artificial camera drift from a real photograph, not camera footage.
# Usage: bash scripts/render-lovachora-photo.sh original.jpg output-directory
set -euo pipefail
source_image="$1"
out="$2"
mkdir -p "$out"
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
ffmpeg -y -v error -threads 2 -loop 1 -framerate 24 -i "$source_image" -filter_threads 1 -vf "crop=3270:1840:x='413+220*sin(2*PI*t/20)':y=0,scale=1920:1080:flags=lanczos,format=yuv420p" -t 20 -an -c:v libx264 -threads 2 -preset veryfast -crf 20 -g 48 -movflags +faststart "$temp/master.mp4"
for qual in 720 480; do
  if [ "$qual" = 720 ]; then w=1280; else w=854; fi
  ffmpeg -y -v error -threads 2 -i "$temp/master.mp4" -filter_threads 1 -vf "scale=$w:$qual:flags=lanczos" -an -c:v libx264 -threads 2 -preset veryfast -crf 21 -g 48 -movflags +faststart "$out/${qual}p.mp4"
done
ffmpeg -y -v error -threads 2 -i "$temp/master.mp4" -c:v libx264 -threads 2 -preset fast -b:v 3900k -maxrate 4300k -bufsize 7800k -g 48 -pix_fmt yuv420p -an -movflags +faststart "$out/1080p.mp4"
