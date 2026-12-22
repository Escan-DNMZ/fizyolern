// Tests für „Günün konu tekrarı“ (js/konu.js) mit den mitgelieferten Lektionen.
// Aufruf: node tools/test_konu.mjs
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  ✗ ' + name); } };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(root, p)));
const K = await imp('js/konu.js');
const { LESSONS } = await imp('js/data/lessons.js');
const les = (id) => LESSONS.find((l) => l.id === id);
const qids = (l) => l.mcq.map((q, i) => `L:${l.id}:${i}`);

// Fehler → Lektion/Kernaussage
const index = K.buildIndex(LESSONS);
const seg = (t, fach) => ({ id: 'fx:1', fach, seg: [{ t, b: false }] });
// (erfundene Beispiele – keine echten Einträge aus der privaten Fehlerliste)
let m = K.matchMistake(seg('Saltatorische Leitung: Sprung von Ranvier-Schnürring zu Schnürring', 'Physiologie'), index);
ok(m && m.les === 'physiologie-3' && /Ranvier/.test(les(m.les).kern[m.kern].de), 'Ranvier → Erregungsphysiologie, passende Aussage');
m = K.matchMistake(seg('Ein Lysosom baut Abfallstoffe ab: Verdauung der Zelle', 'Physiologie'), index);
ok(m && m.les === 'zelle-organellen', 'Lysosom → Zellorganellen');
ok(K.matchMistake(seg('M. trapezius → N. accessorius', 'Anatomie'), index) === null, 'ohne passende Lektion: null statt falscher Zuordnung');
ok(K.matchMistake(seg('Ein Lysosom baut Abfallstoffe ab: Verdauung der Zelle', 'Hygiene'), index) === null, 'nur im selben Fach');
ok(K.matchMistake({ id: 'x', fach: 'Physiologie', q: '' }, index) === null, 'leerer Fehler stürzt nicht ab');
ok(K.matchMistake({ id: 'x', fach: 'Physiologie', q: 'Lysosom?', a: 'Verdauung der Zelle, baut Abfallstoffe ab' }, index).les === 'zelle-organellen', 'altes Format (q/a)');

// Auswahl der Lektion
const base = { today: '2026-12-22', qids };
const pick = (o) => K.pickKonu(LESSONS, { ...base, ...o });
ok(pick({}) && pick({}).id === pick({}).id, 'ohne Daten: gleiche Lektion bei gleichem Stand');
ok(K.pickKonu([], base) === null, 'keine Lektionen → null');
ok(pick({ mistakes: { 'oc-2': [{}, {}] } }).id === 'oc-2', 'Lektion mit Fehlern zuerst');
ok(pick({ quiz: { 'L:kmt-1:0': { r: 0, w: 2, st: 0 }, 'L:kmt-1:1': { r: 1, w: 1, st: 1 } } }).id === 'kmt-1', 'schwache Testfragen zählen');
ok(pick({ quiz: { 'L:kmt-1:0': { r: 2, w: 2, st: 2 } } }).id !== 'kmt-1', 'gelernte Fragen (2 Tage) zählen nicht mehr');
const neu = { ...les('oc-1'), id: 'n-neu', created: '2026-12-20T10:00:00Z' };
ok(K.pickKonu([...LESSONS, neu], base).id === 'n-neu', 'neues Thema kommt dran');
ok(pick({ exam: ['Hygiene'] }).fach === 'Hygiene', 'Prüfungsfach bevorzugt');
const done = (id, r, n = 5) => ({ konu: { les: id, r, n } });
const mist = { mistakes: { 'oc-2': [{}, {}, {}] } };
ok(pick({ ...mist, days: { '2026-12-21': done('oc-2', 5) } }).id !== 'oc-2', 'gut gekonnt: nicht gleich wieder');
ok(pick({ ...mist, days: { '2026-12-21': done('oc-2', 2) } }).id !== 'oc-2', 'schwach: nicht schon am nächsten Tag');
ok(pick({ ...mist, days: { '2026-12-20': done('oc-2', 2) } }).id === 'oc-2', 'schwach: nach 2 Tagen wieder');
ok(pick({ ...mist, days: { '2026-12-21': { konu: { les: 'oc-2' } } } }).id === 'oc-2', 'nur geöffnet zählt nicht als erledigt');
// 40 Tage am Stück: jede Lektion kommt vor, nie zweimal hintereinander
{
  const days = {}, seen = []; let twice = false;
  for (let i = 0; i < 40; i++) {
    const today = new Date(Date.UTC(2026, 11, 1 + i, 12)).toISOString().slice(0, 10);
    const l = K.pickKonu(LESSONS, { ...base, today, days });
    if (seen[seen.length - 1] === l.id) twice = true;
    seen.push(l.id); days[today] = done(l.id, 5);
  }
  ok(!twice, 'nie zweimal hintereinander');
  ok(new Set(seen).size === LESSONS.filter((l) => l.mcq.length >= 3 && l.kern.length >= 3).length, 'in 40 Tagen jede Lektion');
}

// Kernaussagen
const l3 = les('physiologie-3');
ok(K.pickFacts(l3, [{ kern: 9 }, { kern: -1 }], 0).includes(9), 'Fehlerstelle ist dabei');
ok(K.pickFacts(l3, [], 0).length === 5, '5 Aussagen');
ok(String(K.pickFacts(l3, [], 0)) !== String(K.pickFacts(l3, [], 1)), 'nächste Wiederholung zeigt andere');
ok(new Set([0, 1, 2].flatMap((r) => K.pickFacts(l3, [], r))).size === l3.kern.length, 'nach 3 Runden alle 12');
for (const l of LESSONS) {
  const f = K.pickFacts(l, [{ kern: 99 }], 7);
  if (!(f.length === Math.min(5, l.kern.length) && f.every((i) => l.kern[i]))) ok(false, 'gültige Indizes: ' + l.id);
}
const terms = K.keyTerms(l3, [0, 1, 2, 3, 4]);
ok(terms.length > 2 && terms.length <= 6 && !terms.some((w) => /^(der|die|das) /.test(w)), 'Fachbegriffe ohne Artikel');

// Fragen
const qs = l3.mcq.map((q, i) => ({ id: `L:${l3.id}:${i}`, ...q }));
const sel = K.pickQuestions(qs, { quiz: { [qs[7].id]: { r: 0, w: 3, st: 0 } }, facts: [], rnd: () => 0.5 });
ok(sel.length === 5 && new Set(sel.map((q) => q.id)).size === 5, '5 verschiedene Fragen');
ok(sel[0].id === qs[7].id, 'falsch beantwortete zuerst');
const fit = K.pickQuestions(qs, { facts: [l3.kern[9].de], rnd: () => 0 });
ok(/Ranvier|saltator|myelin/i.test(fit[0].q + fit[0].o[0]), 'Frage passt zur gelesenen Aussage');

console.log(`${pass} bestanden, ${fail} fehlgeschlagen`);
process.exit(fail ? 1 : 0);
