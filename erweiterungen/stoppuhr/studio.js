/* Stoppuhr: zählt hoch, solange eine Entität in einem bestimmten Zustand ist (Editor + Vorschau). */
(function () {
  const TYPE = "stopwatch";
  const pad = (n) => String(n).padStart(2, "0");
  // Zustände aus dem Textfeld – genauso wie panel.py (_states)
  const statesOf = (o) => {
    const out = [];
    for (const x of String(o.states || "on").split(",")) {
      const s = x.trim().slice(0, 40);
      if (s && !out.includes(s)) out.push(s);
    }
    return out.slice(0, 8).length ? out.slice(0, 8) : ["on"];
  };
  // Vorschau: seit wann das Studio die Entität im gewählten Zustand sieht (pro Entität)
  const since = {};

  function fmt(r, en) {
    if (r >= 86400) return `${Math.trunc(r / 86400)}${en ? "d" : "T"} ${Math.trunc(r / 3600) % 24}h`;
    if (r >= 3600) return `${Math.trunc(r / 3600)}:${pad(Math.trunc(r / 60) % 60)}:${pad(r % 60)}`;
    return `${Math.trunc(r / 60)}:${pad(r % 60)}`;
  }

  PixelPanelExt.register({
    type: TYPE,
    meta: {
      title: "Stoppuhr",
      color: "#ff9f0a",
      sub: "Zählt, wie lange etwas an oder offen ist",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="7"/><path d="M12 14V10.5"/><path d="M10 3h4"/><path d="M12 3v4"/><path d="M18 8l1.5-1.5"/></svg>',
    },

    groups(base, area, ctx, A, tf) {
      const o = A.getPath(A.S.draft, base) || {};
      return [
        A.group("Quelle", [
          A.entityRow(base, "entity", { label: "Entität", title: "Entität für die Stoppuhr", sub: "z. B. Licht, Fenster, Steckdose oder Mediaplayer" }),
          A.row("Zählt bei Zustand", A.textField(`${base}.states`, { wide: false, placeholder: "on",
            transform: (v) => v.slice(0, 120), after: () => A.render() }),
            "Zustand aus Home Assistant, mehrere mit Komma: on, open, playing"),
        ]),
        A.group("Größe & Platzierung", [
          ...A.sizeRows(TYPE, base, area, { icon: !!o.icon, key: ctx.key }),
          A.placeRow(base, { type: TYPE, area, key: ctx.key }),
        ]),
        A.group("Darstellung", [
          A.row("Titel auf dem Panel", A.textField(`${base}.title`, { wide: false, placeholder: "z. B. FENSTER",
            transform: (v) => v.slice(0, 60), after: tf && tf.upd })),
          ...A.iconRows(base),
          A.row("Nur wenn aktiv", A.toggle(`${base}.only_active`), "Sonst bleibt die Seite in der Rotation und zeigt 0:00"),
        ]),
        A.group("Farben", [
          A.row("Hauptfarbe", A.colorField(`${base}.color`), "Die laufende Zeit"),
          A.row("Akzentfarbe", A.colorField(`${base}.accent`), "Titel"),
        ]),
      ].filter(Boolean);
    },

    summary(p) {
      const o = p.options || {};
      if (!o.entity) return "⚠︎ Entität fehlt";
      return `${o.entity} · ${statesOf(o).join(", ")}`;
    },

    draw(s, o, ctx, R) {
      const en = R.lang() === "en";
      const now = (ctx.now || new Date()).getTime();
      const st = o.entity && ctx.states && ctx.states[o.entity];
      let r = 0, run = false;
      if (!st) {
        r = 83; run = true;                                       // Beispiel, solange keine Entität da ist
      } else {
        const v = R.stStr(ctx.states, o.entity);
        if (v && v !== "unavailable" && v !== "unknown") {
          if (statesOf(o).includes(v)) { if (!since[o.entity]) since[o.entity] = now; }
          else delete since[o.entity];
        }
        if (since[o.entity]) { run = true; r = Math.max(0, Math.trunc((now - since[o.entity]) / 1000)); }
      }
      s.ICOL = R.hex(o.icon_color || "#0a84ff");
      const hasIcon = o.icon && R.icons[o.icon];
      const title = R.asciiText(o.title || "");
      const L = [];
      if (title || hasIcon) L.push(R.mk(title, R.hex(o.accent), 1, 2, { ic: hasIcon ? o.icon : null, sc: R.tscOf(o) }));
      L.push(R.mk(fmt(r, en), run ? R.hex(o.color) : R.GREY, 0, 0));
      return s.lay(L, ...R.layArgs(o));
    },

    i18n: {
      "Stoppuhr": "Stopwatch",
      "Zählt, wie lange etwas an oder offen ist": "Counts how long something is on or open",
      "Entität für die Stoppuhr": "Entity for the stopwatch",
      "z. B. Licht, Fenster, Steckdose oder Mediaplayer": "e.g. light, window, plug or media player",
      "Zählt bei Zustand": "Counts while state is",
      "Zustand aus Home Assistant, mehrere mit Komma: on, open, playing": "State from Home Assistant, several separated by commas: on, open, playing",
      "z. B. FENSTER": "e.g. WINDOW",
      "Nur wenn aktiv": "Only while active",
      "Sonst bleibt die Seite in der Rotation und zeigt 0:00": "Otherwise the page stays in the rotation and shows 0:00",
      "Die laufende Zeit": "The running time",
      "Titel": "Title",
      "⚠︎ Entität fehlt": "⚠︎ Entity missing",
    },
  });
})();
