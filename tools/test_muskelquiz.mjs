// Tests für „Kas turu“ (js/muskelquiz.js) mit den echten Muskel-, Knochenpunkt- und Klinik-Daten.
// Aufruf: node tools/test_muskelquiz.mjs
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  ✗ ' + name); } };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(root, p)));

const Q = await imp('js/muskelquiz.js');
const { MUSCLES } = await imp('js/data/anatomy.js');
const { LANDMARKS } = await imp('js/data/landmarks.js');
const { KLINIK, klinikOf } = await imp('js/data/klinik.js');

// fester Zufall, damit der Test immer gleich läuft
const rndOf = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// Gruppen
const sets = Q.mqSets(MUSCLES);
const first = sets[0];
ok(first.key === 'hueft-aussen' && first.ids.length === 5, 'erste Gruppe: äußere Hüftmuskeln (5)');
ok(first.ids.every((id) => MUSCLES.some((m) => m.id === id)), 'alle Muskeln der festen Gruppe existieren');
ok(new Set(sets.map((s) => s.key)).size === sets.length, 'Gruppen-Schlüssel eindeutig');
ok(MUSCLES.every((m) => sets.slice(Q.MQ_FIXED.length).some((s) => s.ids.includes(m.id))), 'jeder Muskel liegt in einer Regionen-Gruppe');
ok(sets.every((s) => s.ids.length >= 1 && s.ids.length <= Q.MQ_CHUNK), 'Gruppen haben höchstens 5 Muskeln');
ok(sets.every((s) => s.bones.length > 0), 'jede Gruppe zeigt Knochen');
ok(Q.mqSetOf(sets, 'piriformis') === first, 'Gruppe eines Muskels: feste Gruppe zuerst');

// Fragen der Hüft-Gruppe
const lms = LANDMARKS.filter((l) => first.bones.includes(l.bone));
const all = Q.mqQuestions(first, { muscles: MUSCLES, lms, klinik: KLINIK });
const ids = all.map((q) => q.id);
ok(new Set(ids).size === ids.length && ids.every((id) => id.startsWith('lm:')), 'Fragen-ids eindeutig und als 3D-Quiz erkennbar (lm:)');
for (const mid of first.ids) {
  for (const f of ['o', 'i', 'inn', 'f']) ok(ids.includes(`lm:mq:${f}:${mid}`), `Faktenfrage ${f} für ${mid}`);
  ok(['sport', 'path', 'sym'].every((typ) => klinikOf(mid).some((k) => k.typ === typ)), `Klinik (Sport, Pathologie, Symptom) für ${mid}`);
}
// Antippen: Ursprung für alle fünf, Ansatz für alle außer M. tensor fasciae latae (Tractus = kein Knochenpunkt)
ok(first.ids.every((mid) => ids.includes(`lm:o:${mid}`)), 'Ursprung am Modell für alle fünf Muskeln');
ok(['gluteus_maximus', 'gluteus_medius', 'gluteus_minimus', 'piriformis'].every((mid) => ids.includes(`lm:i:${mid}`)), 'Ansatz am Modell');
const tapO = (mid) => all.find((q) => q.id === `lm:o:${mid}`).ans.map((l) => l.id);
ok(tapO('gluteus_medius').includes('facies_glutea') && tapO('piriformis').includes('facies_pelvica_sacri') && tapO('gluteus_maximus').includes('facies_dorsalis_sacri'), 'neue Flächen als Ursprung');
ok(LANDMARKS.find((l) => l.id === 'facies_pelvica_sacri').face === 'front' && LANDMARKS.find((l) => l.id === 'facies_dorsalis_sacri').face === 'back', 'Kreuzbein: Vorder- und Rückseite getrennt');

// Klinik-Daten
ok(new Set(KLINIK.map((k) => k.id)).size === KLINIK.length, 'Klinik-ids eindeutig');
ok(KLINIK.every((k) => k.de && k.tr && ['sport', 'path', 'sym'].includes(k.typ) && k.m.length && k.m.every((id) => MUSCLES.some((m) => m.id === id))), 'Klinik-Zeilen vollständig');
// der Muskelname steht nicht in einer Aussage, die nur zu diesem Muskel gehört (sonst verrät die Frage die Antwort)
const plain = (s) => s.toLowerCase().replace(/[^a-zäöüß]+/g, ' ');
ok(KLINIK.every((k) => k.m.every((id) => !plain(k.de).includes(plain(Q.mqName(MUSCLES.find((m) => m.id === id)).replace(/^M\. /, ''))))), 'Klinik-Frage verrät den Muskel nicht');

// Runden
for (let seed = 1; seed <= 40; seed++) {
  const rnd = rndOf(seed);
  const qs = Q.mqBuild(all, first, MUSCLES, { rnd, pick: (arr, n) => [...arr].sort(() => rnd() - 0.5).slice(0, n) });
  if (qs.length !== Q.MQ_ROUNDS) { ok(false, `Runde hat ${Q.MQ_ROUNDS} Fragen (seed ${seed})`); break; }
  const tap = qs.filter((q) => q.kind !== 'mc').length, kl = qs.filter((q) => q.f === 'k').length;
  if (tap !== 3 || kl !== 5) { ok(false, `3 Antipp- und 5 Klinik-Fragen (seed ${seed}: ${tap}/${kl})`); break; }
  let bad = '';
  for (const q of qs.filter((x) => x.kind === 'mc')) {
    if (q.opts.length < 3 || q.opts.length > 4) bad = 'Anzahl Optionen ' + q.id;
    if (new Set(q.opts).size !== q.opts.length) bad = 'doppelte Option ' + q.id;
    if (q.ans < 0 || q.ans >= q.opts.length) bad = 'richtige Antwort fehlt ' + q.id;
    if (q.f === 'k') {
      // keine andere Option, die ebenfalls stimmt
      const names = q.it.m.map((id) => Q.mqName(MUSCLES.find((m) => m.id === id)));
      if (q.opts.filter((o) => names.includes(o)).length !== 1) bad = 'zweite richtige Option ' + q.id;
    } else {
      if (q.opts[q.ans] !== q.m[q.f]) bad = 'falsche Lösung ' + q.id;
      // gleicher Nerv mit anderen Segmenten ist keine faire falsche Option
      if (q.f === 'inn') { const n = (s) => s.replace(/\(.*?\)/g, '').trim(); if (new Set(q.opts.map(n)).size !== q.opts.length) bad = 'gleicher Nerv doppelt ' + q.id; }
    }
  }
  if (bad) { ok(false, bad + ` (seed ${seed})`); break; }
  if (seed === 40) ok(true, '40 Runden: Aufbau und Optionen stimmen');
}
const retry = Q.mqBuild(all, first, MUSCLES, { only: ['lm:mq:inn:piriformis', 'lm:o:gluteus_medius'], rnd: rndOf(7) });
ok(retry.length === 2 && retry.every((q) => ['lm:mq:inn:piriformis', 'lm:o:gluteus_medius'].includes(q.id)), 'Fehler wiederholen: nur diese Fragen');

// Gruppe ohne Klinik-Daten: Runde aus Antippen + Fakten
const other = sets.find((s) => s.key === 'schulter-1');
const oAll = Q.mqQuestions(other, { muscles: MUSCLES, lms: LANDMARKS.filter((l) => other.bones.includes(l.bone)), klinik: KLINIK });
const oQs = Q.mqBuild(oAll, other, MUSCLES, { rnd: rndOf(3) });
ok(oQs.length === Q.MQ_ROUNDS && !oQs.some((q) => q.f === 'k'), 'Gruppe ohne Klinik: 12 Fragen aus Antippen und Fakten');

// Fortschritt und Tagesgruppe
ok(Q.mqProgress(all, {}) === 0, 'neu: Fortschritt 0');
const done = Object.fromEntries(all.map((q) => [q.id, { st: 2 }]));
ok(Q.mqProgress(all, done) === 1, 'alles zweimal in Folge richtig: Fortschritt 1');
ok(Q.mqNextSet(sets, () => 0) === first, 'Tagesgruppe: erste, die noch nicht sitzt');
ok(Q.mqNextSet(sets, (s) => (s === first ? 0.9 : 0)) === sets[1], 'sitzt die erste (≥ 80 %), kommt die nächste');
ok(Q.mqNextSet(sets, () => 1, 3) === sets[3], 'sitzt alles: reihum nach Tag');

console.log(`test_muskelquiz: ${pass} bestanden, ${fail} fehlgeschlagen`);
process.exit(fail ? 1 : 0);
