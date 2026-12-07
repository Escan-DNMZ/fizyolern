// „Kas turu“: Muskelgruppen wie im Spiel „Noktayı bul“ lernen. Pro Runde: Ursprung/Ansatz am 3D-Modell antippen,
// Fakten (Ursprung, Ansatz, Innervation, Funktion) und Klinik (Sport, Pathologie, Symptom → welcher Muskel?) als Auswahl.
// Reine Logik ohne Importe und ohne DOM, damit sie in Node testbar ist. Fragen-ids beginnen mit „lm:“ (3D-Quiz).

// Feste Gruppen (Reihenfolge wie im Unterricht); der Rest entsteht automatisch aus den Regionen (je 5 Muskeln)
export const MQ_FIXED = [
  { key: 'hueft-aussen', de: 'Äußere Hüftmuskeln (vertikal)', bones: ['os_coxae', 'sacrum', 'femur'],
    ids: ['gluteus_maximus', 'gluteus_medius', 'gluteus_minimus', 'tensor_fasciae_latae', 'piriformis'] },
];
// Knochen, die das Modell für eine Region zeigt
export const MQ_BONES = {
  Hüfte: ['os_coxae', 'sacrum', 'femur'], Becken: ['os_coxae', 'sacrum', 'femur'], Bein: ['os_coxae', 'femur', 'tibia', 'fibula', 'patella'],
  Fuß: ['tibia', 'fibula', 'talus', 'calcaneus', 'pes'], Schulter: ['scapula', 'humerus', 'clavicula'], Arm: ['scapula', 'humerus', 'radius', 'ulna'],
  Hand: ['radius', 'ulna', 'carpus', 'manus'], Rumpf: ['hws', 'bws', 'lws', 'sacrum', 'os_coxae'], Rücken: ['hws', 'bws', 'lws', 'sacrum', 'os_coxae', 'scapula'],
  Hals: ['hws', 'clavicula'], Kopf: ['hws'],
};
export const MQ_CHUNK = 5;
export const MQ_ROUNDS = 12;

const slug = (s) => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-');

// Alle Gruppen: feste zuerst, dann jede Region in Portionen („Hüfte 1“, „Hüfte 2“ …)
export function mqSets(muscles) {
  const sets = MQ_FIXED.map((s) => ({ ...s }));
  const by = new Map();
  for (const m of muscles) { if (!by.has(m.region)) by.set(m.region, []); by.get(m.region).push(m.id); }
  for (const [region, ids] of by) {
    const n = Math.ceil(ids.length / MQ_CHUNK);
    for (let k = 0; k < n; k++) {
      sets.push({ key: `${slug(region)}-${k + 1}`, de: n > 1 ? `${region} ${k + 1}` : region, bones: MQ_BONES[region] || [], ids: ids.slice(k * MQ_CHUNK, (k + 1) * MQ_CHUNK) });
    }
  }
  return sets;
}
export const mqSetOf = (sets, mid) => sets.find((s) => s.ids.includes(mid)) || null;

const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const nerve = (s) => norm(String(s || '').replace(/\(.*?\)/g, '')); // „N. gluteus superior (L4–S1)“ → Nerv ohne Segmente
export const mqName = (m) => m.la.replace(/\s*\(.*\)$/, '');
const FIELDS = ['o', 'i', 'inn', 'f'];

// Alle möglichen Fragen einer Gruppe. lms = Knochenpunkte auf den gezeigten Knochen (mit o/i-Listen)
export function mqQuestions(set, { muscles, lms = [], klinik = [] }) {
  const ms = set.ids.map((id) => muscles.find((m) => m.id === id)).filter(Boolean);
  const qs = [];
  for (const m of ms) {
    for (const role of ['o', 'i']) {
      const ans = lms.filter((l) => (l[role] || []).includes(m.id));
      if (ans.length) qs.push({ id: `lm:${role}:${m.id}`, kind: role, m, ans });
    }
    for (const f of FIELDS) if (m[f]) qs.push({ id: `lm:mq:${f}:${m.id}`, kind: 'mc', f, m });
  }
  for (const it of klinik) {
    const fit = ms.filter((m) => it.m.includes(m.id));
    if (fit.length) qs.push({ id: `lm:mq:k:${it.id}`, kind: 'mc', f: 'k', it, fit });
  }
  return qs;
}

// Auswahlmöglichkeiten: richtige Antwort + bis zu 3 andere (zuerst aus der Gruppe, dann aus der Region, dann von überall)
export function mqOptions(q, set, muscles, rnd = Math.random) {
  const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const inSet = (m) => set.ids.includes(m.id);
  let right, others;
  if (q.f === 'k') {
    const m = shuffle(q.fit)[0];
    right = mqName(m);
    const ok = (x) => !q.it.m.includes(x.id);
    const region = q.fit[0].region;
    others = [...shuffle(muscles.filter((x) => inSet(x) && ok(x))), ...shuffle(muscles.filter((x) => !inSet(x) && ok(x) && x.region === region))].map(mqName);
  } else {
    const key = q.f === 'inn' ? nerve : norm;
    right = q.m[q.f];
    const rk = key(right);
    const pool = [...shuffle(muscles.filter((x) => inSet(x) && x !== q.m)), ...shuffle(muscles.filter((x) => !inSet(x) && x.region === q.m.region)), ...shuffle(muscles.filter((x) => !inSet(x) && x.region !== q.m.region))];
    const seen = new Set([rk]);
    others = [];
    for (const x of pool) {
      const v = x[q.f];
      if (!v || seen.has(key(v))) continue;
      seen.add(key(v));
      others.push(v);
    }
  }
  const opts = shuffle([right, ...others.slice(0, 3)]);
  return { opts, ans: opts.indexOf(right) };
}

// Eine Runde: bis zu 3 Antipp-Fragen, bis zu 5 Klinik-Fragen, Rest Fakten; pick(arr, n) wählt schwache/neue bevorzugt
export function mqBuild(all, set, muscles, { n = MQ_ROUNDS, only = null, pick, rnd = Math.random } = {}) {
  const take = pick || ((arr, k) => arr.slice(0, k));
  let qs;
  if (only) qs = all.filter((q) => only.includes(q.id));
  else {
    const tap = take(all.filter((q) => q.kind !== 'mc'), 3);
    const kl = take(all.filter((q) => q.f === 'k'), 5);
    const facts = take(all.filter((q) => q.kind === 'mc' && q.f !== 'k'), n - tap.length - kl.length);
    qs = [...tap, ...kl, ...facts];
  }
  for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
  return qs.map((q) => (q.kind === 'mc' ? { ...q, ...mqOptions(q, set, muscles, rnd) } : q));
}

// Anteil der Fragen einer Gruppe, die zuletzt zweimal in Folge richtig waren (0…1)
export function mqProgress(all, quiz) {
  if (!all.length) return 0;
  return all.filter((q) => (quiz[q.id] || {}).st >= 2).length / all.length;
}
// Gruppe für die Tagesaufgabe: die erste, die noch nicht zu 80 % sitzt; sonst reihum nach Tag
export function mqNextSet(sets, progressOf, dayNo = 0) {
  return sets.find((s) => progressOf(s) < 0.8) || sets[dayNo % sets.length] || null;
}
