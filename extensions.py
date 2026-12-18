"""Erweiterungen (3.9): neue Seitentypen als eigene Ordner unter erweiterungen/<id>/ – ohne die Kern-Dateien anzufassen.

Ein Ordner enthält:
  manifest.json  {"id": "stoppuhr", "type": "stopwatch", "name": "Stoppuhr", "version": 1,
                  "duration": 20, "options": {…Standardwerte…}}
  panel.py       def page(p, cx, pid, h) -> str     C++ der Seite (h = yaml_gen mit allen Helfern)
                 def visible(p, pid, h) -> str|None  optional: C++-Bedingung, wann die Seite gezeigt wird
  studio.js      PixelPanelExt.register({type, meta, groups, summary, draw, i18n})  – Editor + Vorschau

Fehlt ein Ordner (Baustein ausgeschaltet), „ruhen“ Seiten dieses Typs nur (cfg["ruhend"]) und kommen zurück,
sobald die Erweiterung wieder da ist. Fehler in einer Erweiterung legen nie das Studio lahm – sie wird übersprungen.
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

ID_RX = re.compile(r"[a-z][a-z0-9_]{1,30}")
LOADED = []      # [{id, type, name, version, js}]
ERRORS = []      # [{id, error}]
VISIBLE = {}     # type -> visible(p, pid, h)


def load(root: Path, yaml_gen, templates: dict, names: dict, scroll_opts: dict):
    base = root / "erweiterungen"
    LOADED.clear()
    ERRORS.clear()
    VISIBLE.clear()
    if not base.is_dir():
        return
    for d in sorted(base.iterdir()):
        if not d.is_dir() or d.name.startswith((".", "_")):
            continue
        try:
            m = json.loads((d / "manifest.json").read_text("utf-8"))
            eid, typ = str(m.get("id") or d.name), str(m.get("type") or "")
            if not ID_RX.fullmatch(eid) or not ID_RX.fullmatch(typ):
                raise ValueError("id/type ungültig (nur a–z, 0–9, _)")
            if typ in templates or typ in yaml_gen.PAGES:
                raise ValueError(f"Seitentyp „{typ}“ gibt es schon im Studio")
            spec = importlib.util.spec_from_file_location(f"pp_ext_{eid}", d / "panel.py")
            mod = importlib.util.module_from_spec(spec)
            sys.modules[spec.name] = mod
            spec.loader.exec_module(mod)
            if not callable(getattr(mod, "page", None)):
                raise ValueError("panel.py braucht eine Funktion page(p, cx, pid, h)")
            yaml_gen.PAGES[typ] = (lambda f: (lambda p, cx, pid: f(p, cx, pid, yaml_gen)))(mod.page)
            if callable(getattr(mod, "visible", None)):
                VISIBLE[typ] = yaml_gen.EXT_VISIBLE[typ] = mod.visible
            opts = dict(m.get("options") or {})
            if m.get("scroll", True):
                opts = {**scroll_opts, **opts}
            name = str(m.get("name") or eid)[:40]
            templates[typ] = {"name": name, "duration": int(m.get("duration") or 20), "options": opts}
            names[typ] = name
            js = (d / "studio.js")
            LOADED.append({"id": eid, "type": typ, "name": name, "version": m.get("version"),
                           "js": f"erweiterungen/{d.name}/studio.js" if js.exists() else None})
        except Exception as e:  # noqa: BLE001 – eine kaputte Erweiterung darf das Studio nicht stoppen
            ERRORS.append({"id": d.name, "error": f"{type(e).__name__}: {e}"[:300]})
            print(f"[Erweiterungen] {d.name} übersprungen: {e}", flush=True)
    if LOADED:
        print("[Erweiterungen] geladen: " + ", ".join(f"{x['name']} ({x['type']})" for x in LOADED), flush=True)


def script_tags(tag: str) -> str:
    """<script>-Tags für index.html: Register + alle studio.js (vor app.js)."""
    out = [f'<script src="static/ext.js?v={tag}"></script>']
    for x in LOADED:
        if x["js"]:
            out.append(f'<script src="{x["js"]}?v={tag}"></script>')
    return "".join(out)


def info():
    return {"loaded": [{k: x[k] for k in ("id", "type", "name", "version")} for x in LOADED], "errors": list(ERRORS)}
