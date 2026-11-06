# 6. Quiet hours & evening dimming

*Settings → General* (or *Overview → Quiet hours → Set up*)

![General](../images/en/settings_general.png)

## Quiet hours

The panel doesn't need to shine at night. For **each night** separately:

| Setting | Meaning |
|---|---|
| **Quiet hours** (switch) | turns quiet hours on/off as a whole |
| **Mo → Tu …** | the night from Monday to Tuesday etc., each with its own tick |
| **From / to** | e.g. 23:00 to 06:30. A start before noon counts as after midnight (e.g. 00:30) |
| **Off / Dimmed / Night** | completely off, only faintly lit or **Night**: faintly lit and everything in red (see below) |
| **Apply Monday to all** | copies Monday's times to every night |
| **Dimmed & night brightness** | how bright the panel is on “Dimmed” or “Night” nights (percent) – 3–5 % is often enough at night |
| **Visible when dimmed or at night** | which pages keep running on these nights – the clock is often enough at night |

The bar under each night shows noon to noon: normal, evening dimming, off, dimmed or night (red).

## Night mode

At night red light dazzles much less than white or blue. In **night mode** the panel is dimmed and shows **everything in red** – clock, weather, icons. Every colour becomes red of the same brightness, so everything stays easy to read. Icons keep their light and dark parts – the white ₿ stays visible on the coin.

There are two ways:

- **At set times:** choose **“Night”** for a night in the quiet hours. *Dimmed & night brightness* and *Visible when dimmed or at night* apply.
- **By switch:** in Home Assistant the panel has the switch **“Night mode”** – regardless of the times, e.g. by automation when the bedroom light goes off. All pages keep running as usual, just dimmed and in red. If the quiet hours are set to “Off” right now, the panel still stays dark.

**Preview night** (*Settings → General → Night mode*) shows in the preview how the panel looks at night – nothing changes on the panel itself.

> **Tip.** At the very bottom (1 %) thin lines may disappear on the panel. Try what is still easy to read for you.

## Evening dimming

Before quiet hours the panel gets darker step by step so it doesn't dazzle in the evening.

| Setting | Meaning |
|---|---|
| **Evening dimming** | on/off |
| **Start** | 30 min, 1, 2 or 3 h before quiet hours |
| **Evening brightness** | at most this bright (5–90 %) – if it was already set darker, it stays darker |
| **Dim gently** | over 15 minutes instead of all at once |

Evening dimming always ends exactly when quiet hours begin – overlaps are impossible.

## Good to know

- Everything runs **in the panel itself** – even without PC and Home Assistant.
- Home Assistant gets a switch **“Quiet hours”** to suspend it, e.g. for a party.
- The **time format** (24 h / 12 h) applies everywhere: clock, timer end time, quiet hours.
- Changing times needs **“Apply & upload to panel”** once.
