# Pedal Presets

![Pedal Presets](icon.png)

An Add On for Universal Audio LUNA that saves and recalls settings for the pedals in UAD Paradise
Guitar Studio.

Paradise saves presets for the whole plugin. Pedal Presets saves them for one pedal at a time: dial
in a Big Fuzz you love, save it, and bring it back on any track, whatever amp and other pedals are
around it. The amp and the cab get presets of their own too, and can be saved together as a combo.
It can also save a whole pedalboard, one for the pedals before the amp and one for the pedals
after it. Lastly, you can create an "Everything" Preset that saves everything at once - much like
the native Paradise Presets, but keeping it there in one place for you.

![Pedal Presets docked beside the Timeline in LUNA, next to Paradise Guitar Studio 2's window](docs/paradisePedalPresets.png)

Needs LUNA 3.1.2 or newer and Paradise Guitar Studio (version 1 or 2). Tested on macOS; not yet on
Windows.

## What it can do

- **Presets for one pedal at a time.** Save a pedal's settings under a name, with a note, and load
  them on any track, wherever that pedal sits and whatever is around it.
- **The amp and the cab too.** Amp presets, cab presets (the room around the cab), and combos that
  keep an amp and a cab together.
- **Whole pedalboards.** A board for the pedals before the amp and one for the pedals after it.
- **Everything at once.** The whole of Paradise in one preset, which loads on Paradise 1 and
  Paradise 2 alike.
- **Try presets freely.** ↑ and ↓ step through them while you play, each load is one step in
  LUNA's undo, and settings you never saved are kept at the top of the list.
- **Knows when you've changed something.** Change a pedal after loading a preset and it offers to
  revert, update the preset, save a new one, or leave it.
- **Share them.** Copy presets as text to send in an email or a message. A session you send
  someone carries a copy of your presets too, and they can keep the ones they want.
- **Kept safe.** Your presets are kept in LUNA's own preferences, with a backup in each session
  you use Pedal Presets in.

## What's new in 0.1.21

**Updating from 0.1.19 or earlier? Read this first.** Those versions kept your presets in the
panel's own storage, and LUNA gives every new install of an Add On fresh, empty storage, an update
included. So before you update, open **Sharing** at the bottom of the panel, tick everything, copy
it, and keep the text somewhere safe. After updating, paste it back and press **Add what's
pasted**. Already updated and your presets are gone? They're still on your Mac: see **If your
presets vanished after an update**, below.

- **Your presets stay through updates.** They're now kept in LUNA's own preferences on your
  computer, which updating or reinstalling Pedal Presets doesn't touch. Only resetting LUNA's
  preferences clears them.
- **A backup in every session.** Pedal Presets also keeps a copy of your library inside each
  session you use it in, saved when you save the session. If the panel ever opens empty, open the
  latest session you've used it in and it offers to put your presets back. Your own library always
  comes first: a session's copy is only offered when yours is empty.
- **Presets from a shared session.** When a session someone sends you holds presets you don't
  have, the panel says so. **Browse them** to load any and hear it, then **Keep** the ones you
  want, or **Keep all of these**. If several people's presets are in the session, **Next library**
  goes through them one at a time. Your own presets aren't changed unless you keep something.
- **A heads-up when the panel is empty.** If Pedal Presets opens with no presets, it asks whether
  you were expecting some. Say yes and it tells you where they may be and how to bring them back.
  Say you're new and it shows you how to save your first preset, and doesn't ask again.
- **A way back for presets lost in an earlier update.** One line pasted into Terminal finds the
  presets earlier versions left on your Mac and copies them, ready to paste into Sharing. What it
  does, and how to use it, is under **If your presets vanished after an update**, below.
- **Switching sessions.** While LUNA opens a session, the panel says "Opening" and the session's
  name, and waits for it, instead of sometimes stopping at "No session open".
- **Up to date with LUNA.** Built on UA's latest LUNA Builder SDK.

Earlier versions: see [Releases](https://github.com/neiliussattinius/pedal-presets/releases).

## Installing

Any one of these:

- Download `Pedal-Presets-<version>.lunaaddon` from the latest release on this page and
  double-click it. Installing over an earlier version asks whether to add or replace: choose
  replace.
- In LUNA's Add On showcase, import this repo by its address,
  `https://github.com/neiliussattinius/pedal-presets`. LUNA reads the latest release.

LUNA may need a relaunch before a newly installed Add On shows in its Add Ons menu.

Updating from 0.1.19 or earlier? Copy your presets from Sharing first: see **What's new in
0.1.21**, above.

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
thought you'd be doing. If it guesses wrong for the way you work, say so in Issues.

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

**A session from someone else**

A session someone sends you may hold a copy of their Pedal Presets library (see below), or several
if more than one person has worked on it. When any of them has presets you don't, the panel says
so, and **Browse them** shows just those presets in place of yours for a while, one library at a
time: load any to hear it, press **Keep** on one to copy it into your presets, or **Keep all of
these**. **Next library** moves on to the next one, and **Back to my presets** ends it. Your own
presets aren't changed by any of it.

**After an update**

LUNA keeps the panel loaded while it's hidden, so after installing a new version press **↻** at
the top right of the panel (or relaunch LUNA). The version number is beside the title.

Reports and ideas are welcome in Issues.

## Where your presets are kept

Pedal Presets keeps your presets in LUNA's own preferences on this computer, not in a session, so
they're there in every session and they stay through updates of Pedal Presets. (Up to 0.1.19 they
were kept in the panel's own storage, which an update empties; see below.)

Anything that resets or deletes LUNA's preferences takes them with it, so it's worth backing them
up every so often: open **Sharing**, tick everything, copy it, and save the text somewhere safe, in
a note or a file. To bring them back, paste that text into Sharing and press **Add what's pasted**.

Pedal Presets also keeps a second backup inside each session you use it in, saved with the session
when you save it. If the panel ever opens empty (after LUNA's preferences are reset, say), open the
latest session you've used it in and it offers to put them back. (If the session holds copies from
more than one person, browse them and press **Put these back** on yours.) Your library in LUNA's
preferences always comes first: a session's copy is only offered when that is empty.

Because that copy travels with the session, sending someone a session also sends them your
presets. When they open it, their panel offers to browse them and keep the ones they want (see
**A session from someone else** above). Nothing changes in their library unless they keep something,
and nothing they do changes yours.

## If your presets vanished after an update

Pedal Presets 0.1.19 and earlier kept your presets in the panel's own storage, and LUNA gives each
new install of an Add On fresh, empty storage, an update included. So updating Pedal Presets, or
reinstalling it, could open it with an empty library. Your presets weren't deleted: they're still on
your Mac, in the storage the earlier install used. A short script brings them back.

**What the script does, before you decide to use it**

- It reads two kinds of file. The first is the storage LUNA keeps for each install of Pedal
  Presets, in `~/Library/WebKit/com.uaudio.luna` (it checks the label on each storage folder there
  to find Pedal Presets' own). The second is Pedal Presets' file in LUNA's preferences,
  `com.neilsattin.pedal_presets_prefs.json`. It looks for that file in LUNA's preferences folder,
  in a renamed copy of that folder, in the Trash, and anywhere Spotlight has seen a file of that
  name. It doesn't read your sessions, other Add Ons' storage, or anything else.
- It copies what it finds to a temporary folder, reads the copies there, and deletes that folder
  when it's done. It doesn't change, move or delete any of LUNA's files.
- It puts the libraries it finds together. Where there's more than one copy of a preset, board,
  combo or Everything preset, it keeps the one you changed last, and it leaves out anything you
  deleted (something deleted in 0.1.19 or earlier may come back, since those versions didn't keep
  a note of it).
- The one thing it changes is your clipboard, which ends up holding your presets as text, the
  same text Sharing copies. It sends nothing anywhere, needs no password and installs nothing.
- It uses only what comes with macOS. It's about 140 lines, and you can read every one of them
  here: [tools/recover-library.sh](https://github.com/neiliussattinius/pedal-presets/blob/main/tools/recover-library.sh).

**To get them back**

1. Open Terminal (in Applications, Utilities).
2. Paste this line and press Return:

   ```
   curl -fsSL https://raw.githubusercontent.com/neiliussattinius/pedal-presets/main/tools/recover-library.sh | zsh
   ```

   The first part downloads the script from this repository, and `| zsh` runs it. It tells you
   what it found, such as "Found 2 Pedal Presets libraries: 21 presets, 5 boards, 2 combos,
   1 Everything preset", and that it copied them.
3. In Pedal Presets, open **Sharing** at the bottom, paste into the box and press **Add what's
   pasted**. Anything you already have is skipped.

Rather look at the script on your own Mac before it runs? Download it, open it in TextEdit, and
run it when you're ready, one line at a time:

```
curl -fsSL https://raw.githubusercontent.com/neiliussattinius/pedal-presets/main/tools/recover-library.sh -o ~/recover-library.sh
open -e ~/recover-library.sh
zsh ~/recover-library.sh
```

You can delete `recover-library.sh` from your home folder afterwards.

If it says "No Pedal Presets storage found on this Mac", there's nothing left from an earlier
version on this Mac. If you used Pedal Presets on another Mac, try it there.

Newer versions keep your presets in LUNA's own preferences, so updates no longer empty the library.
Resetting LUNA's preferences (deleting LUNA's "workspace" folder, which support sometimes suggests)
removes that copy, and can leave the panel empty again. Then first open a session you've used
Pedal Presets in: it offers the copy saved with that session. If none does, the same steps above
bring your presets back, since Pedal Presets also keeps a copy where that reset doesn't reach. These steps are for a Mac; if you lost
presets on Windows, say so in Issues.

## Developing

`npm test` runs the tests against the SDK's mock engine (no LUNA needed). `npm run serve` serves
the panel to a running LUNA, `npm run release` packs the `.lunaaddon` from the last commit, and
`npm run icon` redraws the icon and `npm run screenshots` the README's screenshot (example
presets on the SDK's mock engine). `npm run serve` and `npm run release` need UA's LUNA Builder SDK
(see `tools/ua-builder.mjs` for where it looks).

## License

MIT, see `LICENSE`. `vendor/luna.global.js` is UA's LUNA Builder SDK, under the Apache License 2.0
(`vendor/LICENSE`, `vendor/NOTICE`).
