# Pedal Presets

![Pedal Presets](icon.png)

An Add On for Universal Audio LUNA that saves and recalls settings for the pedals in UAD Paradise
Guitar Studio.

Paradise saves presets for the whole plugin. Pedal Presets saves them for one pedal at a time: dial
in a Big Fuzz you love, save it, and bring it back on any track, whatever amp and other pedals are
around it. It can also save a whole pedalboard, one for the pedals before the amp and one for the
pedals after it.

![Pedal Presets in its own window beside Paradise Guitar Studio 2 in LUNA](docs/paradisePedalPresets.png)

Needs LUNA 3.1.2 or newer and Paradise Guitar Studio (version 1 or 2). Tested on macOS; not yet on
Windows.

## Installing

Any one of these:

- Download `Pedal-Presets-<version>.lunaaddon` from the latest release on this page and
  double-click it.
- In LUNA's Add On showcase, import this repo by its address,
  `https://github.com/neiliussattinius/pedal-presets`. LUNA reads the latest release.

Then open Pedal Presets from LUNA's Add Ons menu. It opens as a panel beside your session. LUNA may
need a relaunch before a newly installed Add On shows in the menu.

## Using it

Select a track with Paradise Guitar Studio on it, or open LUNA's standalone Paradise Guitar
Studio. The panel shows that Paradise as it is set up:
the five pedal slots before the amp, the amp, and the five slots after it. It follows the track
you select in LUNA.

Pedal Presets opens as a panel beside the Timeline. The switch in its header moves it into its own
window, which floats above LUNA's other pages. That's the way to use it with the standalone
Paradise Guitar Studio, which fills LUNA's main window. LUNA remembers where you last had it.

![The Pedal Presets panel: a Big Fuzz's saved presets, a Gold Overdrive changed after loading a preset, and the boards after the amp](docs/screenshots.png)

*Left to right: a pedal's saved presets, with the one it's on highlighted; a pedal changed after
loading a preset, with its three choices; the boards saved for the pedals after the amp.*

**Pedal presets**

- **Save** stores the pedal's current settings under a name, with an optional note (the song, the
  guitar, what you were going for). A preset belongs to the pedal, not to the slot or the amp, so
  it loads wherever that pedal sits.
- **Presets** lists that pedal's saved presets. Click one to load it; ↑ and ↓ step through them
  while you play. Each load is one step in LUNA's undo history.
- Change a pedal that isn't on a preset and its Save button lights up as **Save?**.
- Change a pedal after loading a preset and **Handle unsaved changes?** lights up under its name,
  with three choices: revert to the preset, update the preset, or save as a new one.
- If loading a preset would replace settings you never saved, they're kept at the top of the list
  as **Reload previous unsaved settings**, so nothing you dialled in is lost by trying presets.
- The **i** button beside a preset shows its settings and lets you rename it, add a note, share it
  or delete it. The bin button deletes too, after asking.

**Pedalboards**

- **Save board** at the top of each side (before the amp, after the amp) stores that whole side:
  which pedal is in each slot, which are on, and all their settings.
- **Boards** lists that side's saved boards. Click one to load it, as one undo step. Boards have
  the same unsaved-changes choices and safety net as presets.

**Paradise 1 and 2**

Presets and boards saved on either version load on the other. Paradise 2 adds pedals Paradise 1
doesn't have (Fil-Tron, Tone Boost, Gate, Reverse Delay, Shimmer Reverb). A board that uses them
says "Needs Paradise 2" in the list; loaded on Paradise 1, the rest of the board loads and those
slots are left empty.

**Sharing**

Open **Sharing** at the bottom of the panel, tick the presets and boards you want to share, and
copy them as text to paste into an email or a message. To add presets someone sent you, paste
their text into the box and press **Add what's pasted**.

**Where your presets are kept**

In LUNA on this computer, in the Add On's own storage, not in the session: they're there in every
session. They stay through updates of Pedal Presets. To keep a copy somewhere else, select everything in Sharing and save the copied text.

**After an update**

LUNA keeps the panel loaded while it's hidden, so after installing a new version press **↻** at
the top right of the panel (or relaunch LUNA). The version number is beside the title.

Reports and ideas are welcome in Issues.

## Developing

`npm test` runs the tests against the SDK's mock engine (no LUNA needed). `npm run serve` serves
the panel to a running LUNA, `npm run release` packs the `.lunaaddon` from the last commit, and
`npm run icon` redraws the icon and `npm run screenshots` the README's screenshot (example
presets on the SDK's mock engine). `npm run serve` and `npm run release` need UA's LUNA Builder SDK
(see `tools/ua-builder.mjs` for where it looks).

## License

MIT, see `LICENSE`. `vendor/luna.global.js` is UA's LUNA Builder SDK, under the Apache License 2.0
(`vendor/LICENSE`, `vendor/NOTICE`).
