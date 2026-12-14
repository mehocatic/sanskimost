#!/usr/bin/env bash
# Frames for the hero scroll (index.html + script.js) from a source video. Needs ffmpeg with libaom-av1.
# Usage: tools/extract-frames.sh <video> [start_s=41] [length_s=22] [version=v3]
#
# desktop: every 3rd frame, 1920x1080, AVIF crf 38           -> frames-v3/f_0001.avif ...
# mobile : every 6th frame, 960x1080 crop around the waterfall (x offset 420), AVIF crf 36 -> frames-m-v3/
# Then set data-frames / data-frames-m (and the paths) in index.html to what was made.
#
# Source: video1.mp4 (Meho's full clip, 3:34). The hero is 0:41 to 1:03 of it. The clip is out of focus for the
# second before 0:41 (sharpness measured per frame), so the start is 41 s, not 40 s. The crossfade in script.js
# hides the gaps between frames, so every 3rd frame is enough.
#
# AVIF quality: tune=iq at these crf values gives about the same SSIM against the source as the old WebP set
# (frames-v2, q45 / frames-m-v2, q55) at about 30% fewer bytes. Plain AVIF at the same size looks softer in the rock.
# Each frame is its own still picture, so the frames go to PNG first and are encoded one by one, several at a time.
set -euo pipefail
SRC="${1:?usage: $0 <video> [start_s] [length_s] [version]}"
START="${2:-41}"
LEN="${3:-22}"
VER="${4:-v3}"
cd "$(dirname "$0")/.."
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/d" "$TMP/m" "frames-$VER" "frames-m-$VER"

ffmpeg -v error -y -ss "$START" -t "$LEN" -i "$SRC" -an \
  -vf "select=not(mod(n\,3))" -fps_mode passthrough "$TMP/d/f_%04d.png"
ffmpeg -v error -y -ss "$START" -t "$LEN" -i "$SRC" -an \
  -vf "select=not(mod(n\,6)),crop=960:1080:420:0" -fps_mode passthrough "$TMP/m/f_%04d.png"

enc() { # <png> <out dir> <crf>
  ffmpeg -v error -y -i "$1" -c:v libaom-av1 -still-picture 1 -crf "$3" -cpu-used 4 -pix_fmt yuv420p \
    -aom-params tune=iq "$2/$(basename "${1%.png}").avif"
}
export -f enc
JOBS="$(nproc 2>/dev/null || echo 4)"
ls "$TMP/d"/*.png | xargs -P "$JOBS" -I{} bash -c 'enc "$1" "$2" 38' _ {} "frames-$VER"
ls "$TMP/m"/*.png | xargs -P "$JOBS" -I{} bash -c 'enc "$1" "$2" 36' _ {} "frames-m-$VER"

echo "desktop: $(ls "frames-$VER" | wc -l) frames ($(du -sh "frames-$VER" | cut -f1)), mobile: $(ls "frames-m-$VER" | wc -l) frames ($(du -sh "frames-m-$VER" | cut -f1))"
