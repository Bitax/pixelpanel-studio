"""Stream-Status: welche Twitch-Kanäle gerade live sind – mit Zuschauern und Streamzeit.

Daten kommen aus der Twitch-Integration von Home Assistant (ein Sensor pro Kanal):
Zustand „streaming“/„offline“, Attribute „viewers“ und „started_at“.
Zwei Stile: „list“ (Doppelzeile, 3 Kanäle pro Bild) und „split“ (Zweiteiler, 2 Kanäle pro Bild).
Passen nicht alle Kanäle auf die Fläche, scrollt die Liste langsam runter, bleibt stehen und wischt
schneller wieder hoch – mit Zwischenschritten (eigener kleiner Bildspeicher), damit nichts ruckelt.
"""
import re

MAX_CHANNELS = 8
COLORS = ["#a050ff", "#3cc8ff", "#ff8c28", "#3cdc78", "#ff5aaa", "#ffd60a", "#ff453a", "#64d2ff"]
STYLES = ("list", "split")
FLASH_MS = 3500

TEXT = {
    "de": {"empty": "NIEMAND LIVE", "off": "OFFLINE", "live": "LIVE!", "thou": ".", "dec": ","},
    "en": {"empty": "NOBODY LIVE", "off": "OFFLINE", "live": "LIVE!", "thou": ",", "dec": "."},
}


def _int(v, d, lo, hi):
    try:
        v = int(float(v))
    except (TypeError, ValueError):
        v = d
    return max(lo, min(hi, v))


def channels(o, h):
    """Gültige Kanäle (angezeigt und/oder überwacht) – gleiche Reihenfolge wie im Studio."""
    out = []
    for c in (o.get("channels") or [])[:MAX_CHANNELS]:
        if not isinstance(c, dict):
            continue
        ent = str(c.get("entity") or "").strip()
        if not ent:
            continue
        show = c.get("show", True) is not False
        watch = c.get("watch", True) is not False
        if not (show or watch):
            continue
        raw = str(c.get("name") or "").strip() or ent.split(".", 1)[-1].replace("_", " ")
        name = h.ascii_text(raw.upper())[:30].strip() or "?"
        col = c.get("color") or COLORS[len(out) % len(COLORS)]
        out.append({"ent": ent, "name": name, "color": col, "show": show, "watch": watch})
    return out


def _lead_index(pid):
    m = re.match(r"p(\d+)_", str(pid))
    return int(m.group(1)) if m else None


# ---------------------------------------------------------------- Hilfen fürs Zeichnen (einmal pro Bild)
HELPERS = r"""
// ---- Stream-Status (Erweiterung): eigener Zwischenspeicher für weiches Scrollen mit Zwischenschritten
static std::vector<uint8_t> SSB;
int SSW = 0, SSH = 0, SSY0 = 0, SSX0 = 0, SSX1 = 0;
auto ss_begin = [&](int y0) { SSW = DW; SSH = DH + 1; SSY0 = y0; SSX0 = 0; SSX1 = DW; SSB.assign((size_t) SSW * SSH * 3, 0); };
auto ss_px = [&](int x, int y, Color c) {
if (x < SSX0 || x >= SSX1 || x < 0 || x >= SSW) return;
int r = y - SSY0;
if (r < 0 || r >= SSH) return;
size_t o = ((size_t) r * SSW + x) * 3;
SSB[o] = c.r; SSB[o + 1] = c.g; SSB[o + 2] = c.b;
};
auto ss_rect = [&](int x, int y, int w, int h, Color c) { for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) ss_px(x + i, y + j, c); };
auto ss_bits = [&](int x, int y, const uint8_t* rows, int h, Color c) {
for (int r = 0; r < h; r++) { uint8_t b = rows[r]; for (int k = 0; b && k < 8; k++) if (b & (0x80 >> k)) ss_px(x + k, y + r, c); }
};
// q = 3: Mini-Schrift, sonst normale Schrift (1×)
auto ss_tx = [&](int x, int y, int q, Color c, const char* s) {
for (; *s; s++) {
int i = GI((uint8_t) *s);
if (i < 0) continue;
if (q == 3) { ss_bits(x, y, MB[i], TH(3), c); x += MW[i]; }
else { ss_bits(x, y, FB[i], 7, c); x += FW[i]; }
}
};
// Zwischenspeicher aufs Panel: Zeile y mischt Zeile y und y+1 (frac/256), Ränder optional weich ausblenden
auto ss_blit = [&](int frac, bool ftop, bool fbot) {
static const int FD[3] = {38, 102, 179};
for (int y = 0; y < SSH - 1; y++) {
int fade = 256;
if (ftop && y < 3) fade = FD[y];
if (fbot && SSH - 2 - y < 3) fade = std::min(fade, FD[SSH - 2 - y]);
const uint8_t* a = &SSB[(size_t) y * SSW * 3];
const uint8_t* b = a + SSW * 3;
for (int x = 0; x < SSW; x++, a += 3, b += 3) {
if (!(a[0] | a[1] | a[2] | b[0] | b[1] | b[2])) continue;
int r = (a[0] * (256 - frac) + b[0] * frac) >> 8, g = (a[1] * (256 - frac) + b[1] * frac) >> 8, bl = (a[2] * (256 - frac) + b[2] * frac) >> 8;
if (fade < 256) { r = r * fade >> 8; g = g * fade >> 8; bl = bl * fade >> 8; }
if (r | g | bl) FR(x, y, 1, 1, Color(r, g, bl));
}
}
};
auto ss_num = [](const std::string& s) -> long {
long v = 0; bool any = false;
for (char c : s) { if (c >= '0' && c <= '9') { any = true; if (v < 100000000L) v = v * 10 + (c - '0'); } else if (any) break; }
return any ? v : -1;
};
auto ss_views = [](long v, char th, char dc) -> std::string {
char b[16];
if (v < 0) return "-";
if (v >= 1000000) snprintf(b, sizeof b, "%ld%c%ldM", v / 1000000, dc, (v / 100000) % 10);
else if (v >= 100000) snprintf(b, sizeof b, "%ldK", v / 1000);
else if (v >= 1000) snprintf(b, sizeof b, "%ld%c%03ld", v / 1000, th, v % 1000);
else snprintf(b, sizeof b, "%ld", v);
return b;
};
auto ss_dur = [](int32_t s) -> std::string { char b[16]; if (s < 0) s = 0; snprintf(b, sizeof b, "%d:%02d", (int) (s / 3600), (int) (s / 60 % 60)); return b; };
// pulsierender Live-Punkt (1 s)
auto ss_red = [&]() -> Color { uint32_t ph = millis() % 1000; int t = ph < 500 ? ph : 1000 - ph; int k = 140 + t * 115 / 500; return Color(k, k * 40 / 255, k * 40 / 255); };
// Laufschrift hin und her (1,5 s Pause an jedem Ende), Tempo = „Geschwindigkeit“ der Seite
auto ss_mq = [&](int over, uint32_t el) -> int {
if (over <= 0 || OVF != 0) return 0;
uint32_t mv = (uint32_t) over * SMS, u = el % (2 * mv + 3000);
if (u < 1500) return 0;
u -= 1500;
if (u < mv) return -(int) (u / SMS);
u -= mv;
if (u < 1500) return -over;
u -= 1500;
return -over + (int) (u / SMS);
};
auto ss_ease = [](float u) -> float { if (u < 0) u = 0; if (u > 1) u = 1; return u * u * (3 - 2 * u); };
static const uint8_t SS_DOT[3] = {0x40, 0xE0, 0x40};
static const uint8_t SS_EYE[3] = {0x70, 0xA8, 0x70};
static const uint8_t SS_CLK[5] = {0x70, 0xA8, 0xB0, 0x88, 0x70};
"""

# Startzeit „2026-11-08 13:45:12+00:00“ / „…T13:45:12.123Z“ -> Unix-Sekunden (0 = unbekannt)
PARSE = r"""
auto ss_pts = [](const std::string& s) -> uint32_t {
int v[6] = {0, 0, 0, 0, 0, 0}, n = 0;
size_t i = 0, L = s.size();
while (n < 6 && i < L) {
while (i < L && !(s[i] >= '0' && s[i] <= '9')) i++;
if (i >= L) break;
int x = 0;
while (i < L && s[i] >= '0' && s[i] <= '9') { if (x < 100000) x = x * 10 + (s[i] - '0'); i++; }
v[n++] = x;
}
if (n < 6 || v[0] < 2000 || v[1] < 1 || v[1] > 12 || v[2] < 1 || v[2] > 31) return 0;
if (i < L && s[i] == '.') { i++; while (i < L && s[i] >= '0' && s[i] <= '9') i++; }
long off = 0;
if (i < L && (s[i] == '+' || s[i] == '-')) {
int sg = s[i] == '-' ? -1 : 1, hh = 0, mm = 0, c = 0;
i++;
while (i < L && c < 2 && s[i] >= '0' && s[i] <= '9') { hh = hh * 10 + (s[i++] - '0'); c++; }
if (i < L && s[i] == ':') i++;
c = 0;
while (i < L && c < 2 && s[i] >= '0' && s[i] <= '9') { mm = mm * 10 + (s[i++] - '0'); c++; }
off = sg * (hh * 3600L + mm * 60L);
}
int y = v[0], m = v[1], d = v[2];
y -= m <= 2;
long era = y / 400, yoe = y - era * 400;
long doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
long doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
long t = (era * 146097L + doe - 719468L) * 86400L + v[3] * 3600L + v[4] * 60L + v[5] - off;
return t > 0 ? (uint32_t) t : 0;
};
"""


def page(p, cx, pid, h):
    o = p.get("options") or {}
    ch = channels(o, h)
    if not ch:
        raise h.GenError("Stream-Status: Bitte mindestens einen Kanal auswählen.")
    style = o.get("style") if o.get("style") in STYLES else "list"
    T = TEXT.get(cx.lang, TEXT["de"])
    flash = o.get("flash", True) is not False
    intr = bool(o.get("interrupt"))
    grey = o.get("offline") == "grey"
    by_views = o.get("order") == "viewers"
    show_empty = o.get("empty") == "show"
    fade = o.get("fade", True) is not False
    ht = _int(o.get("hold_top"), 3, 0, 60) * 1000
    hb = _int(o.get("hold_bottom"), 3, 0, 60) * 1000
    sd = _int(o.get("speed_down"), 8, 1, 200)
    su = _int(o.get("speed_up"), 32, 1, 400)
    fl = cx.glob(f"{pid}_fl", "uint32_t", "0")
    fk = cx.glob(f"{pid}_fk", "int", "0")

    cx.render_code("streamstatus_helpers", HELPERS)

    # ---- 1-s-Takt: Stream-Start erkennen (Einblendung, sofort zeigen) und Startzeit merken
    lead = _lead_index(pid)
    step = ["{ // Stream-Status " + pid, PARSE,
            "static int ls[%d] = {%s};" % (len(ch), ", ".join("-1" for _ in ch)), "uint32_t nw = millis();"]
    names, gather = [], []
    for k, c in enumerate(ch):
        st = cx.sensor(f"{pid}_c{k}s", c["ent"])
        on_start = []
        if c["watch"]:
            if flash:
                on_start.append(f"{fl} = nw ? nw : 1; {fk} = {k};")
            if intr and lead is not None:
                on_start.append(f"if (id({pid}_en).state) {{ id(page_lead) = {lead}; id(page_elapsed) = 0; }}")
        if c["show"]:
            vw = cx.sensor(f"{pid}_c{k}v", c["ent"], "viewers")
            sa = cx.sensor(f"{pid}_c{k}a", c["ent"], "started_at")
            e = cx.glob(f"{pid}_e{k}", "uint32_t", "0")
            m = cx.glob(f"{pid}_m{k}", "uint32_t", "0")
            start = f"{m} = nw;"
            keep = f"{e} = ss_pts({sa});"
        else:
            vw = sa = None
            start = keep = ""
        step.append(f"""{{ const std::string& st = {st}; int cur = st == "streaming" ? 1 : st == "offline" ? 0 : -1;
if (cur == 1) {{ if (ls[{k}] != 1) {{ {start} if (ls[{k}] == 0) {{ {" ".join(on_start)} }} }} {keep} }}
if (cur >= 0) ls[{k}] = cur; }}""")
        names.append(h.cstr(c["name"]))
        if c["show"]:
            gather.append(f"""{{ bool lv = {st} == "streaming";
if (lv || GREY_) {{ SE& e = L[n++]; e.nm = NM[{k}]; e.col = {h.color(c["color"])}; e.live = lv; e.vw = -1;
if (lv) {{ e.vw = ss_num({vw}); e.vs = ss_views(e.vw, TH_, DC_);
uint32_t E = {e}; int32_t sec;
if (E && tv && (uint32_t) tn.timestamp >= E) sec = (int32_t) ((uint32_t) tn.timestamp - E); else sec = (int32_t) ((millis() - {m}) / 1000);
e.ts = ss_dur(sec); }} }} }}""")
    step.append("}")
    cx.step(pid, "\n".join(step) + "\n")

    nm_arr = ", ".join(names)
    if style == "list":
        draw = r"""
int B = std::max(16, DH / 3);
for (int i = 0; i < n; i++) {
const SE& e = L[i];
int y = i * B + (B - 15) / 2;
Color tc = e.live ? Color(255, 255, 255) : SGR;
ss_bits(1, y + 2, SS_DOT, 3, e.live ? red : SGR);
int w = tw(e.nm, 3), sh = ss_mq(w - (DW - 7), el);
SSX0 = 6; ss_tx(6 + sh, y, 3, tc, e.nm); SSX0 = 0;
if (e.live) {
ss_bits(6, y + 10, SS_EYE, 3, SLG); ss_tx(12, y + 8, 3, e.col, e.vs.c_str());
ss_bits(DW - 26, y + 9, SS_CLK, 5, SLG); ss_tx(DW - 20, y + 8, 3, SYE, e.ts.c_str());
} else ss_tx(6, y + 8, 3, SGR, OFF_);
if (i < n - 1) ss_rect(0, i * B + B - 1, DW, 1, Color(30, 30, 40));
}
"""
    else:
        draw = r"""
int B = std::max(28, DH / 2);
for (int i = 0; i < n; i++) {
const SE& e = L[i];
int y = i * B + (B - 32) / 2;
Color tc = e.live ? Color(255, 255, 255) : SGR;
ss_rect(0, i * B, 3, B - 1, e.live ? e.col : Color(60, 60, 70));
int w = tw(e.nm, 4), sh = ss_mq(w - 1 - (DW - 13), el);
SSX0 = 6; SSX1 = DW - 7; ss_tx(6 + sh, y + 2, 4, tc, e.nm); SSX0 = 0; SSX1 = DW;
ss_bits(DW - 5, y + 4, SS_DOT, 3, e.live ? red : SGR);
if (e.live) {
ss_bits(6, y + 14, SS_EYE, 3, SLG); ss_tx(13, y + 12, 3, e.col, e.vs.c_str());
ss_bits(6, y + 22, SS_CLK, 5, SLG); ss_tx(13, y + 21, 3, SYE, (e.ts + " H").c_str());
} else ss_tx(6, y + 13, 3, SGR, OFF_);
if (i < n - 1) ss_rect(0, i * B + B - 1, DW, 1, Color(40, 40, 50));
}
"""
    sort = ""
    if by_views:
        sort = "std::stable_sort(L, L + n, [](const SE& a, const SE& b) { if (a.live != b.live) return a.live; return a.vw > b.vw; });"
    else:
        sort = "std::stable_sort(L, L + n, [](const SE& a, const SE& b) { return a.live && !b.live; });"
    flash_cpp = ""
    if flash:
        flash_cpp = f"""if ({fl} != 0 && nowms - {fl} < {FLASH_MS}u) {{
uint32_t fe = nowms - {fl};
int fy = DH / 2 - 12;
FR(0, fy, DW, 24, Color(190, 20, 20));
if ((fe / 250) % 2 == 0) tx(DW / 2, fy + 3, 4, Color(255, 255, 255), 1, {h.cstr(T["live"])});
int fki = {fk};
if (fki >= 0 && fki < {len(ch)}) tx(DW / 2, fy + 14, 3, Color(255, 255, 255), 1, NM[fki]);
}}
"""
    empty_cpp = f'tx(DW / 2, DH / 2 - 3, 3, SGR, 1, {h.cstr(T["empty"])});' if show_empty else ""
    code = f"""// Stream-Status ({style})
struct SE {{ const char* nm; Color col; bool live; long vw; std::string vs, ts; }};
static const char* const NM[{len(ch)}] = {{{nm_arr}}};
const bool GREY_ = {"true" if grey else "false"};
const char TH_ = '{T["thou"]}', DC_ = '{T["dec"]}';
const char* OFF_ = {h.cstr(T["off"])};
const Color SGR = Color(90, 90, 100), SLG = Color(170, 170, 185), SYE = Color(255, 200, 40);
SE L[{len(ch)}];
int n = 0;
auto tn = id(ha_time).now();
bool tv = tn.is_valid();
{"".join(gather)}
{sort}
uint32_t nowms = millis();
static uint32_t lastd = 0, cyc0 = 0;
if (nowms - lastd > 400) cyc0 = nowms;
lastd = nowms;
uint32_t el = nowms - cyc0;
Color red = ss_red();
if (n == 0) {{
{empty_cpp}
}} else {{
int Bq = {"std::max(16, DH / 3)" if style == "list" else "std::max(28, DH / 2)"};
int maxoff = n * Bq > DH ? n * Bq - DH : 0;
float off = 0;
if (maxoff > 0) {{
uint32_t td = (uint32_t) maxoff * 1000u / {sd}u, tu = (uint32_t) maxoff * 1000u / {su}u;
if (td < 1) td = 1;
if (tu < 1) tu = 1;
uint32_t u = el % ({ht}u + td + {hb}u + tu);
if (u < {ht}u) off = 0;
else if ((u -= {ht}u) < td) off = maxoff * ss_ease(u / (float) td);
else if ((u -= td) < {hb}u) off = maxoff;
else {{ u -= {hb}u; off = maxoff * (1.0f - ss_ease(u / (float) tu)); }}
}}
int y0 = (int) off, frac = (int) ((off - y0) * 256.0f);
if (frac > 255) frac = 255;
if (frac < 0) frac = 0;
ss_begin(y0);
{draw}
ss_blit(frac, {"true" if fade else "false"} && off > 0.01f, {"true" if fade else "false"} && off < maxoff - 0.01f);
}}
{flash_cpp}"""
    return code


def visible(p, pid, h):
    o = p.get("options") or {}
    if o.get("empty") == "show":
        return None
    ch = channels(o, h)
    parts = [f'id({pid}_c{k}s).state == "streaming"' for k, c in enumerate(ch) if c["show"]]
    if o.get("flash", True) is not False and any(c["watch"] for c in ch):
        parts.append(f"(id({pid}_fl) != 0 && millis() - id({pid}_fl) < {FLASH_MS}u)")
    return " || ".join(parts) or "false"
