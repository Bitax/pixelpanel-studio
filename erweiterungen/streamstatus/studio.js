/* Stream-Status (Erweiterung): Twitch-Kanäle mit Zuschauern und Streamzeit.
   Vorschau = genau wie panel.py auf dem ESP (gleiche Maße, gleiches Scrollen mit Zwischenschritten). */
(function () {
  const MAXC = 8;
  const COLORS = ["#a050ff", "#3cc8ff", "#ff8c28", "#3cdc78", "#ff5aaa", "#ffd60a", "#ff453a", "#64d2ff"];
  const TEXT = {
    de: { empty: "NIEMAND LIVE", off: "OFFLINE", live: "LIVE!", thou: ".", dec: "," },
    en: { empty: "NOBODY LIVE", off: "OFFLINE", live: "LIVE!", thou: ",", dec: "." },
  };
  const FLASH_MS = 3500;
  const DOT = [0x40, 0xe0, 0x40], EYE = [0x70, 0xa8, 0x70], CLK = [0x70, 0xa8, 0xb0, 0x88, 0x70];
  const SGR = [90, 90, 100], SLG = [170, 170, 185], SYE = [255, 200, 40], WHITE = [255, 255, 255];
  // Beispielwerte für die Vorschau (nie echte Daten)
  const DEMO = [["LUNA", 18734, 11520], ["KAIGAMES", 9421, 3900], ["RETROBOB", 2380, 17220], ["NIGHTOWL", 1156, 2280], ["PIXELFOX", 6902, 8400]];
  const mem = {};          // Seite -> Scroll-Zyklus der Vorschau
  const demoOn = new Set(); // Seiten mit „Beispiel in der Vorschau“
  const flashTest = {};    // Seite -> Startzeit der Test-Einblendung

  const int = (v, d, lo, hi) => { let x = Math.trunc(Number(v)); if (!Number.isFinite(x)) x = d; return Math.max(lo, Math.min(hi, x)); };

  function chans(o, R) {
    const out = [];
    for (const c of (Array.isArray(o.channels) ? o.channels : []).slice(0, MAXC)) {
      if (!c || typeof c !== "object") continue;
      const ent = String(c.entity || "").trim();
      if (!ent) continue;
      const show = c.show !== false, watch = c.watch !== false;
      if (!show && !watch) continue;
      const raw = String(c.name || "").trim() || ent.split(".").slice(1).join(".").replace(/_/g, " ");
      const name = R.asciiText(raw.toUpperCase()).slice(0, 30).trim() || "?";
      out.push({ ent, name, color: c.color || COLORS[out.length % COLORS.length], show, watch });
    }
    return out;
  }
  const num = (s) => { let v = 0, any = false; for (const ch of String(s)) { if (ch >= "0" && ch <= "9") { any = true; if (v < 100000000) v = v * 10 + (+ch); } else if (any) break; } return any ? v : -1; };
  function views(v, th, dc) {
    if (v < 0) return "-";
    if (v >= 1000000) return `${Math.trunc(v / 1000000)}${dc}${Math.trunc(v / 100000) % 10}M`;
    if (v >= 100000) return `${Math.trunc(v / 1000)}K`;
    if (v >= 1000) return `${Math.trunc(v / 1000)}${th}${String(v % 1000).padStart(3, "0")}`;
    return String(v);
  }
  const dur = (s) => { s = Math.max(0, Math.trunc(s)); return `${Math.trunc(s / 3600)}:${String(Math.trunc(s / 60) % 60).padStart(2, "0")}`; };
  const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  function mq(s, over, el) {
    if (over <= 0 || s.ovf !== 0) return 0;
    const sms = s.scrMs || 35, mv = over * sms;
    let u = el % (2 * mv + 3000);
    if (u < 1500) return 0;
    u -= 1500;
    if (u < mv) return -Math.trunc(u / sms);
    u -= mv;
    if (u < 1500) return -over;
    u -= 1500;
    return -over + Math.trunc(u / sms);
  }
  const red = (ms) => { const ph = ((ms % 1000) + 1000) % 1000, t = ph < 500 ? ph : 1000 - ph, k = 140 + Math.trunc(t * 115 / 500); return [k, Math.trunc(k * 40 / 255), Math.trunc(k * 40 / 255)]; };

  // Einträge wie auf dem ESP (angezeigte Kanäle, live zuerst)
  function entries(o, ctx, R, ch, T) {
    const grey = o.offline === "grey", L = [];
    const key = ctx.tkey || ctx.key;
    if (demoOn.has(key) || !ch.length) {
      const src = ch.filter((c) => c.show).length ? ch.filter((c) => c.show)
        : DEMO.map(([n], i) => ({ name: n, color: COLORS[i], show: true, watch: true }));
      src.forEach((c, i) => {
        const d = DEMO[i % DEMO.length], live = !(grey && src.length > 2 && i === src.length - 1);
        if (live || grey) L.push({ nm: c.name, col: R.hex(c.color), live, vw: live ? d[1] : -1, vs: live ? views(d[1], T.thou, T.dec) : "", ts: live ? dur(d[2]) : "" });
      });
    } else {
      const now = Date.now();
      for (const c of ch) {
        if (!c.show) continue;
        const live = R.stStr(ctx.states || {}, c.ent) === "streaming";
        if (!live && !grey) continue;
        const e = { nm: c.name, col: R.hex(c.color), live, vw: -1, vs: "", ts: "" };
        if (live) {
          e.vw = num(R.attrStr(ctx.states || {}, c.ent, "viewers"));
          e.vs = views(e.vw, T.thou, T.dec);
          const t0 = Date.parse(R.attrStr(ctx.states || {}, c.ent, "started_at"));
          e.ts = dur(Number.isFinite(t0) ? (now - t0) / 1000 : 0);
        }
        L.push(e);
      }
    }
    // live zuerst; „Nach Zuschauern“ sortiert die Live-Kanäle absteigend (stabil wie std::stable_sort)
    const idx = L.map((e, i) => i);
    idx.sort((a, b) => {
      const A = L[a], B = L[b];
      if (A.live !== B.live) return A.live ? -1 : 1;
      if (o.order === "viewers" && A.vw !== B.vw) return B.vw - A.vw;
      return a - b;
    });
    return idx.map((i) => L[i]);
  }

  function draw(s, o, ctx, R) {
    s.anim = true;
    const T = TEXT[R.lang() === "en" ? "en" : "de"];
    const ch = chans(o, R);
    const L = entries(o, ctx, R, ch, T);
    const n = L.length, DW = s.DW, DH = s.DH, nowms = s.ms;
    const key = ctx.tkey || ctx.key || "x";
    const m = mem[key] || (mem[key] = { lastd: 0, cyc0: 0 });
    if (nowms - m.lastd > 400 || nowms < m.lastd) m.cyc0 = nowms;
    m.lastd = nowms;
    const el = nowms - m.cyc0;
    const rd = red(nowms);
    if (n === 0) {
      if (o.empty === "show") s.tx(Math.trunc(DW / 2), Math.trunc(DH / 2) - 3, 3, SGR, 1, T.empty);
    } else {
      const split = o.style === "split";
      const B = split ? Math.max(28, Math.trunc(DH / 2)) : Math.max(16, Math.trunc(DH / 3));
      const maxoff = n * B > DH ? n * B - DH : 0;
      let off = 0;
      if (maxoff > 0) {
        const ht = int(o.hold_top, 3, 0, 60) * 1000, hb = int(o.hold_bottom, 3, 0, 60) * 1000;
        const sd = int(o.speed_down, 8, 1, 200), su = int(o.speed_up, 32, 1, 400);
        const td = Math.max(1, Math.trunc(maxoff * 1000 / sd)), tu = Math.max(1, Math.trunc(maxoff * 1000 / su));
        let u = el % (ht + td + hb + tu);
        if (u < ht) off = 0;
        else if ((u -= ht) < td) off = maxoff * ease(u / td);
        else if ((u -= td) < hb) off = maxoff;
        else { u -= hb; off = maxoff * (1 - ease(u / tu)); }
      }
      const y0 = Math.trunc(off);
      const frac = Math.max(0, Math.min(255, Math.trunc((off - y0) * 256)));
      // eigener Zwischenspeicher (wie SSB auf dem ESP): Text über s.tx, dafür kurz s.FR umleiten
      const W = DW, H1 = DH + 1, buf = new Uint8Array(W * H1 * 3);
      let X0 = 0, X1 = W;
      const px = (x, y, c) => {
        if (x < X0 || x >= X1 || x < 0 || x >= W) return;
        const r = y - y0;
        if (r < 0 || r >= H1) return;
        const k = (r * W + x) * 3;
        buf[k] = c[0]; buf[k + 1] = c[1]; buf[k + 2] = c[2];
      };
      const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
      const bits = (x, y, rows, c) => rows.forEach((b, r) => { for (let k = 0; k < 8; k++) if (b & (0x80 >> k)) px(x + k, y + r, c); });
      const FR0 = s.FR;
      const text = (x, y, q, c, str) => { s.FR = (fx, fy, w, h, cc) => rect(fx, fy, w, h, cc); try { s.tx(x, y, q, c, 0, str); } finally { s.FR = FR0; } };
      for (let i = 0; i < n; i++) {
        const e = L[i], tc = e.live ? WHITE : SGR;
        if (!split) {
          const y = i * B + Math.trunc((B - 15) / 2);
          bits(1, y + 2, DOT, e.live ? rd : SGR);
          const sh = mq(s, s.tw(e.nm, 3) - (DW - 7), el);
          X0 = 6; text(6 + sh, y, 3, tc, e.nm); X0 = 0;
          if (e.live) {
            bits(6, y + 10, EYE, SLG); text(12, y + 8, 3, e.col, e.vs);
            bits(DW - 26, y + 9, CLK, SLG); text(DW - 20, y + 8, 3, SYE, e.ts);
          } else text(6, y + 8, 3, SGR, T.off);
          if (i < n - 1) rect(0, i * B + B - 1, DW, 1, [30, 30, 40]);
        } else {
          const y = i * B + Math.trunc((B - 32) / 2);
          rect(0, i * B, 3, B - 1, e.live ? e.col : [60, 60, 70]);
          const sh = mq(s, s.tw(e.nm, 4) - 1 - (DW - 13), el);
          X0 = 6; X1 = DW - 7; text(6 + sh, y + 2, 4, tc, e.nm); X0 = 0; X1 = W;
          bits(DW - 5, y + 4, DOT, e.live ? rd : SGR);
          if (e.live) {
            bits(6, y + 14, EYE, SLG); text(13, y + 12, 3, e.col, e.vs);
            bits(6, y + 22, CLK, SLG); text(13, y + 21, 3, SYE, e.ts + " H");
          } else text(6, y + 13, 3, SGR, T.off);
          if (i < n - 1) rect(0, i * B + B - 1, DW, 1, [40, 40, 50]);
        }
      }
      const fade = o.fade !== false, ftop = fade && off > 0.01, fbot = fade && off < maxoff - 0.01;
      const FD = [38, 102, 179];
      for (let y = 0; y < H1 - 1; y++) {
        let f = 256;
        if (ftop && y < 3) f = FD[y];
        if (fbot && H1 - 2 - y < 3) f = Math.min(f, FD[H1 - 2 - y]);
        for (let x = 0; x < W; x++) {
          const a = (y * W + x) * 3, b = a + W * 3;
          if (!(buf[a] | buf[a + 1] | buf[a + 2] | buf[b] | buf[b + 1] | buf[b + 2])) continue;
          let r = (buf[a] * (256 - frac) + buf[b] * frac) >> 8, g = (buf[a + 1] * (256 - frac) + buf[b + 1] * frac) >> 8, bl = (buf[a + 2] * (256 - frac) + buf[b + 2] * frac) >> 8;
          if (f < 256) { r = (r * f) >> 8; g = (g * f) >> 8; bl = (bl * f) >> 8; }
          if (r | g | bl) s.FR(x, y, 1, 1, [r, g, bl]);
        }
      }
    }
    // „LIVE!“-Einblendung (Test-Knopf im Editor)
    const ft = flashTest[key];
    if (o.flash !== false && ft && Date.now() - ft.at < FLASH_MS) {
      const fe = Date.now() - ft.at, fy = Math.trunc(DH / 2) - 12;
      s.FR(0, fy, DW, 24, [190, 20, 20]);
      if (Math.trunc(fe / 250) % 2 === 0) s.tx(Math.trunc(DW / 2), fy + 3, 4, WHITE, 1, T.live);
      s.tx(Math.trunc(DW / 2), fy + 14, 3, WHITE, 1, ft.name);
    }
  }

  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/><circle cx="8" cy="11" r="1.6" fill="currentColor" stroke="none"/><path d="M12 9.5l4 1.5-4 1.5z"/></svg>';

  PixelPanelExt.register({
    type: "stream_status",
    meta: { title: "Stream-Status", color: "#a050ff", icon: ICON, sub: "Welche Twitch-Kanäle gerade live sind – mit Zuschauern und Streamzeit" },
    groups(base, area, ctx, A) {
      const o = A.getPath(A.S.draft, base) || {};
      const list = Array.isArray(o.channels) ? o.channels : [];
      const key = ctx.key;
      const setList = (next) => A.change(`${base}.channels`, next, true);
      const btn = (label, on, extra = {}) => A.el("button", { class: "btn", onclick: on, ...extra }, label);
      const states = A.S.byId || {};
      const chRows = [];
      list.forEach((c, i) => {
        const p = `${base}.channels.${i}`;
        const st = c.entity && states[c.entity] ? String(states[c.entity].state) : "";
        const live = st === "streaming";
        chRows.push(
          A.entityRow(p, "entity", { label: A.el("span", {}, "Kanal", ` ${i + 1}`), title: "Twitch-Kanal auswählen", prefer: (e) => e.integration === "twitch",
            sub: c.entity ? (live ? "● gerade live" : st === "offline" ? "offline" : st ? `Zustand: ${st}` : "noch keine Daten") : "Sensor aus der Twitch-Integration" }),
          A.row("Kurzname", A.textField(`${p}.name`, { wide: false, placeholder: c.entity ? c.entity.split(".").slice(1).join(".").replace(/_/g, " ").toUpperCase() : "z. B. PAPA",
            transform: (v) => v.slice(0, 30), after: () => A.render() }), "Optional – sonst der Name aus dem Sensor"),
          A.row("Anzeigen", A.toggle(`${p}.show`, () => A.render()), "Kanal steht in der Liste"),
          A.row("Überwachen", A.toggle(`${p}.watch`, () => A.render()), "Stream-Start löst „LIVE!“ bzw. „Sofort zeigen“ aus"),
          A.row("Farbe & Position", A.el("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" } },
            A.colorField(`${p}.color`),
            btn("↑", () => { if (i > 0) { const n = list.slice(); [n[i - 1], n[i]] = [n[i], n[i - 1]]; setList(n); } }, { disabled: i === 0 }),
            btn("↓", () => { if (i < list.length - 1) { const n = list.slice(); [n[i + 1], n[i]] = [n[i], n[i + 1]]; setList(n); } }, { disabled: i === list.length - 1 }),
            btn("Entfernen", () => setList(list.filter((_, k) => k !== i))))),
        );
      });
      if (list.length < MAXC) {
        chRows.push(A.row("", btn("＋ Kanal hinzufügen", () => setList([...list, { entity: "", name: "", color: COLORS[list.length % COLORS.length], show: true, watch: true }]))));
      }
      const sel = (path, opts) => A.selectField(path, opts);
      const testFlash = () => {
        const c = chans(o, { asciiText: (t) => String(t) }).find((x) => x.watch) || { name: "LUNA" };
        flashTest[key] = { at: Date.now(), name: c.name };
        A.render();
      };
      return [
        A.group("Stil", [
          A.row("Aussehen", A.seg(`${base}.style`, [["list", "Doppelzeile"], ["split", "Zweiteiler"]]),
            o.style === "split" ? "2 Kanäle pro Bild – großer Name, darunter Zuschauer und Streamzeit" : "3 Kanäle pro Bild – Name, darunter Zuschauer und Streamzeit"),
          A.row("Beispiel in der Vorschau", A.el("div", { class: "seg" }, [["", "Aus"], ["demo", "An"]].map(([v, l]) =>
            A.el("button", { class: (demoOn.has(key) ? "demo" : "") === v ? "on" : "", onclick: () => { if (v) demoOn.add(key); else demoOn.delete(key); A.render(); } }, l))),
          "Zeigt Beispielwerte, damit du das Aussehen einstellen kannst – wird nicht übertragen"),
        ]),
        A.group("Kanäle", chRows, `Bis zu ${MAXC} Kanäle. Die Daten kommen aus der Twitch-Integration von Home Assistant (Zustand, Zuschauer, Startzeit).`),
        A.group("Anzeige", [
          A.row("Reihenfolge", A.seg(`${base}.order`, [["manual", "Wie oben"], ["viewers", "Nach Zuschauern"]]), "Live-Kanäle stehen immer vor Offline-Kanälen"),
          A.row("Offline-Kanäle", A.seg(`${base}.offline`, [["hide", "Ausblenden"], ["grey", "Grau am Ende"]])),
          A.row("Wenn niemand live ist", A.seg(`${base}.empty`, [["hide", "Seite überspringen"], ["show", "„Niemand live“"]])),
        ]),
        A.group("Scrollen", [
          A.row("Oben stehen bleiben", sel(`${base}.hold_top`, [[1, "1 s"], [2, "2 s"], [3, "3 s"], [5, "5 s"], [8, "8 s"]])),
          A.row("Tempo runter", sel(`${base}.speed_down`, [[5, "Langsam"], [8, "Normal"], [12, "Zügig"], [20, "Schnell"]]), "Startet und bremst weich"),
          A.row("Unten stehen bleiben", sel(`${base}.hold_bottom`, [[1, "1 s"], [2, "2 s"], [3, "3 s"], [5, "5 s"], [8, "8 s"]])),
          A.row("Tempo hoch", sel(`${base}.speed_up`, [[16, "Wie runter ×2"], [32, "Schnell"], [64, "Sehr schnell"]]), "Wischt zurück zum Anfang"),
          A.row("Ränder weich ausblenden", A.toggle(`${base}.fade`, () => A.render()), "Oben und unten, solange dort noch etwas kommt"),
        ], "Scrollt nur, wenn mehr Kanäle da sind, als auf die Fläche passen – bei Doppelzeile ab 4, beim Zweiteiler ab 3 (auf 64 Pixeln Höhe)."),
        A.group("Stream-Start", [
          A.row("„LIVE!“ einblenden", A.toggle(`${base}.flash`, () => A.render()), "Rotes Band mit „LIVE!“ und dem Kanalnamen, gut 3 Sekunden"),
          A.row("Sofort zeigen", A.toggle(`${base}.interrupt`, () => A.render()), "Springt auf diese Seite, sobald ein überwachter Kanal live geht – für ihre normale Anzeigedauer"),
          A.row("Einblendung testen", btn("Vorschau abspielen", testFlash), "Nur in der Vorschau"),
        ], "Gilt für Kanäle mit „Überwachen“. Twitch meldet neue Streams an Home Assistant mit ein paar Minuten Verzögerung."),
      ];
    },
    summary(p) {
      const list = ((p.options || {}).channels || []).filter((c) => c && c.entity);
      if (!list.length) return "⚠︎ Kanal fehlt";
      const names = list.map((c) => String(c.name || "").trim() || c.entity.split(".").slice(1).join("."));
      return `${list.length === 1 ? "Kanal" : "Kanäle"}: ${names.slice(0, 3).join(", ")}${names.length > 3 ? " …" : ""}`;
    },
    draw,
    i18n: {
      "Stream-Status": "Stream status",
      "Welche Twitch-Kanäle gerade live sind – mit Zuschauern und Streamzeit": "Which Twitch channels are live right now – with viewers and stream time",
      "Stil": "Style", "Aussehen": "Look", "Doppelzeile": "Two-line list", "Zweiteiler": "Split",
      "3 Kanäle pro Bild – Name, darunter Zuschauer und Streamzeit": "3 channels per screen – name, with viewers and stream time below",
      "2 Kanäle pro Bild – großer Name, darunter Zuschauer und Streamzeit": "2 channels per screen – large name, with viewers and stream time below",
      "Beispiel in der Vorschau": "Example in the preview", "Aus": "Off", "An": "On",
      "Zeigt Beispielwerte, damit du das Aussehen einstellen kannst – wird nicht übertragen": "Shows example values so you can set up the look – not uploaded",
      "Kanäle": "Channels", "Twitch-Kanal auswählen": "Choose Twitch channel", "Sensor aus der Twitch-Integration": "Sensor from the Twitch integration",
      "● gerade live": "● live now", "offline": "offline", "noch keine Daten": "no data yet",
      "Kurzname": "Short name", "Optional – sonst der Name aus dem Sensor": "Optional – otherwise the name from the sensor", "z. B. PAPA": "e.g. PAPA",
      "Farbe & Position": "Colour & position", "Kanal": "Channel",
      "Anzeigen": "Show", "Kanal steht in der Liste": "Channel appears in the list",
      "Überwachen": "Watch", "Stream-Start löst „LIVE!“ bzw. „Sofort zeigen“ aus": "Stream start triggers “LIVE!” or “Show immediately”",
      "Entfernen": "Remove", "＋ Kanal hinzufügen": "＋ Add channel",
      "Anzeige": "Display", "Reihenfolge": "Order", "Wie oben": "As above", "Nach Zuschauern": "By viewers",
      "Live-Kanäle stehen immer vor Offline-Kanälen": "Live channels always come before offline channels",
      "Offline-Kanäle": "Offline channels", "Ausblenden": "Hide", "Grau am Ende": "Grey at the end",
      "Wenn niemand live ist": "When nobody is live", "Seite überspringen": "Skip page", "„Niemand live“": "“Nobody live”",
      "Scrollen": "Scrolling", "Oben stehen bleiben": "Pause at the top", "Unten stehen bleiben": "Pause at the bottom",
      "Tempo runter": "Speed down", "Tempo hoch": "Speed up", "Langsam": "Slow", "Normal": "Normal", "Zügig": "Brisk", "Schnell": "Fast",
      "Sehr schnell": "Very fast", "Wie runter ×2": "Twice the speed down",
      "Startet und bremst weich": "Starts and stops smoothly", "Wischt zurück zum Anfang": "Wipes back to the start",
      "Ränder weich ausblenden": "Soft edges", "Oben und unten, solange dort noch etwas kommt": "Top and bottom, while more is coming there",
      "Scrollt nur, wenn mehr Kanäle da sind, als auf die Fläche passen – bei Doppelzeile ab 4, beim Zweiteiler ab 3 (auf 64 Pixeln Höhe).":
        "Only scrolls when there are more channels than fit – from 4 with the two-line list, from 3 with split (at 64 pixels height).",
      "Stream-Start": "Stream start", "„LIVE!“ einblenden": "Show “LIVE!”",
      "Rotes Band mit „LIVE!“ und dem Kanalnamen, gut 3 Sekunden": "Red band with “LIVE!” and the channel name, about 3 seconds",
      "Sofort zeigen": "Show immediately",
      "Springt auf diese Seite, sobald ein überwachter Kanal live geht – für ihre normale Anzeigedauer": "Jumps to this page as soon as a watched channel goes live – for its normal display time",
      "Einblendung testen": "Test the banner", "Vorschau abspielen": "Play in preview", "Nur in der Vorschau": "Preview only",
      "Gilt für Kanäle mit „Überwachen“. Twitch meldet neue Streams an Home Assistant mit ein paar Minuten Verzögerung.":
        "Applies to channels with “Watch”. Twitch reports new streams to Home Assistant with a few minutes' delay.",
      "⚠︎ Kanal fehlt": "⚠︎ Channel missing",
    },
  });
})();
