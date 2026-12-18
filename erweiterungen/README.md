# Erweiterungen (ab 3.9)

Jeder Unterordner hier ist **ein eigener Seitentyp**. Das Studio lädt beim Start alle Ordner selbst –
die Kern-Dateien (`server.py`, `yaml_gen.py`, `static/app.js`, `static/renderer.js`) bleiben unverändert.
Fehlt ein Ordner, **ruhen** die Seiten dieses Typs (`ruhend` in der Konfiguration) und kommen mit allen
Einstellungen zurück, sobald der Ordner wieder da ist.

```
erweiterungen/<id>/
  manifest.json   Name, Seitentyp, Standardwerte
  panel.py        Firmware-Teil: C++ für die Seite auf dem ESP
  studio.js       Studio-Teil: Einstellungen, Vorschau, englische Texte
```

## manifest.json

```json
{ "id": "stoppuhr", "type": "stopwatch", "name": "Stoppuhr", "version": 1, "duration": 20,
  "options": { "entity": "", "title": "", "color": "#ffffff", "accent": "#ff9f0a", "scale": 0, "valign": 1, "halign": 1 } }
```

- `id` und `type`: nur `a–z`, `0–9`, `_` – `type` darf keinen eingebauten Typ (clock, value, timer, media …) verwenden.
- `options`: Standardwerte einer neuen Seite. Die Laufschrift-Optionen (overflow, scroll_speed …) kommen automatisch dazu
  (`"scroll": false` schaltet das ab).

## panel.py

```python
def page(p, cx, pid, h):
    """C++, das in den aktuellen Bereich (OX/OY/DW/DH) zeichnet. h = yaml_gen mit allen Helfern."""
    o = p["options"]
    val = cx.sensor(f"{pid}_v", o["entity"])          # HA-Wert auf den ESP holen
    run = cx.glob(f"{pid}_run", "int", "0")           # eigene Variable auf dem ESP
    cx.step(pid, f"if ({val} == \"on\") {run}++;")    # läuft jede Sekunde
    return f'std::vector<Ln> L; L.push_back(mk(std::to_string({run}), {h.color(o.get("color"))}, 0, 0)); lay(L, {h.lay_args(o)});\n'

def visible(p, pid, h):          # optional: wann die Seite gezeigt wird (C++-Bedingung)
    return f"id({pid}_run) > 0"
```

Wichtig: Nutzer-Texte immer über `h.cstr(...)` / `h.ascii_text(...)`, Farben über `h.color(...)`, Entitäten nur über
`cx.sensor(...)` (prüft die Namen) – so kommt nie ungeprüfter Text in die Firmware.

## studio.js

```js
PixelPanelExt.register({
  type: "stopwatch",
  meta: { title: "Stoppuhr", color: "#ff9f0a", icon: "<svg …>", sub: "Läuft hoch, solange ein Schalter an ist" },
  groups(base, area, ctx, A, tf) {      // A: el, group, row, toggle, textField, colorField, seg, sizeRows, placeRow, entityRow …
    return [A.group("Quelle", [A.entityRow(base, "entity", { label: "Schalter" })]),
            A.group("Farben", [A.row("Hauptfarbe", A.colorField(`${base}.color`))])];
  },
  summary(p, A) { return p.options.entity || "⚠︎ Entität fehlt"; },
  draw(s, o, ctx, R) {                  // Vorschau – soll genauso aussehen wie panel.py auf dem ESP
    return s.lay([R.mk("0:42", R.hex(o.color), 0, 0)], ...R.layArgs(o));
  },
  i18n: { "Stoppuhr": "Stopwatch", "Läuft hoch, solange ein Schalter an ist": "Counts up while a switch is on" },
});
```

Fehler in einer Erweiterung legen das Studio nicht lahm – sie wird übersprungen und im Protokoll genannt.
