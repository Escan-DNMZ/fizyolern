// Quiz „Bağı bul“: Bänder am 3D-Modell antippen. Hier nur die Logik (Regionen, Fragen, Wertung) –
// ohne Three.js, damit sie mit node getestet werden kann. Darstellung: anatomy3d.js, Blatt: app.js.
import { LIGAMENTS } from './data/ligaments.js';
import { LIG3D } from './data/lig3d.js';

// Regionen: welche Gelenke zusammen gezeigt werden
export const LQ_SETS = {
  knie: ['art_genus'],
  huefte: ['art_coxae', 'art_sacroiliaca'],
  fuss: ['art_talocruralis', 'art_subtalaris'],
  schulter: ['art_humeri', 'art_acromioclavicularis', 'art_sternoclavicularis'],
  ellenbogen: ['art_cubiti'],
};
export const LQ_ROUNDS = 10;
const LQ_NAMES = 6; // höchstens so viele Namensfragen, der Rest sind Funktionsfragen

// Alle Bänder der Region, die im Modell eine Form haben (auch die Teile des Lig. deltoideum – sie werden gezeichnet)
export function lqLigs(set) {
  const joints = Object.hasOwn(LQ_SETS, set) ? LQ_SETS[set] : [];
  return LIGAMENTS.filter((l) => joints.includes(l.gelenk) && LIG3D[l.id]);
}

// Was als Treffer zählt: das Band selbst bzw. jeder seiner Teile (Lig. deltoideum → eine der vier Partes)
export const lqAnswer = (id) => (LIG3D[id] && LIG3D[id].parts) || [id];

// Fragen einer Region. Teile (teil) werden nicht einzeln gefragt: ihre Züge liegen als Fächer zu dicht für den Finger.
// name = „Zeige Lig. X“, fn = „Welches Band: <Funktion>?“
export function lqQuestions(set) {
  const asked = lqLigs(set).filter((l) => !l.teil);
  return [
    ...asked.map((lig) => ({ id: 'lm:lig:' + lig.id, kind: 'name', lig, ans: lqAnswer(lig.id) })),
    ...asked.map((lig) => ({ id: 'lm:ligfn:' + lig.id, kind: 'fn', lig, ans: lqAnswer(lig.id) })),
  ];
}

const mix = (arr, rand) => arr.map((x) => [rand(), x]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);

// Eine Runde: bis zu 6 Namensfragen, aufgefüllt mit Funktionsfragen (höchstens 10; kleine Regionen: jedes Band je einmal).
// only = nur diese Frage-IDs (Fehler wiederholen); pick(arr, n) = gewichtete Auswahl (schwache/neue zuerst)
export function lqBuild(set, { only = null, pick = (arr, n) => arr.slice(0, n), rand = Math.random } = {}) {
  const all = lqQuestions(set);
  if (only) return mix(all.filter((q) => only.includes(q.id)), rand);
  const names = pick(all.filter((q) => q.kind === 'name'), LQ_NAMES);
  const fns = pick(all.filter((q) => q.kind === 'fn'), LQ_ROUNDS - names.length);
  return mix([...names, ...fns], rand);
}

// tapped = ID des angetippten Bands (bei Teilen die ID des Teils)
export const lqJudge = (q, tapped) => !!tapped && q.ans.includes(tapped);

// Mehrere Bänder unter dem Finger (liegen aus der Blickrichtung hintereinander, z. B. die Kreuzbänder an der Kreuzung):
// ist das gefragte dabei, zählt es – sonst das vorderste
export const lqTapped = (q, ids) => (ids || []).find((id) => q.ans.includes(id)) || (ids || [])[0] || null;

// Angetippter Teil → Band, dessen Name gezeigt wird (Pars tibiocalcanea → Lig. deltoideum), sonst das Band selbst
export function lqNamed(id) {
  const l = LIGAMENTS.find((x) => x.id === id);
  return l ? LIGAMENTS.find((x) => x.id === l.teil) || l : null;
}

// Region zu einem Gelenk, Band oder Knochen (für den Knopf im Blatt); null = dort gibt es kein Bänder-Quiz
export function lqSetOf(id) {
  const lig = LIGAMENTS.find((l) => l.id === id);
  const joint = lig ? lig.gelenk : id;
  for (const [set, joints] of Object.entries(LQ_SETS)) if (joints.includes(joint)) return set;
  for (const set of Object.keys(LQ_SETS)) if (lqLigs(set).some((l) => l.knochen.includes(id))) return set;
  return null;
}
