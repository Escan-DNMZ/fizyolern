// Tests für die Konu-/Zeitwahl im Sözlü sınav (js/oralcfg.js) und die Prüfung von settings.oral in store.js.
// Aufruf: node tools/test_oralcfg.mjs   (erfundene Testdaten)
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  ✗ ' + name); } };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const imp = (p) => import(pathToFileURL(path.join(root, p)));

const C = await imp('js/oralcfg.js');
const store = await imp('js/store.js');

// Dauer
ok(JSON.stringify(C.durations(15)) === '[900,600,450]', 'Physiologie: 15, 10, 7,5 Minuten');
ok(JSON.stringify(C.durations(30)) === '[1800,600,450]', 'Anatomie: 30, 10, 7,5 Minuten');
ok(C.minLabel(450) === '7,5' && C.minLabel(900) === '15', 'Anzeige 7,5 / 15');
ok(C.questionCount(900, 15) === 5, 'volle Zeit: 5 Fragen');
ok(C.questionCount(450, 15) === 3, '7,5 von 15 Minuten: 3 Fragen');
ok(C.questionCount(450, 30) === 2, 'nie weniger als 2 Fragen');

// Lektionen
const qs = [{ id: 1, lesson: 'n-blut' }, { id: 2, lesson: 'n-gefaesse' }, { id: 3, lesson: 'n-raas' }, { id: 4 }];
ok(C.byLessons(qs, []).length === 4, 'leere Auswahl = alle');
ok(C.byLessons(qs, ['n-blut', 'n-gefaesse']).map((q) => q.id).join() === '1,2', 'nur gewählte Lektionen (RAAS fällt weg)');
ok(C.byLessons(qs, ['']).map((q) => q.id).join() === '4', 'Fragen ohne Lektion wählbar');
const titles = { 'n-blut': 'Physiologie 8 – Blut', 'n-gefaesse': 'Physiologie 14 – Gefäßsysteme', 'n-raas': 'Physiologie 10 – Kreislauf & RAAS', '': 'Diğer' };
const g = C.lessonGroups([...qs, { lesson: 'n-blut' }], (id) => titles[id]);
ok(g.map((x) => x.id).join() === 'n-blut,n-raas,n-gefaesse,', 'Sortierung 8 < 10 < 14, ohne Lektion zuletzt');
ok(g[0].n === 2, 'Anzahl je Lektion');

// Speichern / Laden
const s = store.sanitize({ settings: { oral: { physiologie: { sec: 450, les: ['n-blut', 5, 'n-gefaesse'] }, 'bad key': { sec: 450 }, anatomie: 'x' } } });
ok(s.settings.oral.physiologie.sec === 450 && s.settings.oral.physiologie.les.join() === 'n-blut,n-gefaesse', 'gültige Einstellung bleibt, Fremdwerte fallen weg');
ok(!('bad key' in s.settings.oral) && !('anatomie' in s.settings.oral), 'ungültige Schlüssel/Werte fallen weg');
ok(!('sec' in store.sanitize({ settings: { oral: { physiologie: { sec: 99999 } } } }).settings.oral.physiologie), 'Dauer außerhalb der Grenzen fällt weg');
ok(!('oral' in store.sanitize({ settings: {} }).settings), 'alter Stand ohne Feld lädt unverändert');

console.log(`test_oralcfg: ${pass} bestanden, ${fail} fehlgeschlagen`);
process.exit(fail ? 1 : 0);
