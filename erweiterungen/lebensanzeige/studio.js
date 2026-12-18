/* Baustein „Lebensanzeige“ – wie alt jemand genau ist, als Familienfoto auf dem Panel.
   Die Zeichnung hier (draw) spiegelt 1:1 den C++-Teil in panel.py (LA_* in RENDER_CPP) – Änderungen immer an beiden Stellen. */
(function () {
  "use strict";
  const MAXP = 8;
  const FIGS = ["baby", "kind", "jugend", "erwachsen", "senior"];
  const FIG_H = [12, 20, 26, 30, 27];
  const HAIRS = ["kurz", "lang", "zoepfe", "dutt", "glatze", "stacheln", "pferd"];
  const LOWS = ["hose", "rock", "kleid"];
  const STYLES = ["foto", "spot", "karte", "liste"];
  const DEF = { skin: "#f0b482", hair: "#5a3720", top: "#2878dc", low: "#323c78", acc: "#ffffff" };
  const GOLD = [255, 200, 40], EYE = [30, 20, 20], MOUTH = [190, 70, 70], GLASS = [150, 150, 160], CANE = [140, 100, 60];
  const WOOD = [70, 50, 30], INNER = [12, 14, 30], LINE = [25, 25, 30];
  const CONF = [[255, 80, 80], [80, 200, 255], [255, 220, 60], [120, 255, 120], [255, 120, 220]];
  // Texte auf dem Panel (Index wie LA_T in panel.py)
  const TXT = {
    de: ["J", "M", "W", "T", "JAHR", "JAHRE", "MONAT", "MONATE", "MON.", "WOCHE", "WOCHEN", "TAG", "TAGE", "HEUTE", "ALLES GUTE!", "ALLES", "GUTE!", "NOCH"],
    en: ["Y", "M", "W", "D", "YEAR", "YEARS", "MONTH", "MONTHS", "MO.", "WEEK", "WEEKS", "DAY", "DAYS", "TODAY", "HAPPY BIRTHDAY!", "HAPPY", "BIRTHDAY!", "IN"],
  };
  const tr = Math.trunc;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad2 = (n) => (n < 10 ? "0" : "") + n;

  // ---------------------------------------------------------------- Datum (wie LA_dfc/LA_cfd)
  const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dim = (y, m) => (m === 2 ? (leap(y) ? 29 : 28) : m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31);
  function dfc(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    const era = tr(y / 400), yoe = y - era * 400;
    const doy = tr((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    const doe = yoe * 365 + tr(yoe / 4) - tr(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function cfd(z) {
    z += 719468;
    const era = tr(z / 146097), doe = z - era * 146097;
    const yoe = tr((doe - tr(doe / 1460) + tr(doe / 36524) - tr(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + tr(yoe / 4) - tr(yoe / 100)), mp = tr((5 * doy + 2) / 153);
    const d = doy - tr((153 * mp + 2) / 5) + 1, m = mp < 10 ? mp + 3 : mp - 9;
    return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d];
  }
  // Alter: J, M, W, T, h/mi (h = -1 ohne Uhrzeit), fut (= Tage bis zur Geburt), bd (Geburtstag heute), bdage
  function age(P, cy, cm, cd, nowmin) {
    const a = { ok: P.y > 0, J: 0, M: 0, W: 0, T: 0, h: -1, mi: 0, fut: 0, bd: 0, bdage: 0 };
    if (!a.ok) return a;
    let y = cy, m = cm, d = cd;
    if (P.tmin >= 0) {
      let dm = nowmin - P.tmin;
      if (dm < 0) { dm += 1440; [y, m, d] = cfd(dfc(cy, cm, cd) - 1); }
      a.h = tr(dm / 60); a.mi = dm % 60;
    }
    const dn = dfc(y, m, d), db = dfc(P.y, P.m, P.d);
    if (dn < db) { a.fut = db - dn; a.h = -1; return a; }
    let mo = (y - P.y) * 12 + (m - P.m);
    if (d < Math.min(P.d, dim(y, m))) mo--;
    const ay = P.y + tr((P.m - 1 + mo) / 12), am = (P.m - 1 + mo) % 12 + 1;
    const D = dn - dfc(ay, am, Math.min(P.d, dim(ay, am)));
    a.J = tr(mo / 12); a.M = mo % 12; a.W = tr(D / 7); a.T = D % 7;
    a.bd = cm === P.m && cy > P.y && (cd === P.d || (P.m === 2 && P.d === 29 && !leap(cy) && cd === 28)) ? 1 : 0;
    a.bdage = cy - P.y;
    return a;
  }

  // ---------------------------------------------------------------- Personen (wie norm() in panel.py)
  function hexOk(v, d, R) { return R.hex(/^#[0-9a-fA-F]{6}$/.test(v || "") ? v : d); }
  function norm(p, R) {
    p = p || {};
    const P = { name: R.asciiText(String(p.name || "")).trim().slice(0, 12), y: 0, m: 0, d: 0, tmin: -1 };
    const md = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(p.date || ""));
    if (md) {
      const y = +md[1], m = +md[2], d = +md[3];
      if (y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= dim(y, m)) Object.assign(P, { y, m, d });
    }
    const mt = /^(\d{2}):(\d{2})$/.exec(String(p.time || ""));
    if (mt && +mt[1] < 24 && +mt[2] < 60) P.tmin = +mt[1] * 60 + +mt[2];
    P.fig = Math.max(0, FIGS.indexOf(p.fig)); if (FIGS.indexOf(p.fig) < 0) P.fig = 3;
    P.hair = Math.max(0, HAIRS.indexOf(p.hair));
    P.low = Math.max(0, LOWS.indexOf(p.low));
    P.fl = (p.glasses ? 1 : 0) | (p.cane ? 2 : 0) | (p.beard ? 4 : 0);
    const sz = parseInt(p.size, 10);
    P.h = clamp(FIG_H[P.fig] + (Number.isFinite(sz) ? clamp(sz, -4, 4) : 0), 8, 34);
    P.row = p.row === "back" ? 0 : p.row === "front" ? 1 : P.fig <= 1 ? 1 : 0;
    P.sk = hexOk(p.c_skin, DEF.skin, R); P.hc = hexOk(p.c_hair, DEF.hair, R); P.tc = hexOk(p.c_top, DEF.top, R);
    P.lc = hexOk(p.c_low, DEF.low, R); P.ac = hexOk(p.accent, DEF.acc, R);
    return P;
  }

  // ---------------------------------------------------------------- Zeichnen (wie RENDER_CPP in panel.py)
  function Ctx(s, o, R, now, lang) {
    const L = TXT[lang === "en" ? "en" : "de"];
    const g = {
      s, L, show: o.show_time !== false,
      wech: clamp(parseInt(o.wechsel, 10) || 6, 2, 60),
      heart: o.heart !== false, party: o.party !== false,
      main: hexOk(o.color, "#ffffff", R), sub: hexOk(o.color2, "#aaaab4", R),
      ts: Math.floor(now.getTime() / 1000),
    };
    const pl = (n, k) => (n === 1 ? L[k] : L[k + 1]);
    g.pl = pl;
    g.sShort = (a) => (!a.ok ? "--" : a.fut ? L[17] : `${a.J}${L[0]} ${a.M}${L[1]}`);
    g.sMid = (a) => (!a.ok ? "" : a.fut ? `${a.fut} ${pl(a.fut, 11)}` : `${a.W}${L[2]} ${a.T}${L[3]}`);
    g.sFull = (a) => (!a.ok ? "--" : a.fut ? `${L[17]} ${a.fut} ${pl(a.fut, 11)}` : `${a.J}${L[0]} ${a.M}${L[1]} ${a.W}${L[2]} ${a.T}${L[3]}`);
    g.sTime = (a) => (g.show && a.ok && !a.fut && a.h >= 0 ? `${pad2(a.h)}:${pad2(a.mi)}` : "");
    g.sBday = (a) => `${L[13]} ${a.bdage} ${pl(a.bdage, 4)}!`;
    return g;
  }
  const dimc = (c, f) => (f >= 255 ? c : [tr(c[0] * f / 255), tr(c[1] * f / 255), tr(c[2] * f / 255)]);

  // Figur: cx/bot in eigenen Koordinaten, F zeichnet mit Faktor k ab (mx, my)
  function fig(g, P, cx, bot, h, f, hat, mx, my, k) {
    const s = g.s;
    const F = (x, y, w, hh, c) => s.FR(mx + x * k, my + y * k, w * k, hh * k, dimc(c, f));
    const hw = P.fig >= 2 ? 7 : P.fig === 1 ? 6 : 5;
    const bw = P.fig >= 2 ? 9 : P.fig === 1 ? 7 : 5;
    const legs = P.fig === 0 ? 2 : Math.max(3, tr(h / 4));
    const body = Math.max(2, h - hw - legs);
    const top = bot - (hw + body + legs) + 1;
    const bx = cx - (bw >> 1), by = top + hw, x0 = cx - (hw >> 1);
    const legc = P.low === 0 ? P.lc : P.sk, skirt = P.low === 2 ? P.tc : P.lc;
    F(bx + 1, bot - legs + 1, 2, legs, legc);
    F(bx + bw - 3, bot - legs + 1, 2, legs, legc);
    F(bx, by, bw, body, P.tc);
    if (P.low > 0) F(bx - 1, bot - legs - 1, bw + 2, 2, skirt);
    F(bx - 1, by + 1, 1, body - 1, P.tc);
    F(bx + bw, by + 1, 1, body - 1, P.tc);
    F(bx - 1, by + body, 1, 1, P.sk);
    F(bx + bw, by + body, 1, 1, P.sk);
    if (P.fl & 2) F(bx + bw + 1, by + 2, 1, bot - by - 1, CANE);
    F(x0, top, hw, hw, P.sk);
    const hc = P.hc;
    switch (P.hair) {
      case 0: F(x0, top, hw, 2, hc); F(x0, top + 2, 1, 1, hc); F(x0 + hw - 1, top + 2, 1, 1, hc); break;
      case 1: F(x0 - 1, top, hw + 2, 2, hc); F(x0 - 1, top + 2, 1, hw, hc); F(x0 + hw, top + 2, 1, hw, hc); break;
      case 2: F(x0, top, hw, 2, hc); F(x0 - 2, top + 1, 2, 3, hc); F(x0 + hw, top + 1, 2, 3, hc); break;
      case 3: F(x0, top, hw, 2, hc); F(cx - 1, top - 2, 3, 2, hc); break;
      case 4: F(x0, top + 1, 1, 3, hc); F(x0 + hw - 1, top + 1, 1, 3, hc); break;
      case 5: F(x0, top, hw, 2, hc); for (let i = 0; i < hw; i += 2) F(x0 + i, top - 1, 1, 1, hc); break;
      default: F(x0, top, hw, 2, hc); F(x0 + hw, top + 1, 1, 1, hc); F(x0 + hw + 1, top + 2, 1, 4, hc); break;
    }
    const ey = top + (P.fig === 0 ? 2 : 3), ex1 = x0 + 1, ex2 = x0 + hw - 2;
    if (P.fl & 1) { F(ex1, ey, 2, 1, GLASS); F(ex2 - 1, ey, 2, 1, GLASS); }
    else { F(ex1, ey, 1, 1, EYE); F(ex2, ey, 1, 1, EYE); }
    if (P.fl & 4) { F(x0, top + hw - 2, hw, 2, hc); F(x0, top + hw - 3, 1, 1, hc); F(x0 + hw - 1, top + hw - 3, 1, 1, hc); }
    F(cx - 1, top + hw - 2, (hw & 1) ? 3 : 2, 1, MOUTH);
    if (hat === 1) {
      F(x0, top - 2, hw, 2, GOLD);
      for (let i = 0; i < hw; i += 3) F(x0 + i, top - 3, 1, 1, GOLD);
      F(x0 + hw - 1, top - 3, 1, 1, GOLD);
      F(cx, top - 2, 1, 1, [230, 40, 60]);
    } else if (hat === 2) {
      const hb = P.hair === 3 ? top - 3 : top - 1;
      F(cx - 2, hb, 5, 1, [80, 200, 255]);
      F(cx - 1, hb - 1, 3, 1, [255, 90, 160]);
      F(cx - 1, hb - 2, 3, 1, [80, 200, 255]);
      F(cx, hb - 3, 1, 1, [255, 90, 160]);
      F(cx, hb - 4, 1, 1, [255, 255, 120]);
    }
    return top;
  }

  // kleiner Kopf (Liste), 7 × 8 Pixel ab (x, y)
  function head(g, P, x, y, crown) {
    const s = g.s, F = s.FR, hc = P.hc;
    F(x, y + 1, 6, 6, P.sk);
    switch (P.hair) {
      case 1: F(x - 1, y + 1, 8, 2, hc); F(x - 1, y + 3, 1, 4, hc); F(x + 6, y + 3, 1, 4, hc); break;
      case 4: F(x, y + 2, 1, 2, hc); F(x + 5, y + 2, 1, 2, hc); break;
      default:
        F(x, y + 1, 6, 2, hc);
        if (P.hair === 2) { F(x - 1, y + 2, 1, 2, hc); F(x + 6, y + 2, 1, 2, hc); }
        if (P.hair === 3) F(x + 2, y, 2, 1, hc);
        if (P.hair === 5) { F(x, y, 1, 1, hc); F(x + 2, y, 1, 1, hc); F(x + 4, y, 1, 1, hc); }
        if (P.hair === 6) F(x + 6, y + 2, 1, 3, hc);
    }
    if (P.fl & 1) F(x + 1, y + 4, 4, 1, GLASS); else { F(x + 1, y + 4, 1, 1, EYE); F(x + 4, y + 4, 1, 1, EYE); }
    if (P.fl & 4) F(x, y + 5, 6, 2, hc);
    F(x + 2, y + 6, 2, 1, MOUTH);
    if (crown) { F(x, y, 1, 1, GOLD); F(x + 2, y, 2, 1, GOLD); F(x + 5, y, 1, 1, GOLD); }
  }

  function heartAt(g, cx, y) {
    const c = [255, 70, 100], F = g.s.FR;
    F(cx - 2, y, 2, 1, c); F(cx + 1, y, 2, 1, c); F(cx - 2, y + 1, 5, 1, c); F(cx - 1, y + 2, 3, 1, c); F(cx, y + 3, 1, 1, c);
  }
  function cake(g, cx, bot) {
    const F = g.s.FR;
    F(cx - 7, bot, 15, 1, [150, 150, 160]);
    F(cx - 6, bot - 5, 13, 5, [200, 120, 70]);
    F(cx - 6, bot - 3, 13, 1, [240, 90, 140]);
    F(cx - 6, bot - 6, 13, 1, [255, 245, 245]);
    F(cx - 5, bot - 5, 1, 1, [255, 245, 245]); F(cx - 2, bot - 5, 1, 1, [255, 245, 245]);
    F(cx + 2, bot - 5, 1, 1, [255, 245, 245]); F(cx + 5, bot - 5, 1, 1, [255, 245, 245]);
    for (let k = -4; k <= 4; k += 4) {
      F(cx + k, bot - 9, 1, 3, [120, 200, 255]);
      F(cx + k, bot - 10, 1, 1, GOLD); F(cx + k, bot - 11, 1, 1, [255, 110, 30]);
    }
  }

  // Gruppenfoto im Rechteck (x0, y0, W, H). sel >= 0: nur diese Person hell. Liefert X-Positionen und Köpfe.
  function photo(g, PP, AA, x0, y0, W, H, sel, party) {
    const n = PP.length, cx = x0 + (W >> 1);
    const back = [], front = [];
    for (let i = 0; i < n; i++) (PP[i].row ? front : back).push(i);
    const nb = back.length, nf = front.length, cake1 = party && n > 0 ? 1 : 0;
    const gb = clamp(tr((W - 6) / Math.max(nb, 1)), 11, 19);
    const gf = clamp(tr((W - 6) / Math.max(nf + cake1, 1)), 10, 17);
    const fb = y0 + H - 1, off = nf + cake1 > 0 && nb > 0 ? (H >= 56 ? 13 : 9) : 0, bb = fb - off;
    let mb = 1, mf = 1;
    for (const i of back) mb = Math.max(mb, PP[i].h);
    for (const i of front) mf = Math.max(mf, PP[i].h);
    let hs = 1000;
    if (nb) hs = Math.min(hs, tr((bb - y0 - 5 + 1) * 1000 / mb));
    if (nf) hs = Math.min(hs, tr((fb - y0 - 5 + 1) * 1000 / mf));
    hs = clamp(hs, 250, 1000);
    const hOf = (i) => Math.max(8, tr(PP[i].h * hs / 1000));
    const X = new Array(n).fill(cx), TOP = new Array(n).fill(y0);
    const anyBd = AA.some((a) => a.bd);
    const hatOf = (i) => (!party ? 0 : AA[i].bd ? 1 : 2);
    const fOf = (i) => (sel < 0 || sel === i ? 255 : 90);
    let topMin = fb;
    const start = cx - ((gb * (nb - 1)) >> 1);
    back.forEach((i, k) => { X[i] = start + k * gb; });
    const slots = nf + cake1, cs = nf >> 1;
    const fstart = cx - ((gf * (slots - 1)) >> 1);
    front.forEach((i, k) => { X[i] = fstart + (cake1 && k >= cs ? k + 1 : k) * gf; });
    for (const i of back) { TOP[i] = fig(g, PP[i], X[i], bb, hOf(i), fOf(i), hatOf(i), 0, 0, 1); topMin = Math.min(topMin, TOP[i]); }
    if (cake1) cake(g, fstart + cs * gf, fb);
    for (const i of front) { TOP[i] = fig(g, PP[i], X[i], fb, hOf(i), fOf(i), hatOf(i), 0, 0, 1); topMin = Math.min(topMin, TOP[i]); }
    if (party && anyBd) {
      const yh = Math.max(4, topMin - 3 - y0);
      let r = (g.ts >>> 1) >>> 0;
      const cnt = tr(W * yh / 22);
      for (let k = 0; k < cnt; k++) {
        r = (Math.imul(r, 1103515245) + 12345) >>> 0; const px = x0 + ((r >>> 16) % W);
        r = (Math.imul(r, 1103515245) + 12345) >>> 0; const py = y0 + ((r >>> 16) % yh);
        r = (Math.imul(r, 1103515245) + 12345) >>> 0;
        g.s.FR(px, py, 1, 1, CONF[(r >>> 16) % 5]);
      }
    } else if (g.heart && nb > 0 && topMin - 7 >= y0) heartAt(g, cx, topMin - 7);
    return { X, TOP };
  }

  // Eintrag mit Name/Daten. fmt 0 = zweizeilig (Name + Zeit / J M W T), 1 = vierzeilig (Name / J M / W T / Zeit)
  function entry(g, P, a, x, y, w, fmt, right, big) {
    const s = g.s, nmQ = big ? 4 : 3;
    const al = right ? 2 : 0, ax = right ? x + w : x;
    if (fmt === 0) {
      const t = g.sTime(a);
      const tw = t ? s.tw(t, 3) : 0;
      s.tx(x, y, nmQ, P.ac, 0, s.fit(P.name, w - tw - 2, nmQ));
      if (t) s.tx(x + w, y + (big ? 1 : 0), 3, dimc(P.ac, 204), 2, t);
      const yy = y + (big ? 9 : 7);
      if (a.bd && g.party) s.tx(x, yy, 3, GOLD, 0, s.fit(g.sBday(a), w, 3));
      else s.tx(x, yy, 3, g.main, 0, s.fit(g.sFull(a), w, 3));
      return;
    }
    s.tx(ax, y, 3, P.ac, al, s.fit(P.name, w, 3));
    if (a.bd && g.party) {
      s.tx(ax, y + 7, 3, GOLD, al, s.fit(g.L[13], w, 3));
      s.tx(ax, y + 14, 3, GOLD, al, s.fit(`${a.bdage} ${g.pl(a.bdage, 4)}`, w, 3));
      s.tx(ax, y + 21, 3, g.main, al, s.fit(g.L[14], w, 3));
      return;
    }
    s.tx(ax, y + 7, 3, g.main, al, s.fit(g.sShort(a), w, 3));
    s.tx(ax, y + 14, 3, g.sub, al, s.fit(g.sMid(a), w, 3));
    const t = g.sTime(a);
    if (t) s.tx(ax, y + 21, 3, dimc(P.ac, 204), al, t);
  }

  // Einträge einer Spalte senkrecht verteilen, bei Platzmangel seitenweise wechseln
  function column(g, PP, AA, list, x, y0, w, H, fmt, right, big) {
    if (!list.length) return;
    const eh = fmt === 0 ? (big ? 16 : 13) : 27;
    const cap = Math.max(1, tr((H + 3) / (eh + 3)));
    const pages = Math.ceil(list.length / cap), pg = tr(g.ts / g.wech) % pages;
    const part = list.slice(pg * cap, pg * cap + cap), k = part.length;
    part.forEach((i, j) => {
      const y = k > 1 ? y0 + tr(j * (H - eh) / (k - 1)) : y0;
      entry(g, PP[i], AA[i], x, y, w, fmt, right, big);
    });
  }

  function styleFoto(g, PP, AA, W, H) {
    const s = g.s, n = PP.length;
    let nb = 0;
    for (const P of PP) if (!P.row) nb++;
    const party = g.party && AA.some((a) => a.bd);
    const need = Math.max(nb * 15, (n - nb + (party ? 1 : 0)) * 14) + 6;
    const side = tr((W - need) / 2) - 2;
    if (side >= 30) {
      const pw = W - 2 * (side + 2);
      const { X } = photo(g, PP, AA, side + 2, 0, pw, H, -1, party);
      // links die linke Hälfte des Fotos, rechts die rechte – je Spalte erst hintere, dann vordere Reihe
      const byX = [...PP.keys()].sort((a, b) => X[a] - X[b] || a - b), nl = (n + 1) >> 1;
      const inCol = (a, b) => PP[a].row - PP[b].row || X[a] - X[b] || a - b;
      const L = byX.slice(0, nl).sort(inCol), Rr = byX.slice(nl).sort(inCol);
      const fmt = side >= 52 ? 0 : 1, big = side >= 78;
      column(g, PP, AA, L, 1, 1, side, H - 2, fmt, false, big);
      column(g, PP, AA, Rr, W - side - 1, 1, side, H - 2, fmt, fmt === 1, big);
      return;
    }
    if (H >= 96) {
      const ph = H >> 1;
      photo(g, PP, AA, 0, 0, W, ph - 2, -1, party);
      s.FR(4, ph, W - 8, 1, [60, 45, 35]);
      const cols = W >= 112 ? 2 : 1, cw = tr((W - 2) / cols) - 3;
      const fmt = cw >= 52 ? 0 : 1, per = Math.ceil(n / cols);
      for (let c = 0; c < cols; c++) {
        const list = [...PP.keys()].slice(c * per, c * per + per);
        column(g, PP, AA, list, 2 + c * (cw + 4), ph + 3, cw, H - ph - 4, fmt, false, false);
      }
      return;
    }
    styleSpot(g, PP, AA, W, H, 16);
  }

  // Gruppenfoto + Infoleiste für eine Person (wechselt). bar = Höhe der Leiste
  function styleSpot(g, PP, AA, W, H, bar) {
    const s = g.s, n = PP.length, L = g.L;
    const party = g.party && AA.some((a) => a.bd);
    const cand = [];
    for (let i = 0; i < n; i++) if (!party || AA[i].bd) cand.push(i);
    const sel = cand[tr(g.ts / g.wech) % cand.length];
    const P = PP[sel], a = AA[sel];
    const { X, TOP } = photo(g, PP, AA, 0, 0, W, H - bar - 1, sel, party);
    const ar = TOP[sel] - (party ? 6 : 1) - 4;
    if (ar >= 0 && n > 1) { s.FR(X[sel] - 2, ar, 5, 1, [255, 220, 80]); s.FR(X[sel] - 1, ar + 1, 3, 1, [255, 220, 80]); s.FR(X[sel], ar + 2, 1, 1, [255, 220, 80]); }
    const yb = H - bar;
    s.FR(0, yb, W, 1, dimc(P.ac, 150));
    const t = g.sTime(a), tw = t ? s.tw(t, 3) : 0;
    if (bar < 20) {
      s.tx(1, yb + 2, 3, P.ac, 0, s.fit(P.name, W - tw - 3, 3));
      if (t) s.tx(W - 1, yb + 2, 3, dimc(P.ac, 204), 2, t);
      if (a.bd && party) s.tx(1, yb + 9, 3, GOLD, 0, s.fit(g.sBday(a), W - 2, 3));
      else s.tx(1, yb + 9, 3, g.main, 0, s.fit(g.sFull(a), W - 2, 3));
      return;
    }
    s.tx(2, yb + 3, 4, P.ac, 0, s.fit(P.name, W - tw - 6, 4));
    if (t) s.tx(W - 2, yb + 4, 3, dimc(P.ac, 204), 2, t);
    let l1, l2, c1 = g.main, c2 = g.sub;
    if (!a.ok) { l1 = "--"; l2 = ""; }
    else if (a.bd && party) { l1 = g.sBday(a); l2 = L[14]; c1 = GOLD; c2 = g.main; }
    else if (a.fut) { l1 = g.sFull(a); l2 = ""; }
    else {
      const room = W - 4;
      l1 = `${a.J} ${g.pl(a.J, 4)} ${a.M} ${g.pl(a.M, 6)}`;
      if (s.tw(l1, 3) > room) l1 = `${a.J} ${g.pl(a.J, 4)} ${a.M} ${L[8]}`;
      if (s.tw(l1, 3) > room) l1 = g.sShort(a);
      l2 = `${a.W} ${g.pl(a.W, 9)} ${a.T} ${g.pl(a.T, 11)}`;
      if (s.tw(l2, 3) > room) l2 = g.sMid(a);
    }
    s.tx(2, yb + 12, 3, c1, 0, s.fit(l1, W - 4, 3));
    s.tx(2, yb + 20, 3, c2, 0, s.fit(l2, W - 4, 3));
    if (cand.length > 1 && cand.length * 2 + 2 < W) {
      for (let k = 0; k < cand.length; k++) s.FR(W - 2 - (cand.length - 1 - k) * 2, H - 1, 1, 1, cand[k] === sel ? [255, 220, 80] : [60, 60, 60]);
    }
  }

  // Porträt-Karten: so viele, wie nebeneinander/übereinander passen (je ca. 128 × 64)
  function styleKarte(g, PP, AA, W, H) {
    const s = g.s, n = PP.length, L = g.L;
    const party = g.party && AA.some((a) => a.bd);
    const cols = Math.max(1, tr(W / 128)), rows = Math.max(1, tr(H / 64)), per = cols * rows;
    const cand = [];
    for (let i = 0; i < n; i++) if (!party || AA[i].bd) cand.push(i);
    const pages = Math.ceil(cand.length / per), pg = tr(g.ts / g.wech) % pages;
    const cw = tr(W / cols), ch = tr(H / rows);
    for (let k = 0; k < per; k++) {
      const idx = pg * per + k;
      if (idx >= cand.length) break;
      const i = cand[idx], P = PP[i], a = AA[i];
      const ox = (k % cols) * cw, oy = tr(k / cols) * ch;
      const fw = cw >= 120 ? 40 : 24, fh = ch - 4;
      s.FR(ox + 2, oy + 2, fw, fh, WOOD);
      s.FR(ox + 4, oy + 4, fw - 4, fh - 4, INNER);
      const hat = !party ? 0 : a.bd ? 1 : 2;
      const k2 = fw >= 40 && fh >= 40 ? 2 : 1;
      const room = tr((fh - 4 - 6) / k2);
      const h = Math.max(8, Math.min(P.h, room));
      if (k2 === 2) fig(g, P, 0, 0, h, 255, hat, ox + 2 + (fw >> 1), oy + fh - 1, 2);
      else fig(g, P, ox + 2 + (fw >> 1), oy + fh - 1, h, 255, hat, 0, 0, 1);
      const tx0 = ox + fw + 6, room2 = cw - fw - 8;
      const nq = s.tw(P.name, 4) <= room2 ? 4 : 3;
      s.tx(tx0, oy + 2, nq, P.ac, 0, s.fit(P.name, room2, nq));
      const st = Math.max(6, Math.min(8, tr((ch - 18) / 5)));
      let y = oy + 12;
      if (!a.ok) { s.tx(tx0, y, 3, g.main, 0, "--"); continue; }
      if (a.bd && party) {
        s.tx(tx0, y, 3, GOLD, 0, s.fit(L[13], room2, 3));
        s.tx(tx0, y + st, 3, GOLD, 0, s.fit(`${a.bdage} ${g.pl(a.bdage, 4)}`, room2, 3));
        s.tx(tx0, y + 2 * st, 3, g.main, 0, s.fit(L[15], room2, 3));
        s.tx(tx0, y + 3 * st, 3, g.main, 0, s.fit(L[16], room2, 3));
        continue;
      }
      if (a.fut) {
        s.tx(tx0, y, 3, g.main, 0, s.fit(L[17], room2, 3));
        s.tx(tx0, y + st, 3, g.main, 0, s.fit(`${a.fut} ${g.pl(a.fut, 11)}`, room2, 3));
        continue;
      }
      const V = [a.J, a.M, a.W, a.T], K = [4, 6, 9, 11];
      let nw = 0;
      for (const v of V) nw = Math.max(nw, s.tw(String(v), 3));
      for (let r = 0; r < 4; r++) {
        s.tx(tx0 + nw, y, 3, g.main, 2, String(V[r]));
        s.tx(tx0 + nw + 2, y, 3, g.sub, 0, s.fit(g.pl(V[r], K[r]), room2 - nw - 2, 3));
        y += st;
      }
      const t = g.sTime(a);
      if (t) {
        const tq = s.tw(t, 4) <= room2 && y + 9 <= oy + ch ? 4 : 3;
        s.tx(tx0, y + 2, tq, P.ac, 0, t);
      }
    }
    if (pages > 1 && pages * 2 + 2 < W) {
      for (let k = 0; k < pages; k++) s.FR(W - 2 - (pages - 1 - k) * 2, H - 1, 1, 1, k === pg ? [255, 220, 80] : [60, 60, 60]);
    }
  }

  // Kompakt-Liste mit kleinen Köpfen
  function styleListe(g, PP, AA, W, H) {
    const s = g.s, n = PP.length;
    const party = g.party && AA.some((a) => a.bd);
    const cols = Math.max(1, tr(W / 128)), cw = tr(W / cols);
    const two = cw < 112, rh = two ? 15 : 10;
    const rowsPer = Math.max(1, tr((H + 2) / rh)), cap = cols * rowsPer;
    const pages = Math.ceil(n / cap), pg = tr(g.ts / g.wech) % pages;
    const first = pg * cap, k = Math.min(cap, n - first);
    const used = Math.min(rowsPer, Math.ceil(k / cols));
    const y0 = Math.max(0, tr((H - used * rh + (two ? 0 : 2)) / 2));
    let nmw = 0;
    for (let j = 0; j < k; j++) nmw = Math.max(nmw, s.tw(PP[first + j].name, 3));
    nmw = Math.min(nmw, 36);
    for (let j = 0; j < k; j++) {
      const i = first + j, P = PP[i], a = AA[i];
      const c = tr(j / used), r = j % used;
      const x = c * cw, y = y0 + r * rh;
      const bd = party && a.bd;
      head(g, P, x + 2, y, bd);
      const t = g.sTime(a), tw = t ? s.tw(t, 3) : 0;
      const data = bd ? g.sBday(a) : g.sFull(a), dc = bd ? GOLD : g.main;
      if (two) {
        s.tx(x + 11, y + 1, 3, P.ac, 0, s.fit(P.name, cw - 13 - tw, 3));
        if (t) s.tx(x + cw - 1, y + 1, 3, dimc(P.ac, 204), 2, t);
        s.tx(x + 11, y + 8, 3, dc, 0, s.fit(data, cw - 12, 3));
      } else {
        s.tx(x + 11, y + 1, 3, P.ac, 0, s.fit(P.name, nmw, 3));
        const dx = x + 11 + nmw + 3;
        s.tx(dx, y + 1, 3, dc, 0, s.fit(data, cw - (dx - x) - tw - 2, 3));
        if (t) s.tx(x + cw - 1, y + 1, 3, dimc(P.ac, 204), 2, t);
        if (r < used - 1) s.FR(x + 11, y + 8, cw - 13, 1, LINE);
      }
    }
    if (pages > 1 && pages * 2 + 2 < W) {
      for (let q = 0; q < pages; q++) s.FR(W - 2 - (pages - 1 - q) * 2, H - 1, 1, 1, q === pg ? [255, 220, 80] : [60, 60, 60]);
    }
  }

  function render(s, o, R, now, lang, demo) {
    const g = Ctx(s, o, R, now, lang);
    const PP = (Array.isArray(o.people) ? o.people : []).slice(0, MAXP).map((p) => norm(p, R));
    const W = s.DW, H = s.DH;
    if (!PP.length) { s.tx(W >> 1, (H >> 1) - 3, 3, [142, 142, 147], 1, lang === "en" ? "NO PEOPLE" : "KEINE PERSONEN"); return; }
    const cy = now.getFullYear(), cm = now.getMonth() + 1, cd = now.getDate(), nm = now.getHours() * 60 + now.getMinutes();
    const AA = PP.map((P) => age(P, cy, cm, cd, nm));
    if (demo && AA[0].ok && !AA[0].fut) Object.assign(AA[0], { bd: 1, bdage: Math.max(1, AA[0].J) });
    const st = Math.max(0, STYLES.indexOf(o.style));
    if (st === 0) styleFoto(g, PP, AA, W, H);
    else if (st === 1) styleSpot(g, PP, AA, W, H, H >= 56 ? 28 : 16);
    else if (st === 2) styleKarte(g, PP, AA, W, H);
    else styleListe(g, PP, AA, W, H);
  }

  // ---------------------------------------------------------------- Editor
  const PRESETS = {
    "Papa": { fig: "erwachsen", hair: "kurz", low: "hose", c_hair: "#5a3720", c_top: "#2878dc", c_low: "#323c5a", accent: "#5aa0ff" },
    "Mama": { fig: "erwachsen", size: -2, hair: "lang", low: "hose", c_hair: "#c88228", c_top: "#e63c50", c_low: "#32326e", accent: "#ff6e78" },
    "Sohn": { fig: "kind", hair: "kurz", low: "hose", c_hair: "#462814", c_top: "#28be78", c_low: "#283c78", accent: "#50e6a0" },
    "Tochter": { fig: "kind", size: -3, hair: "zoepfe", low: "rock", c_hair: "#e6be3c", c_top: "#f078c8", c_low: "#963ca0", accent: "#ff96e6" },
    "Jugendlicher": { fig: "jugend", hair: "stacheln", low: "hose", c_hair: "#2d1e14", c_top: "#3c3c46", c_low: "#28327d", accent: "#64d2ff" },
    "Jugendliche": { fig: "jugend", size: -1, hair: "pferd", low: "hose", c_hair: "#82461e", c_top: "#bf5af2", c_low: "#1e1e3c", accent: "#d7a0ff" },
    "Oma": { fig: "senior", size: -2, hair: "dutt", low: "rock", glasses: true, c_hair: "#d7d7e1", c_top: "#aa5a8c", c_low: "#463c5a", accent: "#e682be" },
    "Opa": { fig: "senior", hair: "glatze", low: "hose", glasses: true, cane: true, c_hair: "#c8c8cd", c_top: "#5a825a", c_low: "#5a4b3c", accent: "#78c878" },
    "Baby": { fig: "baby", hair: "kurz", low: "hose", c_hair: "#e6c88c", c_top: "#ffdc64", c_low: "#ffdc64", accent: "#ffd60a" },
  };
  const PRESET_EN = { "Papa": "Dad", "Mama": "Mum", "Sohn": "Son", "Tochter": "Daughter", "Jugendlicher": "Teen boy", "Jugendliche": "Teen girl", "Oma": "Grandma", "Opa": "Grandpa", "Baby": "Baby" };
  const FIG_L = [["baby", "Baby"], ["kind", "Kind"], ["jugend", "Jugendliche/r · junge/r Erwachsene/r"], ["erwachsen", "Erwachsene/r"], ["senior", "Senior/in"]];
  const HAIR_L = [["kurz", "Kurz"], ["lang", "Lang"], ["zoepfe", "Zöpfe"], ["dutt", "Dutt"], ["glatze", "Halbglatze"], ["stacheln", "Stacheln"], ["pferd", "Pferdeschwanz"]];
  const LOW_L = [["hose", "Hose"], ["rock", "Rock"], ["kleid", "Kleid"]];
  const ROW_L = [["auto", "Automatisch"], ["back", "Hinten"], ["front", "Vorne"]];
  const STYLE_L = [["foto", "Familienfoto", "Eltern hinten, Kinder vorne, Daten daneben"], ["spot", "Scheinwerfer", "Alle im Bild, eine Person hell mit Daten"],
    ["karte", "Porträt-Karte", "Eine Person groß im Bilderrahmen"], ["liste", "Kompakt-Liste", "Alle untereinander mit kleinem Kopf"]];
  const SIZE_L = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((v) => [String(v), v === 0 ? "normal" : v > 0 ? `+${v}` : String(v)]);

  // Nur Studio-Vorschau (wird nie übertragen): erste Person hat „heute“ Geburtstag; aufgeklappte Personen
  let DEMO_BD = false;
  const OPEN = new WeakSet();
  function pixCanvas(buf, W, H, k, fill) {
    const c = document.createElement("canvas");
    c.width = W * k; c.height = H * k;
    Object.assign(c.style, fill ? { width: "100%", height: "auto", aspectRatio: `${W} / ${H}` } : { width: `${W * k}px`, height: `${H * k}px` },
      { background: "#050506", borderRadius: "6px", imageRendering: "pixelated", display: "block" });
    const x = c.getContext("2d");
    x.fillStyle = "#050506"; x.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) {
      const o = (y * W + i) * 3;
      if (!(buf[o] | buf[o + 1] | buf[o + 2])) continue;
      x.fillStyle = `rgb(${buf[o]},${buf[o + 1]},${buf[o + 2]})`;
      x.fillRect(i * k, y * k, Math.max(1, k - (k > 2 ? 1 : 0)), Math.max(1, k - (k > 2 ? 1 : 0)));
    }
    return c;
  }
  function thumb(A, o, style, W, H, maxW) {
    try {
      const S = A.S, page = { id: "la_thumb_" + style, type: "lebensanzeige", options: Object.assign({}, o, { style }) };
      const f = S.R.renderFrame(W, H, [{ page, area: { x: 0, y: 0, w: W, h: H } }], { now: new Date(), lang: S.draft.settings.panel_lang, states: {}, geom: null });
      return pixCanvas(f.buf, W, H, Math.max(2, Math.min(4, Math.ceil(maxW / W))), true);
    } catch (e) { return A.el("div", { style: { color: "#888", fontSize: "12px" } }, "Vorschau nicht möglich"); }
  }
  function figThumb(A, p) {
    try {
      const R = { hex: (c) => { const h = /^#?([0-9a-f]{6})$/i.exec(c || "") ? c.replace("#", "") : "ffffff"; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; },
        asciiText: (t) => t };
      const W = 20, H = 40, buf = new Uint8Array(W * H * 3);
      const s = { FR(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = (Y * W + X) * 3; buf[q] = c[0]; buf[q + 1] = c[1]; buf[q + 2] = c[2]; } } };
      const P = norm(p, R);
      fig({ s }, P, 10, 38, P.h, 255, 0, 0, 0, 1);
      return pixCanvas(buf, W, H, 3);
    } catch (e) { return null; }
  }

  function groups(base, area, ctx, A) {
    const o = A.getPath(A.S.draft, base) || {};
    const people = Array.isArray(o.people) ? o.people : (o.people = []);
    const W = (area && area.w) || 128, H = (area && area.h) || 64;
    const setP = (i, k, v, full) => A.change(`${base}.people.${i}.${k}`, v, full);
    const cur = STYLES.includes(o.style) ? o.style : "foto";
    // Stil-Übersicht: echte Vorschau jedes Stils mit deinen Personen
    const tiles = A.el("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "10px", padding: "10px" } },
      STYLE_L.map(([v, t, sub]) => A.el("button", {
        style: { textAlign: "left", padding: "8px", borderRadius: "10px", cursor: "pointer", background: "transparent", color: "inherit",
          border: v === cur ? "2px solid var(--accent, #0a84ff)" : "2px solid rgba(128,128,128,.25)" },
        onclick: () => A.change(`${base}.style`, v, true) },
        thumb(A, o, v, W, H, 190),
        A.el("div", { style: { fontWeight: "600", marginTop: "6px" } }, (v === cur ? "✓ " : "") + t),
        A.el("small", { style: { opacity: ".7" } }, sub))));
    const out = [
      A.group("Stil", [tiles], "Die Vorschau zeigt jeden Stil mit deinen Personen und in deiner Panelgröße. Das Familienfoto ordnet sich je nach Breite selbst an: Daten links und rechts, darunter oder in einer Leiste, die durchwechselt."),
    ];
    // Personen
    people.forEach((p, i) => {
      const move = (d) => { const j = i + d; if (j < 0 || j >= people.length) return; [people[i], people[j]] = [people[j], people[i]]; A.change(`${base}.people`, people, true); };
      const head1 = A.el("div", { class: "row" },
        A.el("div", { style: { display: "flex", gap: "12px", alignItems: "center", flex: "1" } },
          figThumb(A, p),
          A.el("div", { style: { flex: "1" } },
            A.el("input", { class: "field", style: { width: "100%", fontWeight: "600" }, placeholder: "Name, z. B. Lisa", value: p.name || "", maxlength: 12,
              oninput: (e) => setP(i, "name", e.target.value) }),
            A.el("small", { style: { opacity: ".7" } }, "So steht es auf dem Panel – Mama, Papa oder einfach der Name"))),
        A.el("button", { class: "iconbtn", title: "Nach oben", disabled: i === 0, onclick: () => move(-1) }, "↑"),
        A.el("button", { class: "iconbtn", title: "Nach unten", disabled: i === people.length - 1, onclick: () => move(1) }, "↓"),
        A.el("button", { class: "iconbtn", title: "Entfernen", onclick: () => { people.splice(i, 1); A.change(`${base}.people`, people, true); } }, "✕"));
      const sel = (k, opts) => A.selectField(`${base}.people.${i}.${k}`, opts);
      const col = (k, d) => A.el("label", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", fontSize: "11px", gap: "2px", marginLeft: "8px" } },
        A.el("input", { type: "color", value: /^#[0-9a-fA-F]{6}$/.test(p[k] || "") ? p[k] : d, oninput: (e) => setP(i, k, e.target.value) }),
        { c_skin: "Haut", c_hair: "Haare", c_top: "Oberteil", c_low: "Hose/Rock", accent: "Name" }[k]);
      const tg = (k) => A.toggle(`${base}.people.${i}.${k}`, () => A.render());
      const open = OPEN.has(p);
      const look = A.el("button", { class: "row pick", style: { color: "var(--accent)" },
        onclick: () => { if (open) OPEN.delete(p); else OPEN.add(p); A.render(); } }, open ? "▴ Aussehen zuklappen" : "▾ Aussehen anpassen – Figur, Frisur, Kleidung, Farben");
      out.push(A.group(i === 0 ? "Personen" : null, [
        head1,
        A.row("Geburtstag", A.el("input", { class: "field", type: "date", value: p.date || "", min: "1900-01-01", max: "2100-12-31",
          onchange: (e) => setP(i, "date", e.target.value) }), p.date ? null : "⚠︎ Ohne Datum steht „--“ da"),
        A.row("Uhrzeit der Geburt", A.el("div", { style: { display: "flex", gap: "6px" } },
          A.el("input", { class: "field", type: "time", value: p.time || "", onchange: (e) => setP(i, "time", e.target.value) }),
          p.time ? A.el("button", { class: "iconbtn", title: "Uhrzeit löschen", onclick: () => setP(i, "time", "", true) }, "✕") : null),
          "Optional – dann auch Stunden und Minuten"),
        look,
        ...(open ? [
          A.row("Figur", sel("fig", FIG_L)),
          A.row("Größe", sel("size", SIZE_L), "Feinschliff in Pixeln"),
          A.row("Platz im Foto", A.seg(`${base}.people.${i}.row`, ROW_L), "Automatisch: Babys und Kinder vorne, alle anderen hinten"),
          A.row("Frisur", sel("hair", HAIR_L)),
          A.row("Unten", A.seg(`${base}.people.${i}.low`, LOW_L)),
          A.row("Brille", tg("glasses")),
          A.row("Bart", tg("beard")),
          A.row("Gehstock", tg("cane")),
          A.row("Farben", A.el("div", { style: { display: "flex", flexWrap: "wrap" } },
            col("c_skin", DEF.skin), col("c_hair", DEF.hair), col("c_top", DEF.top), col("c_low", DEF.low), col("accent", DEF.acc))),
        ] : []),
      ]));
    });
    if (people.length < MAXP) {
      out.push(A.group(people.length ? null : "Personen", [
        A.el("div", { class: "row", style: { flexDirection: "column", alignItems: "stretch", gap: "8px" } },
          A.el("div", { class: "label" }, "Person hinzufügen", A.el("small", {}, `Bis zu ${MAXP} Personen. Name, Aussehen und Farben kannst du danach frei ändern.`)),
          A.el("div", { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
            Object.keys(PRESETS).map((k) => A.el("button", { class: "btn", onclick: () => {
              const en = A.S.draft.settings.panel_lang === "en";
              const np = Object.assign({ name: en ? PRESET_EN[k] : k, date: "", time: "", row: "auto", size: "0", glasses: false, cane: false, beard: false, c_skin: DEF.skin }, PRESETS[k], { size: String(PRESETS[k].size || 0) });
              people.push(np); OPEN.add(np);
              A.change(`${base}.people`, people, true);
            } }, "＋ " + k)))),
      ]));
    }
    out.push(A.group("Anzeige", [
      A.row("Stunden & Minuten zeigen", A.toggle(`${base}.show_time`, () => A.render()), "Nur bei Personen mit Geburts-Uhrzeit"),
      A.row("Wechsel alle", A.selectField(`${base}.wechsel`, [3, 4, 5, 6, 8, 10, 15, 20, 30].map((v) => [String(v), `${v} s`])), "Scheinwerfer, Karten und Seiten, wenn nicht alle auf einmal passen"),
      A.row("Herz über den Eltern", A.toggle(`${base}.heart`, () => A.render()), "Familienfoto und Scheinwerfer"),
      A.row("Textfarbe", A.colorField(`${base}.color`)),
      A.row("Nebenfarbe", A.colorField(`${base}.color2`), "Wochen und Tage, Einheiten"),
    ]));
    out.push(A.group("Geburtstag", [
      A.row("Geburtstags-Party", A.toggle(`${base}.party`, () => A.render()), "Krone für das Geburtstagskind, Partyhüte für alle anderen, Kuchen und Konfetti"),
      A.row("Am Geburtstag", A.seg(`${base}.bday_mode`, [["normal", "Normal in der Reihe"], ["jump", "Immer wieder zeigen"]]), "„Immer wieder“: springt den ganzen Tag regelmäßig auf diese Seite"),
      o.bday_mode === "jump" ? A.row("Alle", A.selectField(`${base}.bday_every`, [5, 10, 15, 30, 60].map((v) => [String(v), `${v} min`]))) : null,
      A.row("Nur am Geburtstag zeigen", A.toggle(`${base}.only_bday`), "Sonst ist die Seite ausgeblendet"),
      A.row("Geburtstag in der Vorschau", A.el("label", { class: "switch" },
        A.el("input", { type: "checkbox", checked: DEMO_BD, onchange: (e) => { DEMO_BD = e.target.checked; A.render(); } }), A.el("span")),
        "Die erste Person hat in der Vorschau heute Geburtstag – nur zum Anschauen, wird nicht übertragen"),
    ].filter(Boolean)));
    return out;
  }

  function summary(p) {
    const o = p.options || {}, n = (o.people || []).length;
    const st = (STYLE_L.find((x) => x[0] === o.style) || STYLE_L[0])[1];
    return n ? `${st} · ${(o.people || []).map((x) => x.name || "?").join(", ")}` : "⚠︎ Noch keine Personen";
  }

  const api = { render, norm, age, fig, TXT, STYLES, FIGS, HAIRS, LOWS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof PixelPanelExt === "undefined") return;
  PixelPanelExt.register({
    type: "lebensanzeige",
    meta: { title: "Lebensanzeige", color: "#ff6482",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="6" r="2.5"/><circle cx="16.5" cy="7.5" r="2"/><path d="M4 20v-5a4 4 0 0 1 8 0v5"/><path d="M13 20v-4a3.5 3.5 0 0 1 7 0v4"/></svg>',
      sub: "Wie alt deine Familie genau ist – Jahre, Monate, Wochen, Tage und Stunden, als Familienfoto" },
    groups, summary,
    draw(s, o, ctx, R) { render(s, o, R, (ctx && ctx.now) || new Date(), R.lang(), DEMO_BD); },
    i18n: {
      "Lebensanzeige": "Life counter", "Wie alt deine Familie genau ist – Jahre, Monate, Wochen, Tage und Stunden, als Familienfoto": "How old your family is exactly – years, months, weeks, days and hours, as a family photo",
      "Stil": "Style", "Personen": "People", "Anzeige": "Display", "Geburtstag": "Birthday", "Familienfoto": "Family photo", "Scheinwerfer": "Spotlight", "Porträt-Karte": "Portrait card", "Kompakt-Liste": "Compact list",
      "Eltern hinten, Kinder vorne, Daten daneben": "Parents at the back, kids in front, data beside them", "Alle im Bild, eine Person hell mit Daten": "Everyone in the picture, one person highlighted with data",
      "Eine Person groß im Bilderrahmen": "One person large in a picture frame", "Alle untereinander mit kleinem Kopf": "Everyone listed with a small head",
      "Die Vorschau zeigt jeden Stil mit deinen Personen und in deiner Panelgröße. Das Familienfoto ordnet sich je nach Breite selbst an: Daten links und rechts, darunter oder in einer Leiste, die durchwechselt.": "The preview shows every style with your people at your panel size. The family photo arranges itself by width: data left and right, below, or in a bar that cycles through.",
      "Name, z. B. Lisa": "Name, e.g. Lisa", "So steht es auf dem Panel – Mama, Papa oder einfach der Name": "Shown like this on the panel – Mum, Dad or simply the name",
      "Nach oben": "Move up", "Nach unten": "Move down", "Entfernen": "Remove", "⚠︎ Ohne Datum steht „--“ da": "⚠︎ Without a date it shows “--”",
      "Uhrzeit der Geburt": "Time of birth", "Uhrzeit löschen": "Clear time", "Optional – dann auch Stunden und Minuten": "Optional – then hours and minutes too",
      "Figur": "Figure", "Größe": "Size", "Feinschliff in Pixeln": "Fine-tune in pixels", "normal": "normal", "Platz im Foto": "Place in the photo",
      "Automatisch": "Automatic", "Hinten": "Back", "Vorne": "Front", "Automatisch: Babys und Kinder vorne, alle anderen hinten": "Automatic: babies and kids in front, everyone else at the back",
      "Frisur": "Hair", "Kurz": "Short", "Lang": "Long", "Zöpfe": "Pigtails", "Dutt": "Bun", "Halbglatze": "Balding", "Stacheln": "Spiky", "Pferdeschwanz": "Ponytail",
      "Unten": "Bottom", "Hose": "Trousers", "Rock": "Skirt", "Kleid": "Dress", "Brille": "Glasses", "Bart": "Beard", "Gehstock": "Walking stick", "Farben": "Colours",
      "Haut": "Skin", "Haare": "Hair", "Oberteil": "Top", "Hose/Rock": "Bottom", "Name": "Name",
      "Kind": "Child", "Jugendliche/r · junge/r Erwachsene/r": "Teen · young adult", "Erwachsene/r": "Adult", "Senior/in": "Senior",
      "Person hinzufügen": "Add person", "Bis zu 8 Personen. Name, Aussehen und Farben kannst du danach frei ändern.": "Up to 8 people. You can change name, look and colours afterwards.",
      "Stunden & Minuten zeigen": "Show hours & minutes", "Nur bei Personen mit Geburts-Uhrzeit": "Only for people with a time of birth",
      "Wechsel alle": "Switch every", "Scheinwerfer, Karten und Seiten, wenn nicht alle auf einmal passen": "Spotlight, cards and pages when not everyone fits at once",
      "Herz über den Eltern": "Heart above the parents", "Familienfoto und Scheinwerfer": "Family photo and spotlight", "Textfarbe": "Text colour", "Nebenfarbe": "Second colour",
      "Wochen und Tage, Einheiten": "Weeks and days, units", "Geburtstags-Party": "Birthday party",
      "Krone für das Geburtstagskind, Partyhüte für alle anderen, Kuchen und Konfetti": "Crown for the birthday person, party hats for everyone else, cake and confetti",
      "Am Geburtstag": "On the birthday", "Normal in der Reihe": "Normal rotation", "Immer wieder zeigen": "Show again and again",
      "„Immer wieder“: springt den ganzen Tag regelmäßig auf diese Seite": "“Again and again”: jumps to this page regularly all day", "Alle": "Every",
      "Nur am Geburtstag zeigen": "Only show on birthdays", "Sonst ist die Seite ausgeblendet": "Otherwise the page is hidden",
      "Geburtstag in der Vorschau": "Birthday in the preview",
      "Die erste Person hat in der Vorschau heute Geburtstag – nur zum Anschauen, wird nicht übertragen": "The first person has their birthday today in the preview – just to look, never transferred",
      "▴ Aussehen zuklappen": "▴ Hide look", "▾ Aussehen anpassen – Figur, Frisur, Kleidung, Farben": "▾ Customise look – figure, hair, clothes, colours",
      "Vorschau nicht möglich": "Preview not possible", "⚠︎ Noch keine Personen": "⚠︎ No people yet",
      "＋ Papa": "＋ Dad", "＋ Mama": "＋ Mum", "＋ Sohn": "＋ Son", "＋ Tochter": "＋ Daughter", "＋ Jugendlicher": "＋ Teen boy", "＋ Jugendliche": "＋ Teen girl", "＋ Oma": "＋ Grandma", "＋ Opa": "＋ Grandpa", "＋ Baby": "＋ Baby",
    },
  });
})();
