#!/bin/sh
# Renders icon.svg to icon.png (512 x 512) with headless Chrome, in a throwaway profile.
# Run from the Add On's folder: sh tools/render-icon.sh
set -e
here=$(pwd)
tmp=$(mktemp -d)
printf '<html><body style="margin:0;background:#000">%s</body></html>' "$(cat "$here/icon.svg")" > "$tmp/icon.html"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --user-data-dir="$tmp/profile" --window-size=512,512 --screenshot="$here/icon.png" "file://$tmp/icon.html" >/dev/null 2>&1
rm -rf "$tmp"
file "$here/icon.png"
