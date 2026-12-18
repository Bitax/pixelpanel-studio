"""Wortuhr: zeigt die Uhrzeit als leuchtende Wörter in einem Buchstabenraster (wie eine QLOCKTWO).

Die Sprache folgt „Sprache auf dem Panel“ (Deutsch/Englisch). Für jede Panelgröße gibt es ein festes Raster;
„Automatisch“ nimmt auf dem ESP das größte Raster, das in den Bereich der Seite passt.
Die Raster unten sind erzeugt – Vorschau (studio.js) und Firmware nutzen dieselben Daten.
"""

# Schlüssel der Wörter – Reihenfolge = Index in der Firmware
KEYS = ["ES", "IST", "M5", "M10", "M15", "M20", "DV", "VOR", "NACH", "HALB",
        "H1", "H2", "H3", "H4", "H5", "H6", "H7", "H8", "H9", "H10", "H11", "H12", "UHR"]

GRIDS = {
    "de": [
      {"id": "64x64", "w": 64, "h": 64, "c": 13, "r": 10, "q": 3, "dots": "c", "ins": 1, "ds": 1,
       "rows": ["ESISISTZCFÜNF",
                "ZEHNZZWANZIGG",
                "IDREIUVIERTEL",
                "VORXNACHUHALB",
                "OFEINSAOZWEID",
                "DREINVLVIERKJ",
                "TFÜNFPSECHSCH",
                "SIEBENKAACHTW",
                "NEUNDZEHNLELF",
                "GVFZWÖLFOPUHR"],
       "pos": {"ES": [0, 0, 2], "IST": [0, 4, 3], "M5": [0, 9, 4], "M10": [1, 0, 4], "M20": [1, 5, 7], "DV": [2, 1, 4], "M15": [2, 6, 7], "VOR": [3, 0, 3], "NACH": [3, 4, 4], "HALB": [3, 9, 4], "H1": [4, 2, 4], "H2": [4, 8, 4], "H3": [5, 0, 4], "H4": [5, 7, 4], "H5": [6, 1, 4], "H6": [6, 6, 5], "H7": [7, 0, 6], "H8": [7, 8, 4], "H9": [8, 0, 4], "H10": [8, 5, 4], "H11": [8, 10, 3], "H12": [9, 3, 5], "UHR": [9, 10, 3]}},
      {"id": "128x64", "w": 128, "h": 64, "c": 16, "r": 7, "q": 4, "dots": "r", "ins": 0, "ds": 2,
       "rows": ["ESGISTBFÜNFJZEHN",
                "ZWANZIGCWDREIPOC",
                "VIERTELGVORSNACH",
                "HALBEINSZWEIDREI",
                "VIERSNFÜNFSSECHS",
                "SIEBENNACHTJNEUN",
                "ZEHNOELFZWÖLFUHR"],
       "pos": {"ES": [0, 0, 2], "IST": [0, 3, 3], "M5": [0, 7, 4], "M10": [0, 12, 4], "M20": [1, 0, 7], "DV": [1, 9, 4], "M15": [2, 0, 7], "VOR": [2, 8, 3], "NACH": [2, 12, 4], "HALB": [3, 0, 4], "H1": [3, 4, 4], "H2": [3, 8, 4], "H3": [3, 12, 4], "H4": [4, 0, 4], "H5": [4, 6, 4], "H6": [4, 11, 5], "H7": [5, 0, 6], "H8": [5, 7, 4], "H9": [5, 12, 4], "H10": [6, 0, 4], "H11": [6, 5, 3], "H12": [6, 8, 5], "UHR": [6, 13, 3]}},
      {"id": "192x64", "w": 192, "h": 64, "c": 21, "r": 6, "q": 5, "dots": "c", "ins": 2, "ds": 2,
       "rows": ["DESMISTEMFÜNFXZEHNUKP",
                "ZWANZIGWDREIJRVIERTEL",
                "VORSNACHLHALBEINSZWEI",
                "DREIDVIERACFÜNFLSECHS",
                "SIEBENCACHTTNEUNXZEHN",
                "JIAELFUPUNZWÖLFFLNUHR"],
       "pos": {"ES": [0, 1, 2], "IST": [0, 4, 3], "M5": [0, 9, 4], "M10": [0, 14, 4], "M20": [1, 0, 7], "DV": [1, 8, 4], "M15": [1, 14, 7], "VOR": [2, 0, 3], "NACH": [2, 4, 4], "HALB": [2, 9, 4], "H1": [2, 13, 4], "H2": [2, 17, 4], "H3": [3, 0, 4], "H4": [3, 5, 4], "H5": [3, 11, 4], "H6": [3, 16, 5], "H7": [4, 0, 6], "H8": [4, 7, 4], "H9": [4, 12, 4], "H10": [4, 17, 4], "H11": [5, 3, 3], "H12": [5, 10, 5], "UHR": [5, 18, 3]}},
      {"id": "256x64", "w": 256, "h": 64, "c": 25, "r": 6, "q": 6, "dots": "c", "ins": 2, "ds": 2,
       "rows": ["EESAUZNISTGCFÜNFUSJPSZEHN",
                "WOZWANZIGPIDREIDVVIERTELA",
                "XVORONACHIGHALBFJGEINSLEJ",
                "ZWEIBUAZDREIDWLVIERPFÜNFU",
                "SECHSLSIEBENGACHTGNEUNRYA",
                "OZEHNJDLOELFLCZWÖLFOUHRCI"],
       "pos": {"ES": [0, 1, 2], "IST": [0, 7, 3], "M5": [0, 12, 4], "M10": [0, 21, 4], "M20": [1, 2, 7], "DV": [1, 11, 4], "M15": [1, 17, 7], "VOR": [2, 1, 3], "NACH": [2, 5, 4], "HALB": [2, 11, 4], "H1": [2, 18, 4], "H2": [3, 0, 4], "H3": [3, 8, 4], "H4": [3, 15, 4], "H5": [3, 20, 4], "H6": [4, 0, 5], "H7": [4, 6, 6], "H8": [4, 13, 4], "H9": [4, 18, 4], "H10": [5, 1, 4], "H11": [5, 9, 3], "H12": [5, 14, 5], "UHR": [5, 20, 3]}},
      {"id": "64x128", "w": 64, "h": 128, "c": 8, "r": 15, "q": 4, "dots": "r", "ins": 0, "ds": 2,
       "rows": ["ESJSEIST",
                "FÜNFZEHN",
                "KZWANZIG",
                "ILSDREIU",
                "VIERTELS",
                "VOXHBYTD",
                "VORMNACH",
                "HALBEINS",
                "ZWEIDREI",
                "VIERFÜNF",
                "FISECHSZ",
                "BSIEBENY",
                "ACHTNEUN",
                "ZEHNRELF",
                "ZWÖLFUHR"],
       "pos": {"ES": [0, 0, 2], "IST": [0, 5, 3], "M5": [1, 0, 4], "M10": [1, 4, 4], "M20": [2, 1, 7], "DV": [3, 3, 4], "M15": [4, 0, 7], "VOR": [6, 0, 3], "NACH": [6, 4, 4], "HALB": [7, 0, 4], "H1": [7, 4, 4], "H2": [8, 0, 4], "H3": [8, 4, 4], "H4": [9, 0, 4], "H5": [9, 4, 4], "H6": [10, 2, 5], "H7": [11, 1, 6], "H8": [12, 0, 4], "H9": [12, 4, 4], "H10": [13, 0, 4], "H11": [13, 5, 3], "H12": [14, 0, 5], "UHR": [14, 5, 3]}},
      {"id": "128x128", "w": 128, "h": 128, "c": 12, "r": 11, "q": 6, "dots": "c", "ins": 2, "ds": 2,
       "rows": ["ESDISTOFÜNFO",
                "ZEHNRZWANZIG",
                "DREISVIERTEL",
                "VORLKSNACHIC",
                "HALBGXEINSWE",
                "RZWEIUODREID",
                "LDVIEREFÜNFJ",
                "SECHSLSIEBEN",
                "ACHTBTNNEUNW",
                "EWZEHNSWELFW",
                "ZWÖLFIBSUHRP"],
       "pos": {"ES": [0, 0, 2], "IST": [0, 3, 3], "M5": [0, 7, 4], "M10": [1, 0, 4], "M20": [1, 5, 7], "DV": [2, 0, 4], "M15": [2, 5, 7], "VOR": [3, 0, 3], "NACH": [3, 6, 4], "HALB": [4, 0, 4], "H1": [4, 6, 4], "H2": [5, 1, 4], "H3": [5, 7, 4], "H4": [6, 2, 4], "H5": [6, 7, 4], "H6": [7, 0, 5], "H7": [7, 6, 6], "H8": [8, 0, 4], "H9": [8, 7, 4], "H10": [9, 2, 4], "H11": [9, 8, 3], "H12": [10, 0, 5], "UHR": [10, 8, 3]}},
    ],
    "en": [
      {"id": "64x64", "w": 64, "h": 64, "c": 13, "r": 10, "q": 3, "dots": "c", "ins": 1, "ds": 1,
       "rows": ["ITMXISGLHALFZ",
                "ATENTQUARTERL",
                "TWENTYIZFIVED",
                "YPASTRTOFIONE",
                "TWOJIYFTHREEE",
                "FOURYFIVEPSIX",
                "XSEVENCEIGHTE",
                "CFNINEDMZTENP",
                "ELEVENOTWELVE",
                "JTOCLOCKCPUKL"],
       "pos": {"ES": [0, 0, 2], "IST": [0, 4, 2], "HALB": [0, 8, 4], "M10": [1, 1, 3], "M15": [1, 5, 7], "M20": [2, 0, 6], "M5": [2, 8, 4], "NACH": [3, 1, 4], "VOR": [3, 6, 2], "H1": [3, 10, 3], "H2": [4, 0, 3], "H3": [4, 7, 5], "H4": [5, 0, 4], "H5": [5, 5, 4], "H6": [5, 10, 3], "H7": [6, 1, 5], "H8": [6, 7, 5], "H9": [7, 2, 4], "H10": [7, 9, 3], "H11": [8, 0, 6], "H12": [8, 7, 6], "UHR": [9, 2, 6]}},
      {"id": "128x64", "w": 128, "h": 64, "c": 16, "r": 7, "q": 4, "dots": "r", "ins": 0, "ds": 2,
       "rows": ["UITSISWHALFUFTEN",
                "HQUARTERGBTWENTY",
                "FIVEPASTTOONETWO",
                "THREEFOURFIVESIX",
                "SEVENVEIGHTUNINE",
                "TENUELEVENTWELVE",
                "MKNPHVIXOCLOCKYH"],
       "pos": {"ES": [0, 1, 2], "IST": [0, 4, 2], "HALB": [0, 7, 4], "M10": [0, 13, 3], "M15": [1, 1, 7], "M20": [1, 10, 6], "M5": [2, 0, 4], "NACH": [2, 4, 4], "VOR": [2, 8, 2], "H1": [2, 10, 3], "H2": [2, 13, 3], "H3": [3, 0, 5], "H4": [3, 5, 4], "H5": [3, 9, 4], "H6": [3, 13, 3], "H7": [4, 0, 5], "H8": [4, 6, 5], "H9": [4, 12, 4], "H10": [5, 0, 3], "H11": [5, 4, 6], "H12": [5, 10, 6], "UHR": [6, 8, 6]}},
      {"id": "192x64", "w": 192, "h": 64, "c": 21, "r": 6, "q": 5, "dots": "c", "ins": 2, "ds": 2,
       "rows": ["ITFCISOLHALFKETENSESF",
                "WCQUARTERCTWENTYEFIVE",
                "GPASTTMTOPYYONEZTWOPU",
                "THREEKFOURNAFIVEYSIXP",
                "SEVENDEIGHTZNINEMLTEN",
                "ELEVENZTWELVEAOCLOCKE"],
       "pos": {"ES": [0, 0, 2], "IST": [0, 4, 2], "HALB": [0, 8, 4], "M10": [0, 14, 3], "M15": [1, 2, 7], "M20": [1, 10, 6], "M5": [1, 17, 4], "NACH": [2, 1, 4], "VOR": [2, 7, 2], "H1": [2, 12, 3], "H2": [2, 16, 3], "H3": [3, 0, 5], "H4": [3, 6, 4], "H5": [3, 12, 4], "H6": [3, 17, 3], "H7": [4, 0, 5], "H8": [4, 6, 5], "H9": [4, 12, 4], "H10": [4, 18, 3], "H11": [5, 0, 6], "H12": [5, 7, 6], "UHR": [5, 14, 6]}},
      {"id": "256x64", "w": 256, "h": 64, "c": 25, "r": 6, "q": 6, "dots": "c", "ins": 2, "ds": 2,
       "rows": ["TNITPPISKIHALFDZARVTENESZ",
                "PJQUARTERYPTWENTYHZGFIVEU",
                "FRPASTEIZJTOXJTONEWWPTWOZ",
                "THREENFOURMHSFIVETDTSIXEF",
                "GSEVENIBEIGHTUNINEURGETEN",
                "DTJELEVENETWELVEFOCLOCKMD"],
       "pos": {"ES": [0, 2, 2], "IST": [0, 6, 2], "HALB": [0, 10, 4], "M10": [0, 19, 3], "M15": [1, 2, 7], "M20": [1, 11, 6], "M5": [1, 20, 4], "NACH": [2, 2, 4], "VOR": [2, 10, 2], "H1": [2, 15, 3], "H2": [2, 21, 3], "H3": [3, 0, 5], "H4": [3, 6, 4], "H5": [3, 13, 4], "H6": [3, 20, 3], "H7": [4, 1, 5], "H8": [4, 8, 5], "H9": [4, 14, 4], "H10": [4, 22, 3], "H11": [5, 3, 6], "H12": [5, 10, 6], "UHR": [5, 17, 6]}},
      {"id": "64x128", "w": 64, "h": 128, "c": 8, "r": 15, "q": 4, "dots": "r", "ins": 0, "ds": 2,
       "rows": ["ITISHALF",
                "MKTENIDY",
                "XQUARTER",
                "ODLUKINK",
                "TTWENTYC",
                "FIVEPAST",
                "TOONETWO",
                "ITHREESA",
                "FOURFIVE",
                "SIXSEVEN",
                "EIGHTFNZ",
                "NINEGTEN",
                "MELEVENZ",
                "RUTWELVE",
                "NOCLOCKX"],
       "pos": {"ES": [0, 0, 2], "IST": [0, 2, 2], "HALB": [0, 4, 4], "M10": [1, 2, 3], "M15": [2, 1, 7], "M20": [4, 1, 6], "M5": [5, 0, 4], "NACH": [5, 4, 4], "VOR": [6, 0, 2], "H1": [6, 2, 3], "H2": [6, 5, 3], "H3": [7, 1, 5], "H4": [8, 0, 4], "H5": [8, 4, 4], "H6": [9, 0, 3], "H7": [9, 3, 5], "H8": [10, 0, 5], "H9": [11, 0, 4], "H10": [11, 5, 3], "H11": [12, 1, 6], "H12": [13, 2, 6], "UHR": [14, 1, 6]}},
      {"id": "128x128", "w": 128, "h": 128, "c": 12, "r": 11, "q": 6, "dots": "c", "ins": 2, "ds": 2,
       "rows": ["ITZISJOHALFW",
                "NTENZQUARTER",
                "TWENTYDKFIVE",
                "PASTLLTOVONE",
                "GTWOUHTHREED",
                "HNFOURSDFIVE",
                "SIXYYSEVENYT",
                "YSEIGHTTNINE",
                "STENOZELEVEN",
                "OGTWELVEMRAN",
                "DSGIOCLOCKGZ"],
       "pos": {"ES": [0, 0, 2], "IST": [0, 3, 2], "HALB": [0, 7, 4], "M10": [1, 1, 3], "M15": [1, 5, 7], "M20": [2, 0, 6], "M5": [2, 8, 4], "NACH": [3, 0, 4], "VOR": [3, 6, 2], "H1": [3, 9, 3], "H2": [4, 1, 3], "H3": [4, 6, 5], "H4": [5, 2, 4], "H5": [5, 8, 4], "H6": [6, 0, 3], "H7": [6, 5, 5], "H8": [7, 2, 5], "H9": [7, 8, 4], "H10": [8, 1, 3], "H11": [8, 6, 6], "H12": [9, 2, 6], "UHR": [10, 4, 6]}},
    ],
  }

RASTER_IDS = ["64x64", "128x64", "192x64", "256x64", "64x128", "128x128"]
REST = {"low": "Color(28, 28, 30)", "mid": "Color(66, 66, 70)"}


def table(lang, speech):
    """Je 5-Minuten-Schritt (0–11): Wörter für die Minuten und ob die nächste Stunde gilt."""
    if lang == "en":
        return [([], 0), (["M5", "NACH"], 0), (["M10", "NACH"], 0), (["M15", "NACH"], 0), (["M20", "NACH"], 0),
                (["M20", "M5", "NACH"], 0), (["HALB", "NACH"], 0), (["M20", "M5", "VOR"], 1), (["M20", "VOR"], 1),
                (["M15", "VOR"], 1), (["M10", "VOR"], 1), (["M5", "VOR"], 1)]
    ost = speech == "ost"
    return [([], 0), (["M5", "NACH"], 0), (["M10", "NACH"], 0), (["M15"], 1) if ost else (["M15", "NACH"], 0),
            (["M20", "NACH"], 0), (["M5", "VOR", "HALB"], 1), (["HALB"], 1), (["M5", "NACH", "HALB"], 1),
            (["M20", "VOR"], 1), (["DV", "M15"], 1) if ost else (["M15", "VOR"], 1), (["M10", "VOR"], 1), (["M5", "VOR"], 1)]


def page(p, cx, pid, h):
    o = p["options"]
    lang = "en" if cx.lang == "en" else "de"
    grids = GRIDS[lang]
    sel = RASTER_IDS.index(o.get("raster")) if o.get("raster") in RASTER_IDS else -1
    main = h.color(o.get("color") or "#ffd27f")
    hcol = h.color(o.get("hour_color") or "#5ac8fa") if o.get("hour_color_on") else main
    rest = REST.get(o.get("rest"), "")
    dots = "true" if o.get("dots", True) else "false"
    full = "true" if o.get("full_hour", True) else "false"
    ein = "true" if lang == "de" else "false"
    ncell = max(g["c"] * g["r"] for g in grids)

    wg = ", ".join(h.cstr(h.ascii_text("".join(g["rows"]))) for g in grids)
    ws = ", ".join("{%d, %d, %d, %d, %d, %d, %d, %d}" % (g["w"], g["h"], g["c"], g["r"], g["q"],
                                                        1 if g["dots"] == "r" else 0, g["ins"], g["ds"]) for g in grids)
    wp = ", ".join("{" + ", ".join("{%d, %d, %d}" % tuple(g["pos"].get(k, [255, 255, 0])) for k in KEYS) + "}" for g in grids)
    tab = table(lang, o.get("speech"))
    wt = ", ".join("{" + ", ".join(str(v) for v in [KEYS.index(k) for k in ks] + [255] * (4 - len(ks))) + "}" for ks, _ in tab)
    wo = ", ".join(str(n) for _, n in tab)

    # Leuchtende Zellen: 1 = Hauptfarbe, 2 = Stunde
    return f"""
    static const char* const WG[6] = {{{wg}}};
    static const uint16_t WS[6][8] = {{{ws}}};
    static const uint8_t WP[6][{len(KEYS)}][3] = {{{wp}}};
    static const uint8_t WT[12][4] = {{{wt}}};
    static const uint8_t WO[12] = {{{wo}}};
    auto t = id(ha_time).now();
    if (!t.is_valid()) {{ std::vector<Ln> L; L.push_back(mk("SYNC...", {h.GREY}, 1, 0)); lay(L, 4, 0, 1, 1); return; }}
    int gi = {sel};
    if (gi < 0) {{ int best = -1; gi = 0; for (int i = 0; i < 6; i++) if (WS[i][0] <= DW && WS[i][1] <= DH && WS[i][0] * WS[i][1] > best) {{ best = WS[i][0] * WS[i][1]; gi = i; }} }}
    const int C = WS[gi][2], R = WS[gi][3], q = WS[gi][4], rowm = WS[gi][5], I = WS[gi][6], d = WS[gi][7];
    uint8_t on[{ncell}] = {{0}};
    auto light = [&](int k, int n, uint8_t v) {{
    const uint8_t* w = WP[gi][k];
    if (w[0] == 255) return;
    int len = n > 0 && n < w[2] ? n : w[2];
    for (int j = 0; j < len; j++) on[w[0] * C + w[1] + j] = v;
    }};
    int mm = t.minute, sl = mm / 5, hr = t.hour % 12;
    if (hr == 0) hr = 12;
    if (WO[sl]) hr = hr % 12 + 1;
    light(0, 0, 1); light(1, 0, 1);
    for (int j = 0; j < 4; j++) if (WT[sl][j] != 255) light(WT[sl][j], 0, 1);
    bool uhr = sl == 0 && {full};
    light(9 + hr, uhr && {ein} && hr == 1 ? 3 : 0, 2);
    if (uhr) light({len(KEYS) - 1}, 0, 1);
    int gw = DW - 2 * I, rh = rowm ? DH / (R + 1) : 0, gh = rowm ? DH - rh : DH - 2 * I, top = rowm ? 0 : I;
    char b[2] = {{0, 0}};
    for (int r = 0; r < R; r++) for (int c = 0; c < C; c++) {{
    uint8_t v = on[r * C + c];
    {"" if rest else "if (!v) continue;"}
    Color col = v == 2 ? {hcol} : v ? {main} : {rest or main};
    b[0] = WG[gi][r * C + c];
    tx(I + ((2 * c + 1) * gw) / (2 * C), top + ((2 * r + 1) * gh) / (2 * R) - TH(q) / 2, q, col, 1, b);
    }}
    if ({dots}) {{
    int n = mm % 5;
    for (int i = 0; i < 4; i++) {{
    {"" if rest else "if (i >= n) continue;"}
    Color col = i < n ? {main} : {rest or main};
    int x, y;
    if (rowm) {{ int g = 2 * d, x0 = (DW - (4 * d + 3 * g)) / 2; x = x0 + i * (d + g); y = DH - rh + (rh - d) / 2; }}
    else {{ x = (i == 1 || i == 2) ? DW - d : 0; y = i >= 2 ? DH - d : 0; }}
    FR(x, y, d, d, col);
    }}
    }}
    """
