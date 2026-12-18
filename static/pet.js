/* Haustier (Katze / Hund) für die Studio-Vorschau – gleiche Logik wie pet_cpp in yaml_gen.py.
   Läuft unten über das ganze Panel, bleibt stehen und schaut sich um, schaut dich manchmal mit Herz an,
   springt auf den GEFÜLLTEN Teil des breitesten Balkens (der graue Teil existiert für das Tier nicht).
   Liegt der Balken so tief, dass unten kein Platz ist, weicht es dem gefüllten Teil aus oder springt hinauf.
   Endet ein Timer, freut es sich höchstens 5 s. Easter Egg: etwa alle 5 min ein Häufchen in einer Ecke (1 min). */
(function (root) {
  "use strict";
  const SPRITES = {
    cat: { a: ["......X.X", "X.....XXX", "X.....XEX", ".XXXXXXXX", ".XXXXXXX.", ".X.X.X.X."],
           b: ["......X.X", "X.....XXX", "X.....XEX", ".XXXXXXXX", ".XXXXXXX.", "X.X.X.X.."],
           f: ["......X.X", "X.....XXX", "X.....EXE", ".XXXXXXXX", ".XXXXXXX.", ".X.X.X.X."],
           c: { X: [232, 134, 42], E: [124, 252, 106] } },
    dog: { a: ["......DXX.", "X.....DXEX", ".X....XXXX", ".XXXXXXX..", ".XXXXXXX..", ".X.X.X.X.."],
           b: ["......DXX.", "X.....DXEX", ".X....XXXX", ".XXXXXXX..", ".XXXXXXX..", "X.X.X.X..."],
           f: ["......DXXD", "X.....EXXE", ".X....XXXX", ".XXXXXXX..", ".XXXXXXX..", ".X.X.X.X.."],
           c: { X: [176, 122, 69], D: [107, 68, 35], E: [255, 255, 255] } },
  };
  const HEART = [".X.X.", "XXXXX", ".XXX.", "..X.."];
  const MINI = ["X.X", "XXX", ".X."];
  const POOP = ["..Y.", ".XY.", "XXXX"];
  const PC = { X: [105, 62, 28], Y: [150, 96, 48] };
  const CONF = [[250, 199, 117], [133, 183, 235], [151, 196, 89]];
  const PARTY_MS = 5000, POOP_MS = 60000, PP = 4, GAP = 3;
  const rnd = (a, b) => a + (b - a) * Math.random();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function create() {
    return { x: 4, y: null, vx: 0, tx: 4, wt: 2, lk: 1, cr: 0, jp: 0, jx0: 0, jy0: 0, jx1: 0, jy1: 0, dist: 0, bl: 0, nb: 3,
      hop: 0, hv: 0, pt: 0, pf: 0, dir: 1, lvl: 0, md: 1, fr: 0, jto: 0, bx: 0, by: 0, bw: 0, bh: 0, bf: 0, last: 0, seen: 0,
      party0: 0, lt: 0, sq: 0, pc: 0, ppx: -1, pp0: 0, next: 0, W: 0, H: 0 };
  }

  // md: 0 laufen, 1 stehen/umschauen, 2 Hocke vor dem Sprung, 3 Sprung, 4 Abfedern, 5 Freude,
  //     6 zur Ecke laufen, 7 Häufchen machen, 8 dich anschauen
  // o: { W, H, kind, bar: {x, y, w, h, f} | null, timerDone, night, ms }; schreibt in buf, gibt die Farbsumme zurück
  function step(st, o, buf) {
    const { W, H } = o;
    const sp = SPRITES[o.kind === "dog" ? "dog" : "cat"], PW = sp.a[0].length, FY = H - 6;
    if (st.W !== W || st.H !== H) Object.assign(st, create(), { W, H, y: FY });
    const nw = o.ms;
    const dt = st.last ? Math.min(0.1, (nw - st.last) / 1000) : 0;
    st.last = nw;
    if (!st.next) st.next = nw + rnd(240, 360) * 1000;
    const moved = st.lvl === 1 && o.bar && Math.abs(o.bar.y - st.by) > 1;
    if (o.bar) { st.bx = o.bar.x; st.by = o.bar.y; st.bw = o.bar.w; st.bh = o.bar.h; st.bf = o.bar.f; st.seen = nw; }
    const bar = !!st.seen && nw - st.seen < 800;
    if (!bar) st.bf = 0;
    if (o.timerDone) st.party0 = nw;
    const party = !!st.party0 && nw - st.party0 < PARTY_MS;
    if (st.ppx >= 0 && nw - st.pp0 > POOP_MS) st.ppx = -1;
    // Liegt der Balken tief, versperrt sein gefüllter Teil den Boden darunter
    const blocked = bar && st.bf > 0 && st.by + st.bh > FY;
    const fmin = blocked ? st.bx + st.bf + 1 : 0;
    const nearPoop = (t) => st.ppx >= 0 && t + PW + GAP > st.ppx && t < st.ppx + PP + GAP;
    const floorOk = (t) => t >= fmin && t <= W - PW && !nearPoop(t);
    const freeSpot = (from) => {  // nächste erlaubte Bodenstelle
      for (let d = 0; d <= W; d++) for (const t of [from + d, from - d]) if (floorOk(t)) return t;
      return -1;
    };

    const jumpTo = (ax, ay, to, fast) => Object.assign(st, { jx0: st.x, jy0: st.y, jx1: ax, jy1: ay, jto: to, dir: ax >= st.x ? 1 : -1, md: 2, cr: fast ? 0.07 : 0.22, fr: 0, vx: 0 });
    const idle = (a, b) => Object.assign(st, { md: 1, wt: rnd(a, b), lk: rnd(1.2, 3.5), vx: 0, fr: 0 });
    const onBarSpot = () => clamp(st.x, st.bx, st.bx + st.bf - PW);
    const pick = () => {
      if (st.lvl === 0 && !party && nw >= st.next && st.ppx < 0) {
        const left = !blocked && st.x < W / 2;
        st.pc = left ? PP : W - PW - PP;
        if (left || st.pc >= fmin) { st.tx = st.pc; st.md = 6; return; }
        st.next = nw + 30000;
      }
      if (st.lvl === 0 && bar && st.bf > PW + 10 && st.x > st.bx - 8 && st.x < st.bx + st.bf && Math.random() < 0.2) {
        jumpTo(clamp(st.x + (Math.random() < 0.5 ? 6 : -6), st.bx + 1, st.bx + st.bf - PW - 2), st.by - 6, 1, false); return;
      }
      if (st.lvl === 1 && Math.random() < 0.6) {
        const t = freeSpot(clamp(st.x + (Math.random() < 0.5 ? 10 : -10), 0, W - PW));
        if (t >= 0) { jumpTo(t, FY, 0, false); return; }
      }
      if (st.lvl === 0 && Math.random() < 0.15) { st.md = 8; st.lt = 2.6; st.fr = 0; return; }
      const lo = st.lvl ? st.bx : fmin, hi = st.lvl ? st.bx + st.bf - PW : W - PW;
      let t = -1;
      for (let k = 0; k < 12; k++) { const c = rnd(lo, hi); if (Math.abs(c - st.x) >= 8 && (st.lvl || floorOk(c))) { t = c; break; } }
      if (t < 0) { idle(2, 5); return; }
      st.tx = t; st.md = 0;
    };

    // Auf dem Balken: nur auf dem gefüllten Teil, sonst herunter
    if (st.lvl === 1 && st.md !== 2 && st.md !== 3) {
      if (!bar || moved || st.bf < PW + 3) {
        let t = freeSpot(Math.max(st.x + 8, fmin));
        if (t < 0) t = clamp(st.x + 8, 0, W - PW);
        jumpTo(t, FY, 0, true);
      } else {
        st.y = st.by - 6;
        if (st.x + PW > st.bx + st.bf) { st.x = st.bx + st.bf - PW; if (st.md !== 0) { st.tx = clamp(st.x - rnd(6, 14), st.bx, st.bx + st.bf - PW); st.md = 0; } }
        if (st.x < st.bx) st.x = st.bx;
        if (st.md === 0) st.tx = clamp(st.tx, st.bx, st.bx + st.bf - PW);
      }
    }
    // Am Boden: der gefüllte Teil kommt näher → hinaufspringen oder ausweichen
    if (st.lvl === 0 && blocked && st.md !== 2 && st.md !== 3 && st.x < fmin + 2) {
      if (st.bf >= PW + 4) jumpTo(onBarSpot(), st.by - 6, 1, true);
      else if (st.x < fmin) {
        st.x = Math.min(fmin, W - PW);
        if (st.md !== 0 && st.md !== 6) { st.tx = Math.min(W - PW, fmin + rnd(4, 10)); st.md = 0; }
      }
    }
    if (st.lvl === 0 && blocked && (st.md === 0 || st.md === 6) && st.tx < fmin) st.tx = Math.min(fmin, W - PW);
    if (party && st.lvl === 0 && (st.md === 0 || st.md === 1 || st.md === 8)) Object.assign(st, { md: 5, pt: 0.7, pf: 0, hop: 0, hv: 0 });
    st.nb -= dt;
    if (st.nb <= 0) { st.bl = 0.15; st.nb = rnd(2.5, 6); }
    if (st.bl > 0) st.bl -= dt;

    if (st.md === 0 || st.md === 6) {
      const d = st.tx - st.x; st.dir = d >= 0 ? 1 : -1;
      // Häufchen im Weg → mit Abstand drüberspringen (oder umkehren, wenn dahinter kein Platz ist)
      if (st.lvl === 0 && st.ppx >= 0 && ((st.dir > 0 && st.x < st.ppx && st.x + PW + GAP >= st.ppx && st.tx > st.ppx - PW - GAP) ||
                                          (st.dir < 0 && st.x > st.ppx && st.x <= st.ppx + PP + GAP && st.tx < st.ppx + PP + GAP))) {
        const t = st.dir > 0 ? st.ppx + PP + GAP : st.ppx - PW - GAP;
        if (floorOk(t)) jumpTo(t, FY, 0, false); else idle(1.5, 3);
      } else {
        const want = Math.max(0.8, Math.min(7, Math.abs(d) * 1.5));
        st.vx += (want - st.vx) * Math.min(1, 3 * dt);
        const m = st.dir * st.vx * dt; st.x += m; st.dist += Math.abs(m);
        if (st.dist > 2.2) { st.dist = 0; st.fr ^= 1; }
        if ((st.dir > 0 && st.x >= st.tx) || (st.dir < 0 && st.x <= st.tx)) {
          st.x = st.tx;
          if (st.md === 6) { st.md = 7; st.sq = 0; st.vx = 0; st.fr = 0; st.dir = st.pc < W / 2 ? 1 : -1; }
          else idle(3, 9);
        }
      }
    } else if (st.md === 1) {
      st.wt -= dt; st.lk -= dt;
      if (st.lk <= 0) { st.dir = -st.dir; st.lk = rnd(1.5, 4); }
      if (st.wt <= 0) pick();
    } else if (st.md === 2) {
      st.cr -= dt; if (st.cr <= 0) { st.md = 3; st.jp = 0; }
    } else if (st.md === 3) {
      st.jp += dt / 0.65;
      const p = Math.min(1, st.jp), e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) * (2 - 2 * p) / 2;
      if (st.jto === 1 && bar) st.jy1 = st.by - 6;
      st.x = st.jx0 + (st.jx1 - st.jx0) * e; st.y = st.jy0 + (st.jy1 - st.jy0) * p - 36 * p * (1 - p); st.fr = 1;
      if (p >= 1) Object.assign(st, { x: st.jx1, y: st.jy1, lvl: st.jto, md: 4, cr: 0.15, fr: 0 });
    } else if (st.md === 4) {
      st.cr -= dt; if (st.cr <= 0) idle(1.5, 4);
    } else if (st.md === 5) {
      if (!party) { st.hop = 0; idle(2, 5); }
      else {
        st.pt += dt; st.pf += dt;
        if (st.hop >= 0 && st.hv === 0 && st.pt > 0.7) { st.hv = -22; st.pt = 0; }
        st.hv += 60 * dt; st.hop += st.hv * dt; if (st.hop > 0) { st.hop = 0; st.hv = 0; }
        if (st.pf > 1.3) { st.dir = -st.dir; st.pf = 0; }
      }
    } else if (st.md === 7) {
      st.sq += dt;
      if (st.sq >= 1.6) {
        st.ppx = st.dir > 0 ? st.x - PP : st.x + PW; st.pp0 = nw;
        st.next = nw + rnd(240, 360) * 1000;
        st.tx = st.dir > 0 ? Math.min(W - PW, st.x + rnd(14, 24)) : Math.max(fmin, st.x - rnd(14, 24));
        st.md = 0;
      }
    } else if (st.md === 8) {
      st.lt -= dt; if (st.lt <= 0) idle(1.5, 4);
    }
    if (st.lvl === 0 && st.md !== 3) st.y = FY;

    // ---- Zeichnen (Nachtmodus: alles rot wie auf dem ESP)
    let acc = 0;
    const px = (X, Y, c) => {
      if (X < 0 || Y < 0 || X >= W || Y >= H) return;
      if (o.night) c = [Math.max(c[0], c[1], c[2]), 0, 0];
      const i = (Y * W + X) * 3;
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
      acc += c[0] + c[1] + c[2];
    };
    // Häufchen: erscheint beim Machen Reihe für Reihe, dampft ab und zu, blinkt in den letzten 3 s
    const poopX = st.md === 7 ? (st.dir > 0 ? Math.round(st.x) - PP : Math.round(st.x) + PW) : st.ppx;
    const rowsShown = st.md === 7 ? Math.min(3, Math.floor(st.sq / 0.45)) : st.ppx >= 0 ? 3 : 0;
    const age = nw - st.pp0;
    if (rowsShown && (st.md === 7 || age < POOP_MS - 3000 || Math.floor(nw / 200) % 2 === 0)) {
      POOP.forEach((r, ry) => { if (ry >= 3 - rowsShown) [...r].forEach((ch, k) => { if (ch !== ".") px(Math.round(poopX) + k, H - 3 + ry, PC[ch]); }); });
      if (st.md !== 7) { const ph = Math.floor(age / 160) % 10; if (ph < 6) px(Math.round(poopX) + 1 + (Math.floor(age / 1600) % 2), H - 4 - (ph >> 1), [90, 90, 90]); }
    }
    const hop = st.md === 5 ? Math.round(st.hop) : 0;
    const sq = (st.md === 2 || st.md === 4) && st.lvl === 1 && st.md !== 3 ? 1 : 0;
    const x0 = Math.round(st.x), y0 = Math.min(H - 6, Math.round(st.y) + sq + hop);
    const rows = st.md === 8 ? sp.f : st.fr ? sp.b : sp.a;
    const flip = st.md === 8 ? false : st.dir < 0;
    rows.forEach((r, ry) => [...r].forEach((ch, k) => {
      if (ch === ".") return;
      if (ch === "E" && st.bl > 0) ch = "X";
      px(x0 + (flip ? PW - 1 - k : k), y0 + ry, sp.c[ch]);
    }));
    if (st.md === 8 && (st.lt > 0.4 || Math.floor(nw / 120) % 2 === 0)) {
      const rise = Math.min(3, Math.floor((2.6 - st.lt) * 2));
      MINI.forEach((r, ry) => [...r].forEach((ch, k) => { if (ch === "X") px(x0 + PW - 3 + k, y0 - 4 - rise + ry, [237, 147, 177]); }));
    }
    if (st.md === 5) {
      if (Math.floor(nw / 250) % 3 !== 0) HEART.forEach((r, ry) => [...r].forEach((ch, k) => { if (ch === "X") px(x0 + 2 + k, FY - 8 + hop + ry, [237, 147, 177]); }));
      for (let k = 0; k < 3; k++) px(x0 - 5 + Math.floor(Math.random() * 20), FY - 16 + Math.floor(Math.random() * 12), CONF[k]);
    }
    return acc;
  }

  root.PixelPet = { create, step };
})(this);
