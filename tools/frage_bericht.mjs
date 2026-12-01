// Analyse „Soruyu çöz“ für eigene Prüfungsfragen ausgeben (zum Prüfen des Parsers).
// Die Fragen liegen lokal in private/ (gitignored), z. B. private/fragen-27-11.json = [{ l: Lektion, q: Fragetext }].
// Aufruf: node tools/frage_bericht.mjs [datei]   Ausgabe: eine Zeile je Frage (Markdown-Tabelle)
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2] || path.join(root, 'private', 'fragen-27-11.json');
if (!fs.existsSync(file)) { console.log('Keine Datei: ' + file); process.exit(0); }
const F = await import(pathToFileURL(path.join(root, 'js', 'frage.js')));
const qs = JSON.parse(fs.readFileSync(file, 'utf8'));
const op = (k) => (F.opByKey(k) || {}).de || '?';
console.log('| # | Lektion | Teile (Operator → Gegenstand) | Punkte | Pflichtbegriffe | Signalwörter | sicher? |');
console.log('|---|---|---|---|---|---|---|');
qs.forEach((x, i) => {
  const a = F.analyse(x.q);
  const parts = a.parts.map((p, j) => {
    const extra = p.criteria && p.criteria.length ? ` [${(p.objects.length === 1 && p.count) || p.objects.length} × ${p.criteria.join('/')}]` : p.groups ? ` [Gruppen: ${p.groups.join('/')}]` : p.aspects ? ` [${p.aspects.length} Unterpunkte]` : '';
    return `${j + 1}. ${op(p.op)}${p.count ? ` (${p.count})` : ''}${extra}`;
  }).join(' · ');
  console.log(`| ${i + 1} | ${x.l} | ${parts} | ${a.points ?? '–'}${a.pointsSplit ? ` (${a.pointsSplit.join('+')})` : ''} | ${a.terms.length || '–'} | ${a.signals.map((k) => F.signalByKey(k).de).join(', ') || '–'} | ${a.guess ? 'Schätzung' : 'ja'} |`);
});
