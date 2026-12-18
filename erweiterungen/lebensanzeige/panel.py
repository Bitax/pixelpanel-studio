"""Baustein „Lebensanzeige“ – Firmware-Teil.

Zeigt, wie alt Personen genau sind (Jahre, Monate, Wochen, Tage und mit Geburts-Uhrzeit auch Stunden/Minuten),
als Familienfoto, Scheinwerfer, Porträt-Karte oder Kompakt-Liste. Am Geburtstag: Krone, Partyhüte, Kuchen, Konfetti.
Alles rechnet der ESP selbst aus der Uhrzeit – Home Assistant wird dafür nicht gebraucht.
Die Zeichnung hier (RENDER_CPP) spiegelt 1:1 draw() in studio.js – Änderungen immer an beiden Stellen.
"""
import re

MAXP = 8
FIGS = ["baby", "kind", "jugend", "erwachsen", "senior"]
FIG_H = [12, 20, 26, 30, 27]
HAIRS = ["kurz", "lang", "zoepfe", "dutt", "glatze", "stacheln", "pferd"]
LOWS = ["hose", "rock", "kleid"]
STYLES = ["foto", "spot", "karte", "liste"]
DEF = {"skin": "#f0b482", "hair": "#5a3720", "top": "#2878dc", "low": "#323c78", "acc": "#ffffff"}
TXT = {
    "de": ["J", "M", "W", "T", "JAHR", "JAHRE", "MONAT", "MONATE", "MON.", "WOCHE", "WOCHEN", "TAG", "TAGE", "HEUTE", "ALLES GUTE!", "ALLES", "GUTE!", "NOCH"],
    "en": ["Y", "M", "W", "D", "YEAR", "YEARS", "MONTH", "MONTHS", "MO.", "WEEK", "WEEKS", "DAY", "DAYS", "TODAY", "HAPPY BIRTHDAY!", "HAPPY", "BIRTHDAY!", "IN"],
}


def _leap(y):
    return (y % 4 == 0 and y % 100 != 0) or y % 400 == 0


def _dim(y, m):
    return (29 if _leap(y) else 28) if m == 2 else 30 if m in (4, 6, 9, 11) else 31


def _hex(v, d):
    v = v if isinstance(v, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", v) else d
    return "0x" + v[1:].upper()


def _int(v, d, lo, hi):
    try:
        return max(lo, min(hi, int(v)))
    except (TypeError, ValueError):
        return d


def norm(p, h):
    """Eine Person so aufbereiten wie norm() in studio.js."""
    p = p if isinstance(p, dict) else {}
    name = h.ascii_text(str(p.get("name") or "")).strip()[:12]
    y = m = d = 0
    md = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", str(p.get("date") or ""))
    if md:
        yy, mm, dd = int(md[1]), int(md[2]), int(md[3])
        if 1900 <= yy <= 2100 and 1 <= mm <= 12 and 1 <= dd <= _dim(yy, mm):
            y, m, d = yy, mm, dd
    tmin = -1
    mt = re.fullmatch(r"(\d{2}):(\d{2})", str(p.get("time") or ""))
    if mt and int(mt[1]) < 24 and int(mt[2]) < 60:
        tmin = int(mt[1]) * 60 + int(mt[2])
    fig = FIGS.index(p.get("fig")) if p.get("fig") in FIGS else 3
    hair = HAIRS.index(p.get("hair")) if p.get("hair") in HAIRS else 0
    low = LOWS.index(p.get("low")) if p.get("low") in LOWS else 0
    fl = (1 if p.get("glasses") else 0) | (2 if p.get("cane") else 0) | (4 if p.get("beard") else 0)
    hh = max(8, min(34, FIG_H[fig] + _int(p.get("size"), 0, -4, 4)))
    row = 0 if p.get("row") == "back" else 1 if p.get("row") == "front" else (1 if fig <= 1 else 0)
    return (h.cstr(name), y, m, d, tmin, fig, hair, low, fl, hh, row,
            _hex(p.get("c_skin"), DEF["skin"]), _hex(p.get("c_hair"), DEF["hair"]), _hex(p.get("c_top"), DEF["top"]),
            _hex(p.get("c_low"), DEF["low"]), _hex(p.get("accent"), DEF["acc"]))


def people(o, h):
    pp = o.get("people") if isinstance(o.get("people"), list) else []
    return [norm(p, h) for p in pp[:MAXP]]


def page(p, cx, pid, h):
    o = p.get("options") or {}
    cx.render_code("lebensanzeige", RENDER_CPP)
    pp = people(o, h)
    lang = "en" if cx.lang == "en" else "de"
    # Geburtstags-Merker (Bit je Person) – für „Nur am Geburtstag“ und „Immer wieder zeigen“
    bd = cx.glob(f"{pid}_bd", "int", "0")
    checks = "".join(
        f"if (t.month == {q[2]} && t.year > {q[1]} && (t.day_of_month == {q[3]}"
        + (" || (!lp && t.day_of_month == 28)" if q[2] == 2 and q[3] == 29 else "")
        + f")) b |= {1 << i};\n"
        for i, q in enumerate(pp) if q[1] > 0)
    cx.step(f"{pid}_bdstep", "{ auto t = id(ha_time).now(); int b = 0;\nif (t.is_valid()) {\n"
            "bool lp = (t.year % 4 == 0 && t.year % 100 != 0) || t.year % 400 == 0; (void) lp;\n"
            + checks + "}\n" + f"{bd} = b; }}\n")
    rows = ",\n".join("{" + ", ".join(str(v) for v in q) + "}" for q in pp)
    style = STYLES.index(o.get("style")) if o.get("style") in STYLES else 0
    flags = (1 if o.get("show_time", True) else 0) | (2 if o.get("heart", True) else 0) | (4 if o.get("party", True) else 0)
    wech = _int(o.get("wechsel"), 6, 2, 60)
    words = ", ".join(h.cstr(w) for w in TXT[lang])
    arr = f"static const LA_P PP[] = {{\n{rows}\n}};" if pp else "static const LA_P* PP = nullptr;"
    return f"""
    auto t = id(ha_time).now();
    if (!t.is_valid()) {{ std::vector<Ln> L; L.push_back(mk("SYNC...", {h.GREY}, 1, 0)); lay(L, 4, 0, 1, 1); return; }}
    {arr}
    static const char* const LT[] = {{{words}}};
    LA_G g; g.L = LT; g.show = {flags & 1}; g.heart = {(flags >> 1) & 1}; g.party = {(flags >> 2) & 1}; g.wech = {wech};
    g.main = {_hex(o.get("color"), "#ffffff")}; g.sub = {_hex(o.get("color2"), "#aaaab4")}; g.ts = (uint32_t) t.timestamp;
    LA_render(g, PP, {len(pp)}, {style}, {1 if lang == "en" else 0}, t.year, t.month, t.day_of_month, t.hour * 60 + t.minute);
"""


def visible(p, pid, h):
    o = p.get("options") or {}
    m = re.match(r"p(\d+)_", pid)
    if not m:
        return None
    n = int(m[1])
    parts = []
    if o.get("only_bday"):
        parts.append(f"id({pid}_bd) != 0")
    if o.get("bday_mode") == "jump":
        every = _int(o.get("bday_every"), 10, 1, 240) * 60000
        parts.append(f"([&]() -> bool {{ static uint32_t lj = 0; static bool was = false; bool b = id({pid}_bd) != 0; "
                     f"if (b && (!was || now - lj >= {every}u)) {{ id(page_lead) = {n}; id(page_elapsed) = 0; lj = now; }} "
                     f"was = b; return true; }})()")
    return " && ".join(parts) or None


# ---------------------------------------------------------------- C++ (einmal je Firmware, vor allen Seiten)
RENDER_CPP = r"""
// ---- Lebensanzeige (Baustein): Datum, Figuren, Stile – spiegelt studio.js
struct LA_P { const char* nm; int y, m, d, tmin, fig, hair, low, fl, h, row; uint32_t sk, hc, tc, lc, ac; };
struct LA_A { int ok, J, M, W, T, h, mi, fut, bd, bdage; };
struct LA_G { const char* const* L; int show, heart, party, wech; uint32_t main, sub, ts; };
const uint32_t LA_GOLD = 0xFFC828, LA_EYE = 0x1E1414, LA_MOUTH = 0xBE4646, LA_GLASS = 0x9696A0, LA_CANE = 0x8C643C;
const uint32_t LA_WOOD = 0x46321E, LA_INNER = 0x0C0E1E, LA_LINE = 0x19191E, LA_DOT = 0xFFDC50, LA_DOFF = 0x3C3C3C;
static const uint32_t LA_CONF[5] = {0xFF5050, 0x50C8FF, 0xFFDC3C, 0x78FF78, 0xFF78DC};
auto LA_c = [](uint32_t v, int f) -> Color {
int r = (v >> 16) & 255, gg = (v >> 8) & 255, b = v & 255;
if (f < 255) { r = r * f / 255; gg = gg * f / 255; b = b * f / 255; }
return Color(r, gg, b);
};
auto LA_cl = [](int v, int a, int b) -> int { return v < a ? a : v > b ? b : v; };
auto LA_leap = [](int y) -> bool { return (y % 4 == 0 && y % 100 != 0) || y % 400 == 0; };
auto LA_dim = [&](int y, int m) -> int { return m == 2 ? (LA_leap(y) ? 29 : 28) : (m == 4 || m == 6 || m == 9 || m == 11) ? 30 : 31; };
auto LA_dfc = [](int y, int m, int d) -> long {
y -= m <= 2 ? 1 : 0;
long era = y / 400, yoe = y - era * 400;
long doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
long doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
return era * 146097 + doe - 719468;
};
auto LA_cfd = [](long z, int& y, int& m, int& d) {
z += 719468;
long era = z / 146097, doe = z - era * 146097;
long yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
long doy = doe - (365 * yoe + yoe / 4 - yoe / 100), mp = (5 * doy + 2) / 153;
d = (int) (doy - (153 * mp + 2) / 5 + 1); m = (int) (mp < 10 ? mp + 3 : mp - 9); y = (int) (yoe + era * 400 + (m <= 2 ? 1 : 0));
};
auto LA_age = [&](const LA_P& P, int cy, int cm, int cd, int nowmin) -> LA_A {
LA_A a = {P.y > 0 ? 1 : 0, 0, 0, 0, 0, -1, 0, 0, 0, 0};
if (!a.ok) return a;
int y = cy, m = cm, d = cd;
if (P.tmin >= 0) {
int dm = nowmin - P.tmin;
if (dm < 0) { dm += 1440; LA_cfd(LA_dfc(cy, cm, cd) - 1, y, m, d); }
a.h = dm / 60; a.mi = dm % 60;
}
long dn = LA_dfc(y, m, d), db = LA_dfc(P.y, P.m, P.d);
if (dn < db) { a.fut = (int) (db - dn); a.h = -1; return a; }
int mo = (y - P.y) * 12 + (m - P.m);
if (d < std::min(P.d, LA_dim(y, m))) mo--;
int ay = P.y + (P.m - 1 + mo) / 12, am = (P.m - 1 + mo) % 12 + 1;
int D = (int) (dn - LA_dfc(ay, am, std::min(P.d, LA_dim(ay, am))));
a.J = mo / 12; a.M = mo % 12; a.W = D / 7; a.T = D % 7;
a.bd = (cm == P.m && cy > P.y && (cd == P.d || (P.m == 2 && P.d == 29 && !LA_leap(cy) && cd == 28))) ? 1 : 0;
a.bdage = cy - P.y;
return a;
};
auto LA_s = [](int v) -> std::string { return std::to_string(v); };
auto LA_p2 = [](int v) -> std::string { return (v < 10 ? "0" : "") + std::to_string(v); };
auto LA_pl = [](const LA_G& g, int n, int k) -> std::string { return std::string(n == 1 ? g.L[k] : g.L[k + 1]); };
auto LA_short = [&](const LA_G& g, const LA_A& a) -> std::string {
if (!a.ok) return "--";
if (a.fut) return g.L[17];
return LA_s(a.J) + g.L[0] + " " + LA_s(a.M) + g.L[1];
};
auto LA_mid = [&](const LA_G& g, const LA_A& a) -> std::string {
if (!a.ok) return "";
if (a.fut) return LA_s(a.fut) + " " + LA_pl(g, a.fut, 11);
return LA_s(a.W) + g.L[2] + " " + LA_s(a.T) + g.L[3];
};
auto LA_full = [&](const LA_G& g, const LA_A& a) -> std::string {
if (!a.ok) return "--";
if (a.fut) return std::string(g.L[17]) + " " + LA_s(a.fut) + " " + LA_pl(g, a.fut, 11);
return LA_s(a.J) + g.L[0] + " " + LA_s(a.M) + g.L[1] + " " + LA_s(a.W) + g.L[2] + " " + LA_s(a.T) + g.L[3];
};
auto LA_time = [&](const LA_G& g, const LA_A& a) -> std::string {
if (g.show && a.ok && !a.fut && a.h >= 0) return LA_p2(a.h) + ":" + LA_p2(a.mi);
return "";
};
auto LA_bday = [&](const LA_G& g, const LA_A& a) -> std::string { return std::string(g.L[13]) + " " + LA_s(a.bdage) + " " + LA_pl(g, a.bdage, 4) + "!"; };
auto LA_tx = [&](int x, int y, int q, uint32_t c, int al, const std::string& s) { tx(x, y, q, LA_c(c, 255), al, s.c_str()); };
auto LA_txc = [&](int x, int y, int q, Color c, int al, const std::string& s) { tx(x, y, q, c, al, s.c_str()); };
auto LA_tw = [&](const std::string& s, int q) -> int { return tw(s.c_str(), q); };
// Figur: cx/bot in eigenen Koordinaten, gezeichnet mit Faktor k ab (mx, my); liefert die Kopf-Oberkante
auto LA_fig = [&](const LA_P& P, int cx, int bot, int h, int f, int hat, int mx, int my, int k) -> int {
auto F = [&](int x, int y, int w, int hh, uint32_t c) { FR(mx + x * k, my + y * k, w * k, hh * k, LA_c(c, f)); };
int hw = P.fig >= 2 ? 7 : P.fig == 1 ? 6 : 5;
int bw = P.fig >= 2 ? 9 : P.fig == 1 ? 7 : 5;
int legs = P.fig == 0 ? 2 : std::max(3, h / 4);
int body = std::max(2, h - hw - legs);
int top = bot - (hw + body + legs) + 1;
int bx = cx - (bw >> 1), by = top + hw, x0 = cx - (hw >> 1);
uint32_t legc = P.low == 0 ? P.lc : P.sk, skirt = P.low == 2 ? P.tc : P.lc;
F(bx + 1, bot - legs + 1, 2, legs, legc);
F(bx + bw - 3, bot - legs + 1, 2, legs, legc);
F(bx, by, bw, body, P.tc);
if (P.low > 0) F(bx - 1, bot - legs - 1, bw + 2, 2, skirt);
F(bx - 1, by + 1, 1, body - 1, P.tc);
F(bx + bw, by + 1, 1, body - 1, P.tc);
F(bx - 1, by + body, 1, 1, P.sk);
F(bx + bw, by + body, 1, 1, P.sk);
if (P.fl & 2) F(bx + bw + 1, by + 2, 1, bot - by - 1, LA_CANE);
F(x0, top, hw, hw, P.sk);
uint32_t hc = P.hc;
switch (P.hair) {
case 0: F(x0, top, hw, 2, hc); F(x0, top + 2, 1, 1, hc); F(x0 + hw - 1, top + 2, 1, 1, hc); break;
case 1: F(x0 - 1, top, hw + 2, 2, hc); F(x0 - 1, top + 2, 1, hw, hc); F(x0 + hw, top + 2, 1, hw, hc); break;
case 2: F(x0, top, hw, 2, hc); F(x0 - 2, top + 1, 2, 3, hc); F(x0 + hw, top + 1, 2, 3, hc); break;
case 3: F(x0, top, hw, 2, hc); F(cx - 1, top - 2, 3, 2, hc); break;
case 4: F(x0, top + 1, 1, 3, hc); F(x0 + hw - 1, top + 1, 1, 3, hc); break;
case 5: F(x0, top, hw, 2, hc); for (int i = 0; i < hw; i += 2) F(x0 + i, top - 1, 1, 1, hc); break;
default: F(x0, top, hw, 2, hc); F(x0 + hw, top + 1, 1, 1, hc); F(x0 + hw + 1, top + 2, 1, 4, hc); break;
}
int ey = top + (P.fig == 0 ? 2 : 3), ex1 = x0 + 1, ex2 = x0 + hw - 2;
if (P.fl & 1) { F(ex1, ey, 2, 1, LA_GLASS); F(ex2 - 1, ey, 2, 1, LA_GLASS); }
else { F(ex1, ey, 1, 1, LA_EYE); F(ex2, ey, 1, 1, LA_EYE); }
if (P.fl & 4) { F(x0, top + hw - 2, hw, 2, hc); F(x0, top + hw - 3, 1, 1, hc); F(x0 + hw - 1, top + hw - 3, 1, 1, hc); }
F(cx - 1, top + hw - 2, (hw & 1) ? 3 : 2, 1, LA_MOUTH);
if (hat == 1) {
F(x0, top - 2, hw, 2, LA_GOLD);
for (int i = 0; i < hw; i += 3) F(x0 + i, top - 3, 1, 1, LA_GOLD);
F(x0 + hw - 1, top - 3, 1, 1, LA_GOLD);
F(cx, top - 2, 1, 1, 0xE6283C);
} else if (hat == 2) {
int hb = P.hair == 3 ? top - 3 : top - 1;
F(cx - 2, hb, 5, 1, 0x50C8FF);
F(cx - 1, hb - 1, 3, 1, 0xFF5AA0);
F(cx - 1, hb - 2, 3, 1, 0x50C8FF);
F(cx, hb - 3, 1, 1, 0xFF5AA0);
F(cx, hb - 4, 1, 1, 0xFFFF78);
}
return top;
};
auto LA_head = [&](const LA_P& P, int x, int y, bool crown) {
auto F = [&](int a, int b, int w, int hh, uint32_t c) { FR(a, b, w, hh, LA_c(c, 255)); };
uint32_t hc = P.hc;
F(x, y + 1, 6, 6, P.sk);
switch (P.hair) {
case 1: F(x - 1, y + 1, 8, 2, hc); F(x - 1, y + 3, 1, 4, hc); F(x + 6, y + 3, 1, 4, hc); break;
case 4: F(x, y + 2, 1, 2, hc); F(x + 5, y + 2, 1, 2, hc); break;
default:
F(x, y + 1, 6, 2, hc);
if (P.hair == 2) { F(x - 1, y + 2, 1, 2, hc); F(x + 6, y + 2, 1, 2, hc); }
if (P.hair == 3) F(x + 2, y, 2, 1, hc);
if (P.hair == 5) { F(x, y, 1, 1, hc); F(x + 2, y, 1, 1, hc); F(x + 4, y, 1, 1, hc); }
if (P.hair == 6) F(x + 6, y + 2, 1, 3, hc);
}
if (P.fl & 1) F(x + 1, y + 4, 4, 1, LA_GLASS); else { F(x + 1, y + 4, 1, 1, LA_EYE); F(x + 4, y + 4, 1, 1, LA_EYE); }
if (P.fl & 4) F(x, y + 5, 6, 2, hc);
F(x + 2, y + 6, 2, 1, LA_MOUTH);
if (crown) { F(x, y, 1, 1, LA_GOLD); F(x + 2, y, 2, 1, LA_GOLD); F(x + 5, y, 1, 1, LA_GOLD); }
};
auto LA_heart = [&](int cx, int y) {
Color c = Color(255, 70, 100);
FR(cx - 2, y, 2, 1, c); FR(cx + 1, y, 2, 1, c); FR(cx - 2, y + 1, 5, 1, c); FR(cx - 1, y + 2, 3, 1, c); FR(cx, y + 3, 1, 1, c);
};
auto LA_cake = [&](int cx, int bot) {
Color ic = Color(255, 245, 245);
FR(cx - 7, bot, 15, 1, Color(150, 150, 160));
FR(cx - 6, bot - 5, 13, 5, Color(200, 120, 70));
FR(cx - 6, bot - 3, 13, 1, Color(240, 90, 140));
FR(cx - 6, bot - 6, 13, 1, ic);
FR(cx - 5, bot - 5, 1, 1, ic); FR(cx - 2, bot - 5, 1, 1, ic); FR(cx + 2, bot - 5, 1, 1, ic); FR(cx + 5, bot - 5, 1, 1, ic);
for (int k = -4; k <= 4; k += 4) {
FR(cx + k, bot - 9, 1, 3, Color(120, 200, 255));
FR(cx + k, bot - 10, 1, 1, LA_c(LA_GOLD, 255)); FR(cx + k, bot - 11, 1, 1, Color(255, 110, 30));
}
};
// Gruppenfoto im Rechteck (x0, y0, W, H); sel >= 0: nur diese Person hell; füllt X und TOP
auto LA_photo = [&](const LA_G& g, const LA_P* PP, const LA_A* AA, int n, int x0, int y0, int W, int H, int sel, int party, int* X, int* TOP) {
int cx = x0 + (W >> 1);
int back[8], front[8], nb = 0, nf = 0;
for (int i = 0; i < n; i++) { if (PP[i].row) front[nf++] = i; else back[nb++] = i; }
int cake1 = party && n > 0 ? 1 : 0;
int gb = LA_cl((W - 6) / std::max(nb, 1), 11, 19);
int gf = LA_cl((W - 6) / std::max(nf + cake1, 1), 10, 17);
int fb = y0 + H - 1, off = (nf + cake1 > 0 && nb > 0) ? (H >= 56 ? 13 : 9) : 0, bb = fb - off;
int mb = 1, mf = 1;
for (int k = 0; k < nb; k++) mb = std::max(mb, PP[back[k]].h);
for (int k = 0; k < nf; k++) mf = std::max(mf, PP[front[k]].h);
int hs = 1000;
if (nb) hs = std::min(hs, (bb - y0 - 5 + 1) * 1000 / mb);
if (nf) hs = std::min(hs, (fb - y0 - 5 + 1) * 1000 / mf);
hs = LA_cl(hs, 250, 1000);
bool anyBd = false;
for (int i = 0; i < n; i++) { X[i] = cx; TOP[i] = y0; if (AA[i].bd) anyBd = true; }
auto hOf = [&](int i) -> int { return std::max(8, PP[i].h * hs / 1000); };
auto hatOf = [&](int i) -> int { return !party ? 0 : AA[i].bd ? 1 : 2; };
auto fOf = [&](int i) -> int { return sel < 0 || sel == i ? 255 : 90; };
int topMin = fb;
int start = cx - ((gb * (nb - 1)) >> 1);
for (int k = 0; k < nb; k++) X[back[k]] = start + k * gb;
int slots = nf + cake1, cs = nf >> 1;
int fstart = cx - ((gf * (slots - 1)) >> 1);
for (int k = 0; k < nf; k++) X[front[k]] = fstart + ((cake1 && k >= cs) ? k + 1 : k) * gf;
for (int k = 0; k < nb; k++) { int i = back[k]; TOP[i] = LA_fig(PP[i], X[i], bb, hOf(i), fOf(i), hatOf(i), 0, 0, 1); topMin = std::min(topMin, TOP[i]); }
if (cake1) LA_cake(fstart + cs * gf, fb);
for (int k = 0; k < nf; k++) { int i = front[k]; TOP[i] = LA_fig(PP[i], X[i], fb, hOf(i), fOf(i), hatOf(i), 0, 0, 1); topMin = std::min(topMin, TOP[i]); }
if (party && anyBd) {
int yh = std::max(4, topMin - 3 - y0);
uint32_t r = g.ts >> 1;
int cnt = W * yh / 22;
for (int k = 0; k < cnt; k++) {
r = r * 1103515245u + 12345u; int px = x0 + (int) ((r >> 16) % (uint32_t) W);
r = r * 1103515245u + 12345u; int py = y0 + (int) ((r >> 16) % (uint32_t) yh);
r = r * 1103515245u + 12345u;
FR(px, py, 1, 1, LA_c(LA_CONF[(r >> 16) % 5], 255));
}
} else if (g.heart && nb > 0 && topMin - 7 >= y0) LA_heart(cx, topMin - 7);
};
// Eintrag: fmt 0 = zweizeilig (Name + Zeit / J M W T), 1 = vierzeilig (Name / J M / W T / Zeit)
auto LA_entry = [&](const LA_G& g, const LA_P& P, const LA_A& a, int x, int y, int w, int fmt, bool right, bool big) {
int nq = big ? 4 : 3, al = right ? 2 : 0, ax = right ? x + w : x;
std::string nm = P.nm;
if (fmt == 0) {
std::string t = LA_time(g, a);
int tw0 = t.empty() ? 0 : LA_tw(t, 3);
LA_tx(x, y, nq, P.ac, 0, fit(nm, w - tw0 - 2, nq));
if (!t.empty()) LA_txc(x + w, y + (big ? 1 : 0), 3, LA_c(P.ac, 204), 2, t);
int yy = y + (big ? 9 : 7);
if (a.bd && g.party) LA_tx(x, yy, 3, LA_GOLD, 0, fit(LA_bday(g, a), w, 3));
else LA_tx(x, yy, 3, g.main, 0, fit(LA_full(g, a), w, 3));
return;
}
LA_tx(ax, y, 3, P.ac, al, fit(nm, w, 3));
if (a.bd && g.party) {
LA_tx(ax, y + 7, 3, LA_GOLD, al, fit(g.L[13], w, 3));
LA_tx(ax, y + 14, 3, LA_GOLD, al, fit(LA_s(a.bdage) + " " + LA_pl(g, a.bdage, 4), w, 3));
LA_tx(ax, y + 21, 3, g.main, al, fit(g.L[14], w, 3));
return;
}
LA_tx(ax, y + 7, 3, g.main, al, fit(LA_short(g, a), w, 3));
LA_tx(ax, y + 14, 3, g.sub, al, fit(LA_mid(g, a), w, 3));
std::string t = LA_time(g, a);
if (!t.empty()) LA_txc(ax, y + 21, 3, LA_c(P.ac, 204), al, t);
};
// Einträge einer Spalte senkrecht verteilen, bei Platzmangel seitenweise wechseln
auto LA_column = [&](const LA_G& g, const LA_P* PP, const LA_A* AA, const int* list, int cnt, int x, int y0, int w, int H, int fmt, bool right, bool big) {
if (cnt <= 0) return;
int eh = fmt == 0 ? (big ? 16 : 13) : 27;
int cap = std::max(1, (H + 3) / (eh + 3));
int pages = (cnt + cap - 1) / cap, pg = (int) ((g.ts / (uint32_t) g.wech) % (uint32_t) pages);
int k = std::min(cap, cnt - pg * cap);
for (int j = 0; j < k; j++) {
int i = list[pg * cap + j];
int y = k > 1 ? y0 + j * (H - eh) / (k - 1) : y0;
LA_entry(g, PP[i], AA[i], x, y, w, fmt, right, big);
}
};
auto LA_dots = [&](int cnt, int cur, int W, int H) {
if (cnt > 1 && cnt * 2 + 2 < W)
for (int k = 0; k < cnt; k++) FR(W - 2 - (cnt - 1 - k) * 2, H - 1, 1, 1, LA_c(k == cur ? LA_DOT : LA_DOFF, 255));
};
// Gruppenfoto + Infoleiste für eine Person (wechselt). bar = Höhe der Leiste
auto LA_spot = [&](const LA_G& g, const LA_P* PP, const LA_A* AA, int n, int W, int H, int bar) {
bool party = false;
for (int i = 0; i < n; i++) if (g.party && AA[i].bd) party = true;
int cand[8], nc = 0;
for (int i = 0; i < n; i++) if (!party || AA[i].bd) cand[nc++] = i;
int ci = (int) ((g.ts / (uint32_t) g.wech) % (uint32_t) nc), sel = cand[ci];
const LA_P& P = PP[sel]; const LA_A& a = AA[sel];
int X[8], TOP[8];
LA_photo(g, PP, AA, n, 0, 0, W, H - bar - 1, sel, party, X, TOP);
int ar = TOP[sel] - (party ? 6 : 1) - 4;
if (ar >= 0 && n > 1) { Color c = LA_c(LA_DOT, 255); FR(X[sel] - 2, ar, 5, 1, c); FR(X[sel] - 1, ar + 1, 3, 1, c); FR(X[sel], ar + 2, 1, 1, c); }
int yb = H - bar;
FR(0, yb, W, 1, LA_c(P.ac, 150));
std::string t = LA_time(g, a), nm = P.nm;
int tw0 = t.empty() ? 0 : LA_tw(t, 3);
if (bar < 20) {
LA_tx(1, yb + 2, 3, P.ac, 0, fit(nm, W - tw0 - 3, 3));
if (!t.empty()) LA_txc(W - 1, yb + 2, 3, LA_c(P.ac, 204), 2, t);
if (a.bd && party) LA_tx(1, yb + 9, 3, LA_GOLD, 0, fit(LA_bday(g, a), W - 2, 3));
else LA_tx(1, yb + 9, 3, g.main, 0, fit(LA_full(g, a), W - 2, 3));
return;
}
LA_tx(2, yb + 3, 4, P.ac, 0, fit(nm, W - tw0 - 6, 4));
if (!t.empty()) LA_txc(W - 2, yb + 4, 3, LA_c(P.ac, 204), 2, t);
std::string l1, l2;
uint32_t c1 = g.main, c2 = g.sub;
if (!a.ok) { l1 = "--"; l2 = ""; }
else if (a.bd && party) { l1 = LA_bday(g, a); l2 = g.L[14]; c1 = LA_GOLD; c2 = g.main; }
else if (a.fut) { l1 = LA_full(g, a); l2 = ""; }
else {
int room = W - 4;
l1 = LA_s(a.J) + " " + LA_pl(g, a.J, 4) + " " + LA_s(a.M) + " " + LA_pl(g, a.M, 6);
if (LA_tw(l1, 3) > room) l1 = LA_s(a.J) + " " + LA_pl(g, a.J, 4) + " " + LA_s(a.M) + " " + g.L[8];
if (LA_tw(l1, 3) > room) l1 = LA_short(g, a);
l2 = LA_s(a.W) + " " + LA_pl(g, a.W, 9) + " " + LA_s(a.T) + " " + LA_pl(g, a.T, 11);
if (LA_tw(l2, 3) > room) l2 = LA_mid(g, a);
}
LA_tx(2, yb + 12, 3, c1, 0, fit(l1, W - 4, 3));
LA_tx(2, yb + 20, 3, c2, 0, fit(l2, W - 4, 3));
LA_dots(nc, ci, W, H);
};
auto LA_foto = [&](const LA_G& g, const LA_P* PP, const LA_A* AA, int n, int W, int H) {
int nb = 0;
bool party = false;
for (int i = 0; i < n; i++) { if (!PP[i].row) nb++; if (g.party && AA[i].bd) party = true; }
int need = std::max(nb * 15, (n - nb + (party ? 1 : 0)) * 14) + 6;
int side = (W - need) / 2 - 2;
if (side >= 30) {
int pw = W - 2 * (side + 2);
int X[8], TOP[8];
LA_photo(g, PP, AA, n, side + 2, 0, pw, H, -1, party, X, TOP);
// links die linke Hälfte des Fotos, rechts die rechte – je Spalte erst hintere, dann vordere Reihe
int ord[8], Ls[8], Rs[8], nl = (n + 1) >> 1, nr = n - nl;
auto byX = [&](int a, int b) -> bool { return X[a] != X[b] ? X[a] < X[b] : a < b; };
auto inCol = [&](int a, int b) -> bool { return PP[a].row != PP[b].row ? PP[a].row < PP[b].row : X[a] != X[b] ? X[a] < X[b] : a < b; };
auto isort = [&](int* v, int cnt, int mode) {
for (int i = 1; i < cnt; i++) { int e = v[i], j = i - 1; while (j >= 0 && (mode ? inCol(e, v[j]) : byX(e, v[j]))) { v[j + 1] = v[j]; j--; } v[j + 1] = e; }
};
for (int i = 0; i < n; i++) ord[i] = i;
isort(ord, n, 0);
for (int k = 0; k < nl; k++) Ls[k] = ord[k];
for (int k = 0; k < nr; k++) Rs[k] = ord[nl + k];
isort(Ls, nl, 1); isort(Rs, nr, 1);
int fmt = side >= 52 ? 0 : 1;
bool big = side >= 78;
LA_column(g, PP, AA, Ls, nl, 1, 1, side, H - 2, fmt, false, big);
LA_column(g, PP, AA, Rs, nr, W - side - 1, 1, side, H - 2, fmt, fmt == 1, big);
return;
}
if (H >= 96) {
int ph = H >> 1, X[8], TOP[8];
LA_photo(g, PP, AA, n, 0, 0, W, ph - 2, -1, party, X, TOP);
FR(4, ph, W - 8, 1, Color(60, 45, 35));
int cols = W >= 112 ? 2 : 1, cw = (W - 2) / cols - 3;
int fmt = cw >= 52 ? 0 : 1, per = (n + cols - 1) / cols;
for (int c = 0; c < cols; c++) {
int list[8], cnt = 0;
for (int i = c * per; i < std::min(n, c * per + per); i++) list[cnt++] = i;
LA_column(g, PP, AA, list, cnt, 2 + c * (cw + 4), ph + 3, cw, H - ph - 4, fmt, false, false);
}
return;
}
LA_spot(g, PP, AA, n, W, H, 16);
};
// Porträt-Karten: so viele, wie nebeneinander/übereinander passen (je ca. 128 × 64)
auto LA_karte = [&](const LA_G& g, const LA_P* PP, const LA_A* AA, int n, int W, int H) {
bool party = false;
for (int i = 0; i < n; i++) if (g.party && AA[i].bd) party = true;
int cols = std::max(1, W / 128), rows = std::max(1, H / 64), per = cols * rows;
int cand[8], nc = 0;
for (int i = 0; i < n; i++) if (!party || AA[i].bd) cand[nc++] = i;
int pages = (nc + per - 1) / per, pg = (int) ((g.ts / (uint32_t) g.wech) % (uint32_t) pages);
int cw = W / cols, ch = H / rows;
for (int k = 0; k < per; k++) {
int idx = pg * per + k;
if (idx >= nc) break;
int i = cand[idx];
const LA_P& P = PP[i]; const LA_A& a = AA[i];
int ox = (k % cols) * cw, oy = (k / cols) * ch;
int fw = cw >= 120 ? 40 : 24, fh = ch - 4;
FR(ox + 2, oy + 2, fw, fh, LA_c(LA_WOOD, 255));
FR(ox + 4, oy + 4, fw - 4, fh - 4, LA_c(LA_INNER, 255));
int hat = !party ? 0 : a.bd ? 1 : 2;
int k2 = fw >= 40 && fh >= 40 ? 2 : 1;
int room = (fh - 4 - 6) / k2;
int h = std::max(8, std::min(P.h, room));
if (k2 == 2) LA_fig(P, 0, 0, h, 255, hat, ox + 2 + (fw >> 1), oy + fh - 1, 2);
else LA_fig(P, ox + 2 + (fw >> 1), oy + fh - 1, h, 255, hat, 0, 0, 1);
int tx0 = ox + fw + 6, room2 = cw - fw - 8;
std::string nm = P.nm;
int nq = LA_tw(nm, 4) <= room2 ? 4 : 3;
LA_tx(tx0, oy + 2, nq, P.ac, 0, fit(nm, room2, nq));
int st = std::max(6, std::min(8, (ch - 18) / 5));
int y = oy + 12;
if (!a.ok) { LA_tx(tx0, y, 3, g.main, 0, "--"); continue; }
if (a.bd && party) {
LA_tx(tx0, y, 3, LA_GOLD, 0, fit(g.L[13], room2, 3));
LA_tx(tx0, y + st, 3, LA_GOLD, 0, fit(LA_s(a.bdage) + " " + LA_pl(g, a.bdage, 4), room2, 3));
LA_tx(tx0, y + 2 * st, 3, g.main, 0, fit(g.L[15], room2, 3));
LA_tx(tx0, y + 3 * st, 3, g.main, 0, fit(g.L[16], room2, 3));
continue;
}
if (a.fut) {
LA_tx(tx0, y, 3, g.main, 0, fit(g.L[17], room2, 3));
LA_tx(tx0, y + st, 3, g.main, 0, fit(LA_s(a.fut) + " " + LA_pl(g, a.fut, 11), room2, 3));
continue;
}
int V[4] = {a.J, a.M, a.W, a.T}, K[4] = {4, 6, 9, 11}, nw = 0;
for (int r = 0; r < 4; r++) nw = std::max(nw, LA_tw(LA_s(V[r]), 3));
for (int r = 0; r < 4; r++) {
LA_tx(tx0 + nw, y, 3, g.main, 2, LA_s(V[r]));
LA_tx(tx0 + nw + 2, y, 3, g.sub, 0, fit(LA_pl(g, V[r], K[r]), room2 - nw - 2, 3));
y += st;
}
std::string t = LA_time(g, a);
if (!t.empty()) {
int tq = LA_tw(t, 4) <= room2 && y + 9 <= oy + ch ? 4 : 3;
LA_tx(tx0, y + 2, tq, P.ac, 0, t);
}
}
LA_dots(pages, pg, W, H);
};
// Kompakt-Liste mit kleinen Köpfen
auto LA_liste = [&](const LA_G& g, const LA_P* PP, const LA_A* AA, int n, int W, int H) {
bool party = false;
for (int i = 0; i < n; i++) if (g.party && AA[i].bd) party = true;
int cols = std::max(1, W / 128), cw = W / cols;
bool two = cw < 112;
int rh = two ? 15 : 10;
int rowsPer = std::max(1, (H + 2) / rh), cap = cols * rowsPer;
int pages = (n + cap - 1) / cap, pg = (int) ((g.ts / (uint32_t) g.wech) % (uint32_t) pages);
int first = pg * cap, k = std::min(cap, n - first);
int used = std::min(rowsPer, (k + cols - 1) / cols);
int y0 = std::max(0, (H - used * rh + (two ? 0 : 2)) / 2);
int nmw = 0;
for (int j = 0; j < k; j++) nmw = std::max(nmw, tw(PP[first + j].nm, 3));
nmw = std::min(nmw, 36);
for (int j = 0; j < k; j++) {
int i = first + j;
const LA_P& P = PP[i]; const LA_A& a = AA[i];
int c = j / used, r = j % used;
int x = c * cw, y = y0 + r * rh;
bool bd = party && a.bd;
LA_head(P, x + 2, y, bd);
std::string t = LA_time(g, a), nm = P.nm;
int tw0 = t.empty() ? 0 : LA_tw(t, 3);
std::string data = bd ? LA_bday(g, a) : LA_full(g, a);
uint32_t dc = bd ? LA_GOLD : g.main;
if (two) {
LA_tx(x + 11, y + 1, 3, P.ac, 0, fit(nm, cw - 13 - tw0, 3));
if (!t.empty()) LA_txc(x + cw - 1, y + 1, 3, LA_c(P.ac, 204), 2, t);
LA_tx(x + 11, y + 8, 3, dc, 0, fit(data, cw - 12, 3));
} else {
LA_tx(x + 11, y + 1, 3, P.ac, 0, fit(nm, nmw, 3));
int dx = x + 11 + nmw + 3;
LA_tx(dx, y + 1, 3, dc, 0, fit(data, cw - (dx - x) - tw0 - 2, 3));
if (!t.empty()) LA_txc(x + cw - 1, y + 1, 3, LA_c(P.ac, 204), 2, t);
if (r < used - 1) FR(x + 11, y + 8, cw - 13, 1, LA_c(LA_LINE, 255));
}
}
LA_dots(pages, pg, W, H);
};
auto LA_render = [&](LA_G& g, const LA_P* PP, int n, int style, int en, int cy, int cm, int cd, int nowmin) {
int W = DW, H = DH;
if (n <= 0) { tx(W >> 1, (H >> 1) - 3, 3, Color(142, 142, 147), 1, en ? "NO PEOPLE" : "KEINE PERSONEN"); return; }
LA_A AA[8];
for (int i = 0; i < n; i++) AA[i] = LA_age(PP[i], cy, cm, cd, nowmin);
if (style == 0) LA_foto(g, PP, AA, n, W, H);
else if (style == 1) LA_spot(g, PP, AA, n, W, H, H >= 56 ? 28 : 16);
else if (style == 2) LA_karte(g, PP, AA, n, W, H);
else LA_liste(g, PP, AA, n, W, H);
};
"""
