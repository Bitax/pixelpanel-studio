"""Stoppuhr: zählt hoch, solange eine Entität in einem bestimmten Zustand ist (z. B. „on“ oder „open“).

Der ESP merkt sich den Startzeitpunkt (Unix-Zeit) in einer gespeicherten Variable – so läuft die Uhr
nach einem Neustart des Panels mit der richtigen Zeit weiter. Ist die Entität in einem anderen
Zustand, steht „0:00“ da.
"""

MAX_STATES = 8


def _states(o):
    """Zustände aus dem Textfeld („on, open“) -> Liste, ohne Leerzeichen, höchstens 8."""
    raw = str(o.get("states") or "on")
    out = []
    for s in raw.split(","):
        s = s.strip()[:40]
        if s and s not in out:
            out.append(s)
    return out[:MAX_STATES] or ["on"]


def _cbytes(s):
    """Text als C++-String, Byte für Byte (UTF-8) – so passt er genau zum Zustand aus Home Assistant."""
    out = []
    for b in s.encode("utf-8"):
        c = chr(b)
        out.append(c if 32 <= b < 127 and c not in '"\\?' else "\\%03o" % b)
    return '"' + "".join(out) + '"'


def page(p, cx, pid, h):
    o = p["options"]
    if not o.get("entity"):
        raise h.GenError(f"Stoppuhr „{p.get('name')}“: bitte eine Entität auswählen.")
    st = cx.sensor(f"{pid}_v", o["entity"])
    t0 = cx.glob(f"{pid}_t0", "int32_t", "0", restore=True)   # Startzeit, übersteht einen Neustart
    match = " || ".join(f"s == {_cbytes(x)}" for x in _states(o))

    # Jede Sekunde: läuft die Entität gerade? Startzeit setzen oder zurück auf 0.
    # Solange der Wert aus HA noch fehlt (direkt nach dem Start) oder „unavailable“ ist, bleibt alles, wie es war.
    cx.step(pid, f"""
{{ const std::string &s = {st};
  if (!(s.empty() || s == "unavailable" || s == "unknown")) {{
    if ({match}) {{ if ({t0} == 0) {{ auto tt = id(ha_time).now(); if (tt.is_valid()) {t0} = (int32_t) tt.timestamp; }} }}
    else {t0} = 0;
  }} }}
""")

    main, acc = h.color(o.get("color")), h.color(o.get("accent"))
    title = h.ascii_text(o.get("title", ""))
    ref = h.icon_ref(cx, o.get("icon") or "")
    day = "T" if cx.lang == "de" else "d"

    code = f"ICOL = {h.color(o.get('icon_color') or '#0a84ff')};\n"
    code += (ref[0] + "\n") if ref else ""
    code += f"""
    long r = 0;
    {{ auto tt = id(ha_time).now(); if ({t0} > 0 && tt.is_valid()) r = std::max(0L, (long) tt.timestamp - (long) {t0}); }}
    std::vector<Ln> L;
    char buf[24];
    """
    if title or ref:
        code += f"""
    {{ Ln l = mk({h.cstr(title)}, {acc}, 1, 2); l.sc = {h.tsc(o)}; {f"l.ic = {ref[1]}; l.ih = {ref[2]}; l.pal = {ref[3]};" if ref else ""} L.push_back(l); }}
    """
    code += f"""
    if (r >= 86400) snprintf(buf, sizeof(buf), "%ld{day} %ldh", r / 86400, r / 3600 % 24);
    else if (r >= 3600) snprintf(buf, sizeof(buf), "%ld:%02ld:%02ld", r / 3600, r / 60 % 60, r % 60);
    else snprintf(buf, sizeof(buf), "%ld:%02ld", r / 60, r % 60);
    L.push_back(mk(buf, {t0} > 0 ? {main} : {h.GREY}, 0, 0));
    lay(L, {h.lay_args(o)});
    """
    return code


def visible(p, pid, h):
    """Nur zeigen, solange die Uhr läuft – wenn „Nur wenn aktiv“ eingeschaltet ist."""
    if (p.get("options") or {}).get("only_active"):
        return f"id({pid}_t0) > 0"
    return None
