#!/bin/sh
# Renders the README's screenshots of the panel (docs/screenshots.png: three states side by side, and
# docs/amp-and-cab.png: the Combos list and an amp's presets; docs/everything.png: the Everything
# presets) with headless Chrome, at a
# panel's size and twice its resolution, on the SDK's mock engine with the example rig and
# library in tests/fixtures/demo-shots.js. Run from the Add On's folder: sh tools/make-screenshots.sh
set -e
here=$(pwd)
tmp=$(mktemp -d)
mkdir -p "$here/docs" "$tmp/site" "$tmp/shots"
cp -R "$here/vendor" "$here/logic.js" "$here/main.js" "$here/manifest.json" "$here/icon.png" "$tmp/site/"
cp "$here/tests/fixtures/demo-shots.js" "$tmp/site/demo.js"
# The panel's own page, with the example setup loaded before the SDK.
sed 's#<script src="vendor/luna.global.js"></script>#<script src="demo.js"></script><script src="vendor/luna.global.js"></script>#' "$here/index.html" > "$tmp/site/index.html"
port=8793
python3 -m http.server $port --bind 127.0.0.1 --directory "$tmp/site" >/dev/null 2>&1 &
server=$!
sleep 1
for shot in presets boards edited combos amp everything; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
    --user-data-dir="$tmp/profile-$shot" --window-size=600,880 --force-device-scale-factor=2 \
    --virtual-time-budget=8000 --screenshot="$tmp/shots/$shot.png" \
    "http://127.0.0.1:$port/index.html?engine=mock&shot=$shot" >/dev/null 2>&1
  magick "$tmp/shots/$shot.png" -crop 680x1760+0+0 +repage "$tmp/shots/$shot.png"
done
kill $server 2>/dev/null; wait $server 2>/dev/null || true
# The three side by side, for the top of the README.
magick "$tmp/shots/presets.png" "$tmp/shots/edited.png" "$tmp/shots/boards.png" \
  -background none +smush 48 "$here/docs/screenshots.png"
# The amp and cab section's two lists, for that part of the README.
magick "$tmp/shots/combos.png" "$tmp/shots/amp.png" -background none +smush 48 "$here/docs/amp-and-cab.png"
# The top of the panel with the Everything presets open.
magick "$tmp/shots/everything.png" -crop 680x578+0+0 +repage "$here/docs/everything.png"
file "$here/docs/screenshots.png" "$here/docs/amp-and-cab.png" "$here/docs/everything.png"
rm -rf "$tmp"
