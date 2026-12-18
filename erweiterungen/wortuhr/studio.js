/* Wortuhr – Editor und Vorschau. Raster und Regeln sind dieselben wie in panel.py (Firmware). */
(function () {
  const KEYS = ["ES", "IST", "M5", "M10", "M15", "M20", "DV", "VOR", "NACH", "HALB",
    "H1", "H2", "H3", "H4", "H5", "H6", "H7", "H8", "H9", "H10", "H11", "H12", "UHR"];
  const GRIDS = {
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
  };
  const RASTER_IDS = ["64x64", "128x64", "192x64", "256x64", "64x128", "128x128"];
  const REST = { low: [28, 28, 30], mid: [66, 66, 70] };

  function table(lang, speech) {
    if (lang === "en") {
      return [[[], 0], [["M5", "NACH"], 0], [["M10", "NACH"], 0], [["M15", "NACH"], 0], [["M20", "NACH"], 0],
        [["M20", "M5", "NACH"], 0], [["HALB", "NACH"], 0], [["M20", "M5", "VOR"], 1], [["M20", "VOR"], 1],
        [["M15", "VOR"], 1], [["M10", "VOR"], 1], [["M5", "VOR"], 1]];
    }
    const ost = speech === "ost";
    return [[[], 0], [["M5", "NACH"], 0], [["M10", "NACH"], 0], ost ? [["M15"], 1] : [["M15", "NACH"], 0],
      [["M20", "NACH"], 0], [["M5", "VOR", "HALB"], 1], [["HALB"], 1], [["M5", "NACH", "HALB"], 1],
      [["M20", "VOR"], 1], ost ? [["DV", "M15"], 1] : [["M15", "VOR"], 1], [["M10", "VOR"], 1], [["M5", "VOR"], 1]];
  }

  // Welches Raster: fest gewählt oder das größte, das in den Bereich passt (wie auf dem ESP)
  function pick(grids, raster, DW, DH) {
    const sel = RASTER_IDS.indexOf(raster);
    if (sel >= 0) return sel;
    let gi = 0, best = -1;
    grids.forEach((g, i) => { if (g.w <= DW && g.h <= DH && g.w * g.h > best) { best = g.w * g.h; gi = i; } });
    return gi;
  }

  const NAMES = { "64x64": "64 × 64 · 1 Panel", "128x64": "128 × 64 · 2 Panels quer", "192x64": "192 × 64 · 3 Panels quer",
    "256x64": "256 × 64 · 4 Panels quer", "64x128": "64 × 128 · 2 Panels hoch", "128x128": "128 × 128 · 4 Panels 2 × 2" };

  PixelPanelExt.register({
    type: "wordclock",
    meta: {
      title: "Wortuhr", color: "#ffd27f", sub: "Uhrzeit in leuchtenden Wörtern",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 8h4M14 8h3M7 12h10M7 16h2M12 16h5"/></svg>',
    },
    groups(base, area, ctx, A) {
      const o = A.getPath(A.S.draft, base) || {};
      const en = A.S.draft.settings && A.S.draft.settings.panel_lang === "en";
      let autoSub = "Nimmt das größte Raster, das in den Bereich passt";
      if (area && area.w && o.raster === "auto") {
        const g = GRIDS.de[pick(GRIDS.de, "auto", area.w, area.h)];
        autoSub = NAMES[g.id];
      }
      return [
        A.group("Raster", [
          A.row("Raster", A.selectField(`${base}.raster`, [["auto", "Automatisch"], ...RASTER_IDS.map((r) => [r, NAMES[r]])]), autoSub),
        ]),
        A.group("Anzeige", [
          A.row("Minutenpunkte", A.toggle(`${base}.dots`), "Zeigen die Minuten zwischen den 5-Minuten-Schritten"),
          A.row("„Uhr“ zur vollen Stunde", A.toggle(`${base}.full_hour`), "Auf Englisch „o'clock“"),
          !en && A.row("Sprechweise", A.seg(`${base}.speech`, [["standard", "Viertel nach / vor"], ["ost", "Viertel / Dreiviertel"]]),
            "z. B. „viertel vier“ und „dreiviertel vier“"),
        ]),
        A.group("Farben", [
          A.row("Leuchtende Wörter", A.colorField(`${base}.color`)),
          A.row("Stunde in eigener Farbe", A.toggle(`${base}.hour_color_on`)),
          A.row("Farbe der Stunde", A.colorField(`${base}.hour_color`), "Nur wenn „Stunde in eigener Farbe“ an ist"),
          A.row("Übrige Buchstaben", A.seg(`${base}.rest`, [["off", "Aus"], ["low", "Dezent"], ["mid", "Sichtbar"]])),
        ]),
      ];
    },
    summary(p) {
      const o = p.options || {};
      return o.raster && o.raster !== "auto" ? NAMES[o.raster] || o.raster : "Raster automatisch";
    },
    draw(s, o, ctx, R) {
      const lang = R.lang() === "en" ? "en" : "de";
      const grids = GRIDS[lang];
      const g = grids[pick(grids, o.raster, s.DW, s.DH)];
      const main = R.hex(o.color || "#ffd27f");
      const hcol = o.hour_color_on ? R.hex(o.hour_color || "#5ac8fa") : main;
      const rest = REST[o.rest] || null;
      const t = ctx.now || new Date();
      const C = g.c, Rr = g.r, q = g.q, rowm = g.dots === "r", I = g.ins, d = g.ds;
      const on = new Uint8Array(C * Rr);
      const light = (k, n, v) => {
        const w = g.pos[k];
        if (!w) return;
        const len = n > 0 && n < w[2] ? n : w[2];
        for (let j = 0; j < len; j++) on[w[0] * C + w[1] + j] = v;
      };
      const mm = t.getMinutes(), sl = Math.trunc(mm / 5), tab = table(lang, o.speech)[sl];
      let hr = t.getHours() % 12;
      if (hr === 0) hr = 12;
      if (tab[1]) hr = hr % 12 + 1;
      light("ES", 0, 1); light("IST", 0, 1);
      tab[0].forEach((k) => light(k, 0, 1));
      const uhr = sl === 0 && o.full_hour !== false;
      light("H" + hr, uhr && lang === "de" && hr === 1 ? 3 : 0, 2);
      if (uhr) light("UHR", 0, 1);
      const tr = Math.trunc;
      const gw = s.DW - 2 * I, rh = rowm ? tr(s.DH / (Rr + 1)) : 0, gh = rowm ? s.DH - rh : s.DH - 2 * I, top = rowm ? 0 : I;
      const letters = [...g.rows.join("")];
      for (let r = 0; r < Rr; r++) for (let c = 0; c < C; c++) {
        const v = on[r * C + c];
        if (!v && !rest) continue;
        const col = v === 2 ? hcol : v ? main : rest;
        s.tx(I + tr(((2 * c + 1) * gw) / (2 * C)), top + tr(((2 * r + 1) * gh) / (2 * Rr)) - tr(s.TH(q) / 2), q, col, 1, R.asciiText(letters[r * C + c]));
      }
      if (o.dots !== false) {
        const n = mm % 5;
        for (let i = 0; i < 4; i++) {
          if (i >= n && !rest) continue;
          const col = i < n ? main : rest;
          let x, y;
          if (rowm) { const gp = 2 * d, x0 = tr((s.DW - (4 * d + 3 * gp)) / 2); x = x0 + i * (d + gp); y = s.DH - rh + tr((rh - d) / 2); }
          else { x = (i === 1 || i === 2) ? s.DW - d : 0; y = i >= 2 ? s.DH - d : 0; }
          s.FR(x, y, d, d, col);
        }
      }
    },
    i18n: {
      "Wortuhr": "Word clock",
      "Uhrzeit in leuchtenden Wörtern": "Time in glowing words",
      "Raster": "Grid",
      "Automatisch": "Automatic",
      "Raster automatisch": "Grid automatic",
      "Nimmt das größte Raster, das in den Bereich passt": "Uses the largest grid that fits the area",
      "Anzeige": "Display",
      "Minutenpunkte": "Minute dots",
      "Zeigen die Minuten zwischen den 5-Minuten-Schritten": "Show the minutes between the 5-minute steps",
      "„Uhr“ zur vollen Stunde": "“o'clock” on the full hour",
      "Auf Englisch „o'clock“": "“Uhr” in German",
      "Sprechweise": "Phrasing",
      "Viertel nach / vor": "Viertel nach / vor",
      "Viertel / Dreiviertel": "Viertel / Dreiviertel",
      "z. B. „viertel vier“ und „dreiviertel vier“": "German only, e.g. “viertel vier” and “dreiviertel vier”",
      "Farben": "Colors",
      "Leuchtende Wörter": "Lit words",
      "Stunde in eigener Farbe": "Hour in its own color",
      "Farbe der Stunde": "Hour color",
      "Nur wenn „Stunde in eigener Farbe“ an ist": "Only when “Hour in its own color” is on",
      "Übrige Buchstaben": "Other letters",
      "Aus": "Off",
      "Dezent": "Subtle",
      "Sichtbar": "Visible",
      "64 × 64 · 1 Panel": "64 × 64 · 1 panel",
      "128 × 64 · 2 Panels quer": "128 × 64 · 2 panels wide",
      "192 × 64 · 3 Panels quer": "192 × 64 · 3 panels wide",
      "256 × 64 · 4 Panels quer": "256 × 64 · 4 panels wide",
      "64 × 128 · 2 Panels hoch": "64 × 128 · 2 panels tall",
      "128 × 128 · 4 Panels 2 × 2": "128 × 128 · 4 panels 2 × 2",
    },
  });
})();
