#!/usr/bin/env bash
# Turns a scanned engraving into ink on nothing: dark lines keep their weight, the paper becomes transparent.
#   scripts/ee/ink.sh drawing.png assets/ee/animals/<course or subcourse>.webp [longest side, 420]
set -euo pipefail
side=${3:-420}
mask=$(mktemp --suffix=.png); trap 'rm -f "$mask"' EXIT
magick "$1" -background white -alpha remove -alpha off -colorspace Gray -level 12%,88% -fuzz 6% -trim +repage -filter Lanczos -resize "${side}x${side}" -negate "$mask"
magick "$mask" -fill "#2b211b" -colorize 100 -colorspace sRGB "$mask" -alpha off -compose CopyOpacity -composite -define webp:alpha-quality=80 -quality 60 "$2"
