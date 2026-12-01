#!/bin/bash
# Download Serebii map tiles for local/offline use (personal use). Skips existing files.
cd "$(dirname "$0")/.."
REGIONS=${1:-"paldea kitakami terarium"}
for r in $REGIONS; do
  for z in 0 1 2 3; do n=$((2**(z+1))); for ((x=0;x<n;x++)); do for ((y=0;y<n;y++)); do
    f="assets/tiles/$r/$z-$x-$y.png"; [ -s "$f" ] || echo "$r $z $x $y"
  done; done; done
done | xargs -P 4 -L 1 bash -c 'r=$0; z=$1; x=$2; y=$3; curl -s -m 30 -f -A "Mozilla/5.0 (personal offline copy)" -o "assets/tiles/$r/$z-$x-$y.png" "https://www.serebii.net/pokearth/$r/map/tile_$z-$x-$y.png" || rm -f "assets/tiles/$r/$z-$x-$y.png"'
