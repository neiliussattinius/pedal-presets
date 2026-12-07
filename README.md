# Pedal Presets

![Pedal Presets](icon.png)

An Add On for Universal Audio LUNA that saves and recalls settings for the pedals in UAD Paradise
Guitar Studio.

Paradise saves presets for the whole plugin. Pedal Presets saves them for one pedal at a time: dial
in a Big Fuzz you love, save it, and bring it back on any track, whatever amp and other pedals are
around it. The amp and the cab get presets of their own too, and can be saved together as a combo.
It can also save a whole pedalboard, one for the pedals before the amp and one for the pedals
after it, and the whole of Paradise at once, in a preset that loads on Paradise 1 and Paradise 2
alike.

![Pedal Presets in its own window beside Paradise Guitar Studio 2 in LUNA](docs/paradisePedalPresets.png)

Needs LUNA 3.1.2 or newer and Paradise Guitar Studio (version 1 or 2). Tested on macOS; not yet on
Windows.

## Installing

Any one of these:

- Download `Pedal-Presets-<version>.lunaaddon` from the latest release on this page and
  double-click it.
- In LUNA's Add On showcase, import this repo by its address,
  `https://github.com/neiliussattinius/pedal-presets`. LUNA reads the latest release.

LUNA may need a relaunch before a newly installed Add On shows in its Add Ons menu.

## Opening it

On the Timeline (or the Mixer), choose Pedal Presets from LUNA's Add Ons menu, under Browsers. It
opens docked in the side panel beside the Timeline. Select a track with Paradise Guitar Studio on
it: the panel shows that Paradise as it is set up: Everything at the top, then the five pedal slots
before the amp, the amp and the cab, and the five slots after it. It follows the track you select in LUNA.

That's all you need with Paradise on a track. If you'd rather have Pedal Presets in its own window,
set **Show as** at the top of the panel to floating; it then floats above LUNA's pages, and you can
set it back to docked any time. LUNA remembers your choice.

## With Paradise Guitar Studio's standalone mode

The standalone fills LUNA's main window, where the docked panel can't show. So here floating isn't
optional: detach the panel first.

1. Go to the Timeline view. That's where Pedal Presets starts, docked beside the Timeline, and
   the only place LUNA lets you open it at first (Add Ons menu, Browsers; the item is greyed out
   on other pages, the standalone included).
2. At the top of the panel, set **Show as** to floating. Pedal Presets detaches into its own
   window.
3. Open the standalone Paradise Guitar Studio. The Pedal Presets window floats next to it and
   shows the standalone's Paradise, with all your presets and boards.

LUNA remembers that you floated it, so you only do this once. Floating, it's listed under Windows
in the Add Ons menu, so after that you can open it from the standalone too.

## Using it

![The Pedal Presets panel: a Big Fuzz's saved presets, a Gold Overdrive changed after loading a preset, and the boards after the amp](docs/screenshots.png)

*Left to right: a pedal's saved presets, with the one it's on highlighted; a pedal changed after
loading a preset, with its four choices; the boards saved for the pedals after the amp.*

**Pedal presets**

- **Save** stores the pedal's current settings under a name, with an optional note (the song, the
  guitar, what you were going for). A preset belongs to the pedal, not to the slot or the amp, so
  it loads wherever that pedal sits.
- **Presets** lists that pedal's saved presets. Click one to load it; ↑ and ↓ step through them
  while you play. Each load is one step in LUNA's undo history.
- Change a pedal that isn't on a preset and its Save button lights up as **Save?**.
- Change a pedal after loading a preset and **How to handle unsaved changes?** lights up under its
  name, with four choices: revert to the preset, update the preset, save as a new one, or do
  nothing (leave it as it is, and stop counting it as a change to that preset).
- If loading a preset would replace settings you never saved, they're kept at the top of the list
  as **Reload previous unsaved settings**, so nothing you dialled in is lost by trying presets.
- Loading one of Paradise's own presets in LUNA starts afresh: nothing counts as a change to the
  preset, board, combo or Everything preset Pedal Presets loaded before it.
- The **i** button beside a preset shows its settings and lets you rename it, add a note, share it
  or delete it. The bin button deletes too, after asking.

**The amp and the cab**

![The Amp and cab section of Pedal Presets: the combos saved, with the one Paradise is on highlighted, and the Lion's amp presets](docs/amp-and-cab.png)

*Left: the combos, with the one Paradise is on highlighted. Right: the Lion's amp presets.*

The amp and the cab sit under **Amp and cab**, between the pedals before the amp and the pedals
after it, in the order your sound goes through them. Each has a card with Save and Presets, like a
pedal's, and the section has Save combo and Combos, like a side's boards.

- **Amp presets.** Choose the amp in Paradise, dial it in, and press **Save** on the amp's card.
  An amp preset keeps that amp's knobs and the amp output. It belongs to that amp: the Lion's
  presets show while Paradise is on the Lion, and to use the Ruby's, choose the Ruby in Paradise.
- **Cab presets.** Choose the cab in Paradise, set the room, and press **Save** on the cab's card.
  A cab preset keeps the room around that cab: the room amount and, on Paradise 2, the room type.
  In Paradise the mic comes with the cab (each choice in its list is a cab and a mic), so a cab
  preset has no mic of its own to set.
- **Choosing another amp or cab isn't an edit.** Its card just shows that amp's or cab's presets.
  Only turning the amp's knobs or changing the cab's room counts as changing a preset.
- **Combos.** When an amp and a cab go together, press **Save combo** at the top of the section.
  A combo keeps which amp, all its knobs and its output, which cab, and the room. Click one in
  **Combos** to load the whole pairing as one undo step; ↑ and ↓ step through them while you play.
  The amp and cab cards still show which of their own presets they're on.
- Change the amp or the cab after loading a combo and **How to handle unsaved combo changes?**
  lights up, with the same four choices a pedal has: revert to the combo, update it, save as a new
  combo, or do nothing.
  If loading a combo would replace an amp and cab you never saved, they're kept at the top of the
  list as **Reload previous unsaved combo**.
- **Which to save.** An amp preset is an amp sound you'd put in front of any cab. A cab preset is a
  room you like on that cab. A combo is the pairing itself.

**Pedalboards**

- **Save board** at the top of each side (before the amp, after the amp) stores that whole side:
  which pedal is in each slot, which are on, and all their settings.
- **Boards** lists that side's saved boards. Click one to load it, as one undo step. Boards have
  the same unsaved-changes choices and safety net as presets.

**Everything**

![The Everything presets in Pedal Presets on Paradise 1, one of them saved on Paradise 2](docs/everything.png)

- **Save everything** at the top of the panel keeps the whole of Paradise in one preset: both
  pedalboards, the amp and the cab, and what belongs to the rig as a whole (the noise gate, the
  output, each side's on/off and level, and the amp's on/off).
- **Presets** beside it lists them. Click one to load all of it as one undo step; ↑ and ↓ step
  through them. They have the same unsaved-changes choices and safety net as everything else.
- Paradise's own presets save the whole plugin too, but Paradise 1 and Paradise 2 keep theirs
  apart. An Everything preset loads on either. To bring a Paradise 2 preset (one of its factory
  presets, say) over to Paradise 1, load it in Paradise 2, press **Save everything**, then load
  that on Paradise 1.

We wanted Everything to be easy, but once one preset covers the whole of Paradise, it gets hard
to know when to ask whether you want to update it. When you change something after loading one,
are you changing that preset, or starting a new experiment? We did our best to handle what we
thought you'd be doing. A change you make by hand counts as a change to the preset, and **Do
nothing** tells Pedal Presets it isn't one. Loading one of Paradise's own presets in LUNA counts as
starting over. If it guesses wrong for the way you work, say so in Issues.

**Paradise 1 and 2**

Presets, boards, combos and Everything presets saved on either version load on the other. Paradise 2 adds pedals
Paradise 1 doesn't have (Fil-Tron, Tone Boost, Gate, Reverse Delay, Shimmer Reverb). A board that
uses them says "Needs Paradise 2" in the list; loaded on Paradise 1, the rest of the board loads and
those slots are left empty. Paradise 2 also adds four amps, more cabs, and the room type. A combo
with one of those amps or cabs says so in the list; loaded on Paradise 1, the rest of it loads and
that amp or cab is left as it is. An Everything preset does the same for its pedals, amp and cab.
A cab preset saved on Paradise 2 loads on Paradise 1 without its room type, and an Everything
preset without the noise gate's position, which only Paradise 2 has.

**Sharing**

Open **Sharing** at the bottom of the panel, tick the presets, boards, combos and Everything
presets you want to share, and copy them as text to paste into an email or a message. To add presets someone sent you,
paste their text into the box and press **Add what's pasted**.

**Where your presets are kept**

In LUNA on this computer, in the Add On's own storage, not in the session: they're there in every
session. They stay through updates of Pedal Presets. To keep a copy somewhere else, select
everything in Sharing and save the copied text.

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
