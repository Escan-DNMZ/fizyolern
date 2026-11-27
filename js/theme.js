// Fest gewähltes Erscheinungsbild (Einstellungen → Görünüm) schon vor dem ersten Bild setzen,
// damit die App abends nicht kurz hell aufblitzt. Klassisches Skript im <head>; app.js (applyTheme) pflegt den Wert.
(function () {
  try {
    var th = localStorage.getItem('fizyo.theme');
    if (th === 'light' || th === 'dark') document.documentElement.setAttribute('data-theme', th);
  } catch (e) { /* ohne Speicher: wie das Gerät */ }
})();
