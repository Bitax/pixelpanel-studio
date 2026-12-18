# Changelog

## 3.9 – extensions

- **New: stopwatch** – counts how long an entity has been on, open or active, and keeps the right time after a panel restart
- **New: pet** – a pixel cat or pixel dog walks along the bottom of the panel, now and then jumps onto the filled part of the bar, sometimes looks at you with a heart and celebrates when a timer ends (Overview → Pet, can be hidden per page)
- **New: word clock** – shows the time in glowing words (“IT IS TWENTY PAST THREE”), with minute dots, a matching grid for 1 to 4 panels, in German or English depending on the panel language
- **New: Stream status** – shows which Twitch channels are live right now, with viewers and stream time (two-line list or split, smooth scrolling, “LIVE!” when a stream starts)
- **New: life counter** – how old your family is exactly (years, months, weeks, days, with time of birth also hours and minutes) as a family photo with your own pixel figures; styles family photo, spotlight, portrait card and compact list; on birthdays a crown, party hats, cake and confetti
- **New:** groundwork for extensions – new page types can come as their own folder; pages of a missing extension rest and come back later
- **Fix:** if the panel runs a different version, “Apply & send to panel” always flashes the firmware; the notice has its own button

## 3.8 – music in the foreground

- **New:** “Show only the media player” – while music plays, all other pages pause; running timers take turns with the music, a timer with “Show only this timer” comes first
- **Fix:** “Show immediately” also jumps when music continues after a pause, and when a new timer starts while “DONE” is still shown

## 3.7 – media player

- **Media player page:** title, artist and play time from Spotify & co. in five animated styles (Classic, Ambient, Vinyl, Neon frame, Stardust) – appears as soon as music plays, accent colour also from the album cover
- **Fix:** night mode keeps the light and dark parts of icons (the white ₿ is visible again)
- **Fix:** the panel's power supply current now stays in line with the value set in the Studio

## 3.6

- **Fix:** the panel now comes back on after switching **Display** off (or after quiet hours “Off”) – before, it stayed dark until a restart

## 3.5 – night mode

- **Night mode:** quiet hours can now be “Night” – dimmed and everything in red
- New switch **Night mode** in Home Assistant (e.g. for an automation) and **Preview night** in the settings

## 3.4

- **Update screen:** the panel now only shows UPDATE while uploading over Wi-Fi (no progress bar – it stood still at 0 %)

## 3.3

- **Calendar:** all-day events are recognised on the panel again (no more “00:00” and cut-off titles)
- **Update screen:** while uploading over Wi-Fi the panel only shows UPDATE, a progress bar and the percentage – less load on the ESP32

## 3.2.1

- Works with the new **ESPHome Device Builder** (ESPHome 2026.6+)
- New upload method **ESPHome folder** (default): PixelPanel puts the configuration into the Device Builder, you click **Install** – no open port. Needs access to the Home Assistant configuration folder.
- Upload method **Automatic** for the new Device Builder, with **Test connection**

## 3.2 – animated icons

### New
- **Animated icons** – switch on “Animate icon” for value, entity and timer pages: the light bulb glows with rays when the light is on (grey when off), the colour light cycles its colours, the drum of the washing machine and dryer turns, the dishwasher sprays, the fan spins and the hourglass trickles while the timer runs
- Decide what counts as “on”: optionally a separate entity (e.g. the smart plug) and a threshold “Running above” for power sensors (e.g. 5 W)
- **Timer page: border flashes when done** – optional, in a colour of your choice (default red), as long as “DONE” is shown
- New icons: **dryer** and **fan**
- Timer example in the preview can now also show “finished”
- Animated GIF at the top of the README

### Fixed
- Settings → Panel & hardware → Power supply: the bar, its colour and the sentence now update immediately while you type the amps (before only after e.g. choosing another ESP)

## 3.1

- First release as a Home Assistant app (sidebar, no token needed)
- Per-page overflow handling for long text: scroll, cut or hide – with speed and “run without stopping”
- One text-size slider per stack field incl. the new tiny **Mini** font
- Calendar page as an iPhone-like list (today / tomorrow / date), multi-day events
- Chart page (history of a sensor)
- Umlauts, € and ° are shown correctly on the panel
- “Stay signed in (30 days)” and a list of signed-in devices with sign-out per device
- Panel keeps the time even without Home Assistant (SNTP)
- English panel texts: English number format and English entity names in Home Assistant
- Settings stay in sync between several open browsers

---

## Deutsch

### 3.6

- **Behoben:** Das Panel geht nach „Anzeige“ aus (oder Ruhezeit „Aus“) wieder an – vorher blieb es bis zum Neustart dunkel

### 3.5 – Nachtmodus

- **Nachtmodus:** Die Ruhezeit kann jetzt auch „Nacht“ sein – gedimmt und alles in Rot
- Neuer Schalter **Nachtmodus** in Home Assistant (z. B. für eine Automation) und **Nacht ansehen** in den Einstellungen

### 3.4

- **Update-Bildschirm:** Beim Übertragen per WLAN zeigt das Panel nur noch UPDATE (ohne Balken – der blieb bei 0 % stehen)

### 3.3

- **Kalender:** Ganztägige Termine werden auf dem Panel wieder erkannt (kein „00:00“ und kein abgeschnittener Titel mehr)
- **Update-Bildschirm:** Beim Übertragen per WLAN zeigt das Panel nur UPDATE, einen Fortschrittsbalken und die Prozentzahl – weniger Last für den ESP32

### 3.2 – animierte Icons

- **Animierte Icons** – „Icon animieren“ für Wert-, Entitäten- und Timer-Seiten: Die Glühbirne leuchtet mit Strahlen, wenn das Licht an ist (aus = grau), das Farblicht wechselt die Farben, die Trommel von Waschmaschine und Trockner dreht sich, die Spülmaschine sprüht, der Ventilator dreht sich und die Sanduhr rieselt, solange der Timer läuft
- Einstellbar, was als „an“ zählt: auf Wunsch eine eigene Entität (z. B. die Steckdose) und „Läuft ab“ für Leistungs-Sensoren (z. B. 5 W)
- **Timer-Seite: Rahmen blinkt, wenn fertig** – optional, Farbe wählbar (Standard Rot), solange „FERTIG“ angezeigt wird
- Neue Icons: **Trockner** und **Ventilator**
- Das Timer-Beispiel in der Vorschau kann jetzt auch „fertig“ zeigen
- Animiertes GIF oben in der README
- **Behoben:** Einstellungen → Panel & Hardware → Stromversorgung – Balken, Farbe und Satz aktualisieren sich jetzt sofort beim Eintippen der Ampere (vorher erst z. B. nach dem Wechsel des ESP)
