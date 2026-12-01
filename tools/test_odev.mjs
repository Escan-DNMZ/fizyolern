// Tests für den Schalter „📌 Ödev kartlarını göster“ (settings.odev): Standard = aus, Hausaufgaben nirgends sichtbar.
// Aufruf: node tools/test_odev.mjs   (erfundene Testdaten)
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  ✗ ' + name); } };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const d = new Date();
const iso = (k) => { const x = new Date(d); x.setDate(x.getDate() + k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const PRIVATE = {
  kind: 'fizyolern-private', version: 2, weeks: [],
  fehler: [
    { id: 'f:1', fach: 'Anatomie', q: 'Fehlerfrage', a: 'x' },
    { id: 'o:1', fach: 'Anatomie', q: 'Spina iliaca anterior superior', a: 'SIAS', odev: 'Becken' },
  ],
  exams: [{ typ: 'Ödev', fach: 'Anatomie', topic: 'Becken lernen', date: iso(3) }, { typ: 'Sınav', fach: 'Anatomie', topic: 'Becken', date: iso(5) }],
};
const mem = { 'fizyo.private': JSON.stringify(PRIVATE), 'fizyo.v1': JSON.stringify({ srs: {}, days: {}, quiz: {}, settings: { lang: 'tr' } }) };
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const imp = (p) => import(pathToFileURL(path.join(root, p)));

const store = await imp('js/store.js');
const P = await imp('js/private.js');
const { buildReport } = await imp('js/report.js');

ok(P.odevList().length === 1 && P.upcoming('Ödev').length === 1, 'Testdaten: eine Ödev-Karte und ein Ödev-Termin');
ok(P.fehlerList().length === 1 && !P.fehlerList()[0].odev, 'Ödev-Karte bleibt aus der Fehlerliste heraus');

// Standard: aus
ok(store.odevOn() === false, 'Standard: Ödev aus');
let rep = buildReport({ details: true });
ok(!rep.includes('Becken lernen') && !rep.includes('📌'), 'Bericht ohne Ödev-Karten und Ödev-Termine');
ok(rep.includes('Anatomie'), 'Bericht zeigt die Prüfung weiterhin');

// eingeschaltet: wie früher
store.get().settings.odev = true;
store.save();
ok(store.odevOn() === true, 'eingeschaltet');
rep = buildReport({ details: true });
ok(rep.includes('📌') && rep.includes('Becken lernen'), 'eingeschaltet: Bericht zeigt Ödev wie vorher');

// Speichern/Laden und Sicherung: nur true bleibt, alles andere = aus
ok(store.sanitize({ settings: { odev: true } }).settings.odev === true, 'odev: true bleibt');
ok(!('odev' in store.sanitize({ settings: { odev: 'ja' } }).settings), 'odev: andere Werte fallen weg');
ok(!('odev' in store.sanitize({ settings: {} }).settings), 'alter Stand ohne Feld: aus');

// Oberfläche: app.js nutzt odevList() nur über myOdev() (sonst wäre der Schalter wirkungslos)
const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const direct = app.split('\n').filter((l) => l.includes('odevList()') && !l.includes('const myOdev'));
ok(direct.length === 0, 'app.js: kein direkter odevList()-Aufruf');
ok(/store\.odevOn\(\) \? upcoming\('Ödev'/.test(app), 'app.js: Ödev-Termine auf der Startseite hängen am Schalter');
// „Noktayı bul“ auf der Startseite hängt nicht mehr an den Ödev-Karten (war mit v80 mit verschwunden)
const lmLine = app.split('\n').find((l) => l.includes("t('task.lmQuiz')")) || '';
ok(lmLine && !/odev/i.test(lmLine), 'app.js: Aufgabe „Noktayı bul“ unabhängig von Ödev');
const kurs = fs.readFileSync(path.join(root, 'js/kurs.js'), 'utf8');
ok(/args\[0\] === 'odev' && odevOn\(\)/.test(kurs), 'kurs.js: „Ödev ekle“ nur mit Schalter');

console.log(`test_odev: ${pass} bestanden, ${fail} fehlgeschlagen`);
process.exit(fail ? 1 : 0);
