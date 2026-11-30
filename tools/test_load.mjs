// Tests für das Laden des Fortschritts (js/store.js): Der Stand darf beim Start nie still verloren gehen.
// Hintergrund (v77): stil.js importierte i18n.js, das store.js importiert → Kreis. store.js lief vor stil.js,
// das Prüfen eines Stands mit heutigem Test brach ab und die App startete leer.
// Aufruf: node tools/test_load.mjs   (erfundene Testdaten)
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  ✗ ' + name); } };

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const js = path.join(root, 'js');

// ───── 1. Kein Import-Kreis über store.js ─────
// Alles, was store.js (direkt oder indirekt) importiert, darf store.js nicht selbst importieren.
const importsOf = (file) => [...fs.readFileSync(file, 'utf8').matchAll(/^\s*import\s[^'"]*['"](\.[^'"]+)['"]/gm)].map((m) => path.resolve(path.dirname(file), m[1]));
const storeFile = path.join(js, 'store.js');
const seen = new Set();
const stack = importsOf(storeFile);
let cycle = null;
while (stack.length) {
  const f = stack.pop();
  if (f === storeFile) { cycle = true; break; }
  if (seen.has(f)) continue;
  seen.add(f);
  for (const d of importsOf(f)) { if (d === storeFile) cycle = path.basename(f); stack.push(d); }
}
ok(!cycle, 'store.js hat keinen Import-Kreis' + (cycle ? ` (über ${cycle})` : ''));
ok(importsOf(path.join(js, 'stil.js')).length === 0, 'stil.js importiert nichts');

// ───── 2. Stand mit heutigem Test und Deneme-Ergebnis lädt – in der Import-Reihenfolge von app.js ─────
const d = new Date();
const today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const STATE = {
  srs: { k1: { int: 3, due: today, reps: 2, lapses: 0 } },
  quiz: { q1: { r: 3, w: 1, last: today } },
  words: { w1: { box: 2, due: today, r: 2, w: 0 } },
  days: { [today]: { cards: 4, quiz: 10, quizRight: 8, open: 1, lesson: true, lesson2: false } },
  start: '2026-10-15',
  mocks: [{ date: today, fach: 'Physiologie', pct: 70, mcq: { r: 7, n: 10 }, open: { score: 1, n: 2 }, topics: {},
    wrong: [{ q: 'Frage', pick: 'x', a: 'y', x: '', stil: 'Indirekt', konzept: 'Windkesseleffekt' }], openRes: [{ q: 'Offen', text: 't', a: 'a', score: 0.5, stil: 'Physio-Bezug' }] }],
  quizRun: { date: today, cat: 'Gemischt', qs: [{ id: 'q1', q: 'Frage?', opts: ['x', 'y'], ans: 0, stil: 'Indirekt', konzept: 'Windkesseleffekt' }], i: 1, right: 1, wrong: [], answers: { 0: 0 }, finished: true, endAt: 1 },
};
const mem = { 'fizyo.v1': JSON.stringify(STATE) };
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const imp = (p, q = '') => import(pathToFileURL(path.join(root, p)).href + q);

// app.js importiert zuerst stil.js, dann store.js
const firstOfApp = importsOf(path.join(js, 'app.js'))[0];
await import(pathToFileURL(firstOfApp).href);
const store = await imp('js/store.js');
const s = store.get();
ok(s.quiz.q1 && s.quiz.q1.r === 3, 'Teststatistik bleibt nach dem Laden');
ok(s.srs.k1 && s.words.w1 && s.start === '2026-10-15', 'Karten, Wörter und Starttag bleiben');
ok(s.days[today] && s.days[today].quiz === 10, 'der heutige Tag bleibt');
ok(s.quizRun && s.quizRun.qs[0].konzept === 'Windkesseleffekt' && s.quizRun.finished, 'der heutige Test bleibt (mit Stil-Feldern)');
ok(s.mocks.length === 1 && s.mocks[0].wrong[0].stil === 'Indirekt' && s.mocks[0].openRes[0].stil === 'Physio-Bezug', 'Deneme-Ergebnis bleibt');
ok(!mem[store.RESCUE], 'lesbarer Stand: keine Rettungskopie');
store.save();
ok(JSON.parse(mem['fizyo.v1']).quiz.q1.r === 3, 'Speichern nach dem Laden überschreibt nichts');

// ───── 3. Unlesbarer Stand: App startet leer, aber die Rohdaten bleiben als Kopie erhalten ─────
const BROKEN = '{"srs":{"k1":{"int":3}},"quiz":{"q1":{"r":3';
mem['fizyo.v1'] = BROKEN;
const store2 = await imp('js/store.js', '?kaputt');
ok(Object.keys(store2.get().quiz).length === 0, 'kaputter Stand: App startet leer (kein Absturz)');
ok(mem[store2.RESCUE] === BROKEN, 'kaputter Stand: Rohdaten liegen in der Rettungskopie');
store2.save();
ok(mem[store2.RESCUE] === BROKEN, 'Speichern lässt die Rettungskopie stehen');
// ein zweiter, kleinerer kaputter Stand ersetzt die größere Kopie nicht
mem['fizyo.v1'] = '{"x"';
await imp('js/store.js', '?kaputt2');
ok(mem[store2.RESCUE] === BROKEN, 'kleinere kaputte Daten ersetzen die Rettungskopie nicht');

// ───── 4. Tägliche automatische Sicherung ─────
// eigener Speicher + stellbare Uhr; jede „App-Öffnung“ = frische Instanz von store.js
let NOW = new Date(2026, 11, 1, 7, 0).getTime();
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(NOW); }
  static now() { return NOW; }
};
const DAY = 864e5;
for (const k of Object.keys(mem)) delete mem[k];
let n = 0;
const open = () => imp('js/store.js', '?snap' + (++n));
const snaps = () => JSON.parse(mem['fizyo.v1.snap'] || '[]');
const full = (extra = {}) => JSON.stringify({ srs: Object.fromEntries([...Array(40)].map((_, i) => ['k' + i, { int: 3, due: '2026-12-01', reps: 2, lapses: 0 }])), days: { '2026-11-30': { cards: 4, quiz: 10, quizRight: 8, open: 0 } }, quiz: { q1: { r: 3, w: 1 } }, ...extra });

let st = await open();
ok(!mem['fizyo.v1.snap'], 'leerer Stand: keine Sicherung');
ok(st.listSnapshots().length === 0, 'leerer Stand: Liste leer');

const first = full();
mem['fizyo.v1'] = first;
st = await open();
ok(snaps().length === 1 && snaps()[0].d === '2026-12-01' && snaps()[0].raw === first, 'erster Start des Tages: Stand wird gesichert');
st.get().quiz.q2 = { r: 1, w: 0 }; st.save();
st = await open();
ok(snaps().length === 1 && !snaps()[0].raw.includes('q2'), 'zweiter Start am selben Tag: Sicherung bleibt (Stand vom Tagesanfang)');

for (let k = 0; k < 4; k++) { NOW += DAY; st = await open(); st.get().quiz['t' + k] = { r: 1, w: 0 }; st.save(); }
ok(snaps().length === 3, 'höchstens 3 Tage');
ok(snaps().map((x) => x.d).join() === '2026-12-03,2026-12-04,2026-12-05', 'die drei neuesten Tage bleiben');
const L = st.listSnapshots();
ok(L.length === 3 && L[0].d === '2026-12-05' && L[0].cards === 40 && L[0].days === 1 && L[0].quiz >= 2, 'Liste: neueste zuerst, mit Zahlen');

// Stand geht verloren (wie v77): die volle Sicherung darf nicht hinausgeschoben werden
const before = mem['fizyo.v1'];
for (let k = 0; k < 5; k++) {
  NOW += DAY;
  mem['fizyo.v1'] = JSON.stringify({ srs: {}, days: { ['2026-12-0' + (6 + k)]: { cards: 0, quiz: 5, quizRight: 3, open: 0 } }, quiz: { z: { r: 1, w: 0 } } });
  st = await open();
}
ok(snaps().length === 3 && snaps().some((x) => JSON.parse(x.raw).srs.k0), 'nach Datenverlust bleibt eine volle Sicherung auch nach 5 Tagen');
const big = snaps().find((x) => JSON.parse(x.raw).srs.k0);
ok(st.restoreSnapshot(big.d) === true, 'Zurückholen klappt');
ok(Object.keys(st.get().srs).length === 40 && JSON.parse(mem['fizyo.v1']).srs.k0, 'zurückgeholter Stand ist aktiv und gespeichert');
ok(snaps().some((x) => x.d === '2026-12-10' && JSON.parse(x.raw).quiz.z), 'der Stand von vor dem Zurückholen liegt als Sicherung von heute da');
ok(st.restoreSnapshot('2020-01-01') === false && st.restoreSnapshot('rescue') === false, 'unbekannte Sicherung: nichts passiert');
ok(Object.keys(st.get().srs).length === 40, 'Stand bleibt nach fehlgeschlagenem Zurückholen');

// kaputte / fremde Sicherungsdaten
mem['fizyo.v1.snap'] = '{"kaputt"';
st = await open();
ok(st.listSnapshots().length === 1 && Object.keys(st.get().srs).length === 40, 'kaputte Sicherungsliste: App lädt, neue Sicherung entsteht');
mem['fizyo.v1.snap'] = JSON.stringify([{ d: 'x', raw: '{}' }, { d: '2026-12-09', raw: '<script>' }, { d: '2026-12-08', raw: 42 }, null]);
ok(st.listSnapshots().length === 0 && st.restoreSnapshot('2026-12-09') === false, 'ungültige Einträge werden nicht angeboten und nicht geladen');
// Rettungskopie wird angeboten, wenn sie lesbar ist
mem['fizyo.v1.rescue'] = full({ start: '2026-10-15' });
ok(st.listSnapshots().some((x) => x.key === 'rescue' && x.cards === 40), 'lesbare Rettungskopie steht in der Liste');
ok(st.restoreSnapshot('rescue') === true && st.get().start === '2026-10-15', 'Rettungskopie lässt sich zurückholen');
// Speicher voll: Start darf nicht scheitern
const realSet = localStorage.setItem;
localStorage.setItem = (k, v) => { if (k === 'fizyo.v1.snap') throw new Error('QuotaExceeded'); realSet(k, v); };
delete mem['fizyo.v1.snap']; NOW += DAY;
st = await open();
ok(Object.keys(st.get().srs).length === 40, 'Speicher voll: App lädt trotzdem');
localStorage.setItem = realSet;

console.log(`test_load: ${pass} bestanden, ${fail} fehlgeschlagen`);
process.exit(fail ? 1 : 0);
