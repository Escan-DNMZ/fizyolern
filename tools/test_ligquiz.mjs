// Tests für das 3D-Quiz „Bağı bul“ (js/ligquiz.js). Aufruf: node tools/test_ligquiz.mjs
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(root, p)));
const { LIGAMENTS } = await imp('js/data/ligaments.js');
const { LIG3D } = await imp('js/data/lig3d.js');
const { LQ_SETS, LQ_ROUNDS, lqLigs, lqAnswer, lqQuestions, lqBuild, lqJudge, lqTapped, lqNamed, lqSetOf } = await imp('js/ligquiz.js');

let fail = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { fail++; console.log('✗', msg); } };

// Jedes Band mit 3D-Form gehört zu genau einer Region
for (const l of LIGAMENTS.filter((x) => LIG3D[x.id])) {
  const sets = Object.keys(LQ_SETS).filter((s) => lqLigs(s).includes(l));
  ok(sets.length === 1, `${l.id}: in ${sets.length} Regionen`);
}

for (const set of Object.keys(LQ_SETS)) {
  const ligs = lqLigs(set), qs = lqQuestions(set);
  ok(ligs.length >= 3, `${set}: zu wenige Bänder (${ligs.length})`);
  ok(new Set(qs.map((q) => q.id)).size === qs.length, `${set}: doppelte Frage-IDs`);
  ok(qs.every((q) => q.id.startsWith('lm:lig')), `${set}: Frage-IDs müssen mit lm:lig beginnen (zählen nicht als Testfehler)`);
  ok(qs.every((q) => !q.lig.teil), `${set}: Teile werden nicht einzeln gefragt`);
  ok(qs.every((q) => q.lig.fn && q.lig.la), `${set}: Band ohne Name/Funktion`);
  // jede Antwort ist im Modell antippbar (hat Züge oder einen Ring) und wird in der Region gezeichnet
  for (const q of qs) for (const a of q.ans) {
    ok(LIG3D[a] && (LIG3D[a].bands || LIG3D[a].ring), `${q.id}: Antwort ${a} ohne Form`);
    ok(ligs.some((l) => l.id === a), `${q.id}: Antwort ${a} wird in ${set} nicht gezeichnet`);
  }
  // Funktionsfrage eindeutig: keine zwei Bänder der Region mit gleichem Funktionstext
  const fns = qs.filter((q) => q.kind === 'fn').map((q) => q.lig.fn);
  ok(new Set(fns).size === fns.length, `${set}: gleiche Funktion bei zwei Bändern`);

  const round = lqBuild(set);
  const asked = ligs.filter((l) => !l.teil).length;
  ok(round.length === Math.min(LQ_ROUNDS, asked * 2), `${set}: Runde hat ${round.length} Fragen`);
  ok(new Set(round.map((q) => q.id)).size === round.length, `${set}: Frage doppelt in der Runde`);
  ok(round.filter((q) => q.kind === 'name').length <= 6, `${set}: zu viele Namensfragen`);
  // Fehler wiederholen: genau die gewünschten Fragen
  const only = round.slice(0, 2).map((q) => q.id);
  const again = lqBuild(set, { only });
  ok(again.length === 2 && again.every((q) => only.includes(q.id)), `${set}: only liefert andere Fragen`);
}

// Wertung
const q = (id, kind = 'name') => lqQuestions(lqSetOf(id)).find((x) => x.lig.id === id && x.kind === kind);
ok(lqJudge(q('lig_cruciatum_anterius'), 'lig_cruciatum_anterius'), 'VKB angetippt = richtig');
ok(!lqJudge(q('lig_cruciatum_anterius'), 'lig_cruciatum_posterius'), 'HKB statt VKB = falsch');
ok(!lqJudge(q('lig_cruciatum_anterius'), null), 'nichts angetippt = falsch');
ok(lqJudge(q('lig_collaterale_tibiale', 'fn'), 'lig_collaterale_tibiale'), 'Funktionsfrage: richtiges Band');
// mehrere Bänder unter dem Finger: das gefragte zählt, sonst das vorderste
ok(lqTapped(q('lig_cruciatum_posterius'), ['lig_cruciatum_anterius', 'lig_cruciatum_posterius']) === 'lig_cruciatum_posterius', 'Kreuzung: gefragtes Band zählt');
ok(lqTapped(q('lig_patellae'), ['lig_cruciatum_anterius', 'lig_cruciatum_posterius']) === 'lig_cruciatum_anterius', 'gefragtes nicht dabei → vorderstes');
ok(lqTapped(q('lig_patellae'), []) === null, 'nichts getroffen → null');
// Lig. deltoideum: jeder der vier Teile zählt, das Lig. talofibulare anterius nicht
ok(lqAnswer('lig_deltoideum').length === 4, 'Lig. deltoideum hat vier Teile');
for (const p of lqAnswer('lig_deltoideum')) ok(lqJudge(q('lig_deltoideum'), p), `Lig. deltoideum: Teil ${p} zählt`);
ok(!lqJudge(q('lig_deltoideum'), 'lig_talofibulare_anterius'), 'Lig. deltoideum: Außenband zählt nicht');
ok(lqNamed('lig_deltoideum_tibiocalcanea').id === 'lig_deltoideum', 'angetippter Teil wird als Lig. deltoideum benannt');
ok(lqNamed('lig_patellae').id === 'lig_patellae', 'Band ohne Teile behält seinen Namen');

// Region zu Gelenk, Band, Knochen
ok(lqSetOf('art_genus') === 'knie', 'Kniegelenk → knie');
ok(lqSetOf('lig_sacrospinale') === 'huefte', 'Lig. sacrospinale → huefte');
ok(lqSetOf('art_cubiti') === 'ellenbogen', 'Ellenbogen → ellenbogen');
ok(lqSetOf('talus') === 'fuss', 'Talus → fuss');
ok(lqSetOf('gibt_es_nicht') === null, 'unbekannte ID → null');
ok(lqLigs('gibt_es_nicht').length === 0 && lqBuild('__proto__').length === 0, 'unbekannte Region → leer');

console.log(fail ? `\n${fail} von ${n} FEHLER` : `\nAlle ${n} Tests bestanden`);
process.exit(fail ? 1 : 0);
