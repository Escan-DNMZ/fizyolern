// Sözlü sınav: Konu- und Zeitwahl je Prüfungsteil (z. B. Schul-Prüfung Physiologie 7,5 Minuten, nur zwei Lektionen).
// Reine Logik ohne Importe, damit sie in Node testbar ist. Gespeichert in settings.oral[modeId] = { sec, les }.

// Wählbare Dauer in Sekunden: offizielle Höchstdauer, 10 und 7,5 Minuten
export function durations(officialMin) {
  return [...new Set([officialMin * 60, 600, 450])].sort((a, b) => b - a);
}

// Anzahl Fragen passend zur Zeit (offiziell 5 Fragen in der vollen Zeit, mindestens 2)
export function questionCount(sec, officialMin, full = 5) {
  return Math.max(2, Math.round((full * sec) / (officialMin * 60)));
}

// Minuten für die Anzeige: 450 s → „7,5“
export const minLabel = (sec) => String(Math.round((sec / 60) * 10) / 10).replace('.', ',');

// Leere Auswahl = alle Lektionen; Fragen ohne Lektion haben den Schlüssel ''
export function byLessons(list, les) {
  if (!Array.isArray(les) || !les.length) return list;
  const set = new Set(les);
  return list.filter((q) => set.has(q.lesson || ''));
}

// Lektionen mit Anzahl offener Fragen, sortiert nach Titel („Physiologie 8“ vor „Physiologie 14“)
export function lessonGroups(list, titleOf) {
  const n = new Map();
  for (const q of list) n.set(q.lesson || '', (n.get(q.lesson || '') || 0) + 1);
  return [...n.entries()]
    .map(([id, k]) => ({ id, n: k, title: titleOf(id) }))
    .sort((a, b) => (a.id === '') - (b.id === '') || a.title.localeCompare(b.title, 'de', { numeric: true }));
}
