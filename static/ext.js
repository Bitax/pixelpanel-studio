/* Erweiterungen (3.9): erweiterungen/<id>/studio.js meldet hier neue Seitentypen an – Editor, Vorschau, Texte.
   PixelPanelExt.register({
     type: "stopwatch",                                   // wie in manifest.json
     meta: { title, color, icon (SVG-Text), sub },        // Kachel beim „Seite hinzufügen“
     groups(base, area, ctx, A) -> [group(...), …],       // Einstellungen der Seite (A = Editor-Helfer)
     summary(p, A) -> "Text",                             // eine Zeile in der Seitenliste
     draw(s, o, ctx, R) -> info|undefined,                // Vorschau (R = Zeichen-Helfer, wie panel.py)
     i18n: { "Stoppuhr": "Stopwatch", … },                // englische Texte der Oberfläche
   }); */
(function (root) {
  const list = [];
  root.PixelPanelExt = {
    register(e) {
      if (!e || !/^[a-z][a-z0-9_]{1,30}$/.test(e.type || "")) { console.warn("Erweiterung ohne gültigen type", e); return; }
      if (list.some((x) => x.type === e.type)) return;
      list.push(e);
      try { if (e.i18n && typeof I18N_EN !== "undefined") Object.assign(I18N_EN.exact, e.i18n); } catch (err) { /* egal */ }
    },
    list() { return list.slice(); },
    get(type) { return list.find((x) => x.type === type) || null; },
  };
})(this);
