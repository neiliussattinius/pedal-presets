#!/bin/zsh
# Pedal Presets: bring back presets that vanished after an update.
#
# LUNA keeps an Add On's storage per install, and an update is a new install, so an updated Pedal
# Presets opens on an empty library while the old one stays on disk. This finds every library
# Pedal Presets has kept on this Mac (each install's page storage, and LUNA's preferences file
# wherever it is), puts them together (each preset, board, combo and Everything preset once, as it
# was last changed, and nothing that was deleted) and copies the result to the clipboard. Then in Pedal Presets open Sharing, paste
# into the box and press "Add what's pasted"; anything already there is skipped.
#
# It only reads: it copies LUNA's storage files to a temporary folder and reads the copies.
# macOS only. Uses sqlite3, xxd, iconv and osascript, which come with macOS.
# PEDAL_PRESETS_NO_CLIPBOARD=1 prints the result instead of copying it; PEDAL_PRESETS_STORAGE names
# another folder to search for page storage (for testing).

setopt null_glob
print "Pedal Presets: looking for your presets on this Mac. This only reads; nothing is changed or sent anywhere."
base="${PEDAL_PRESETS_STORAGE:-$HOME/Library/WebKit/com.uaudio.luna/WebsiteData/Default}"
key='com.neilsattin.pedal_presets:library'
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

n=0
for o in "$base"/*/*/origin; do
  grep -q -a 'pedal__presets' "$o" 2>/dev/null || continue
  db="${o:h}/LocalStorage/localstorage.sqlite3"
  [[ -f $db ]] || continue
  n=$((n + 1))
  mkdir "$tmp/$n"
  cp "$db"* "$tmp/$n/"
  sqlite3 "$tmp/$n/localstorage.sqlite3" "select hex(value) from ItemTable where key='$key';" 2>/dev/null |
    xxd -r -p | iconv -f UTF-16LE -t UTF-8 > "$tmp/lib$n.json" 2>/dev/null
  stat -f %m "$db"* | sort -n | tail -1 > "$tmp/lib$n.mtime"   # when this copy was last written
done

# Newer versions keep the library in LUNA's own preferences. Resetting LUNA's preferences removes or
# renames that folder, so also look for the file wherever it went: a renamed workspace folder, the
# Trash, and anywhere Spotlight has seen it. The Desktop and Documents are left to Spotlight: listing
# them would make macOS ask whether Terminal may open those folders.
prefs_name='com.neilsattin.pedal_presets_prefs.json'
{
  find "$HOME/Library/Application Support/Universal Audio" "$HOME/.Trash" \
    -maxdepth 5 -name "$prefs_name" 2>/dev/null
  mdfind -name "$prefs_name" 2>/dev/null
} | sort -u | while IFS= read -r f; do
  [[ -f $f ]] || continue
  n=$((n + 1))
  cp "$f" "$tmp/lib$n.json"
  stat -f %m "$f" > "$tmp/lib$n.mtime"
  print -r -- $n > "$tmp/count"
done
[[ -f $tmp/count ]] && n=$(<"$tmp/count")

if (( n == 0 )); then
  print "No Pedal Presets storage found on this Mac."
  exit 1
fi

cat > "$tmp/merge.js" <<'JS'
ObjC.import('Foundation');
// Each item once, as it was last changed: where copies differ, the one with the latest "updated"
// (for items from before those times were kept, the time its copy was last written). Items with the
// same settings count as one, as Sharing counts them (a pasted copy gets a new id). An item any copy
// records as deleted after it last changed is left out.
const META = new Set(['id', 'name', 'notes', 'created', 'updated', 'amp', 'plugin']);
function canon(v) {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  if (v && typeof v === 'object') {
    if ('real' in v) return canon(v.real);
    return `{${Object.keys(v).filter((k) => !META.has(k)).sort().map((k) => `${k}:${canon(v[k])}`).join(',')}}`;
  }
  return typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : JSON.stringify(v);
}
const section = (side) => (side === 'amp' || side === 'cab' ? side : 'pedal');
const sameKey = (k, x) => (k === 'presets' ? `${x.pedal}|${section(x.side)}|${canon(x.values)}` : canon(x));
function run(argv) {
  const [dir, count] = argv;
  const read = (f) => { const s = $.NSString.stringWithContentsOfFileEncodingError(f, $.NSUTF8StringEncoding, null); return s && !s.isNil() ? s.js : ''; };
  const kinds = ['presets', 'boards', 'combos', 'rigs'];
  const best = { presets: new Map(), boards: new Map(), combos: new Map(), rigs: new Map() };
  const gone = new Map();
  let found = 0;
  for (let i = 1; i <= Number(count); i++) {
    const text = read(`${dir}/lib${i}.json`);
    if (!text.trim()) continue;
    let lib;
    try { lib = JSON.parse(text); } catch (e) { continue; }
    // A LUNA preferences file holds the library under "library" (as an object or as text).
    if (lib && lib.library !== undefined && !Array.isArray(lib.presets)) lib = lib.library;
    if (lib && lib.value !== undefined && !Array.isArray(lib.presets)) lib = lib.value;
    if (typeof lib === 'string') { try { lib = JSON.parse(lib); } catch (e) { continue; } }
    if (!lib || typeof lib !== 'object') continue;
    found++;
    const written = (Number(read(`${dir}/lib${i}.mtime`).trim()) || 0) * 1000;
    for (const d of Array.isArray(lib.deleted) ? lib.deleted : []) {
      const at = Date.parse(d && d.at) || 0;
      if (d && d.id && at > (gone.get(d.id) ?? -1)) gone.set(d.id, at);
    }
    for (const k of kinds) {
      for (const x of Array.isArray(lib[k]) ? lib[k] : []) {
        if (!x || x.id === undefined) continue;
        const t = Date.parse(x.updated || x.created || '') || written;
        const had = best[k].get(x.id);
        if (!had || t > had.t) best[k].set(x.id, { x, t });
      }
    }
  }
  const out = { pedalPresets: 1 };
  for (const k of kinds) {
    const newest = new Map();
    for (const e of best[k].values()) {
      const key = sameKey(k, e.x);
      const had = newest.get(key);
      if (!had || e.t > had.t) newest.set(key, e);
    }
    out[k] = [...newest.values()].filter(({ x, t }) => !(gone.has(x.id) && gone.get(x.id) >= t)).map(({ x }) => x);
  }
  $(JSON.stringify(out)).writeToFileAtomicallyEncodingError(`${dir}/merged.json`, true, $.NSUTF8StringEncoding, null);
  return `${found} ${out.presets.length} ${out.boards.length} ${out.combos.length} ${out.rigs.length}`;
}
JS

read libs presets boards combos rigs <<< "$(osascript -l JavaScript "$tmp/merge.js" "$tmp" "$n")"
if (( presets + boards + combos + rigs == 0 )); then
  print "Found Pedal Presets storage in $n place(s), but no saved presets in it."
  exit 1
fi

count() { (( $1 == 1 )) && print -rn -- "$1 $2" || print -rn -- "$1 ${3:-${2}s}"; }
print "Found $(count $libs 'Pedal Presets library' 'Pedal Presets libraries'): $(count $presets preset), $(count $boards board), $(count $combos combo), $(count $rigs 'Everything preset')."
if [[ -n $PEDAL_PRESETS_NO_CLIPBOARD ]]; then
  cat "$tmp/merged.json"; print
else
  pbcopy < "$tmp/merged.json"
  print "Copied. In Pedal Presets open Sharing, paste into the box and press \"Add what's pasted\". Copies with the same settings are added once."
fi
