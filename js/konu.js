// „Günün konu tekrarı“: jeden Tag eine Lektion wiederholen (lesen → erklären → kurzer Test).
// Reine Logik ohne Importe: Auswahl der Lektion, der Kernaussagen und der Fragen;
// ordnet außerdem die knappen ✗-Fehler aus Notion der passenden Lektion/Kernaussage zu.

export const KONU_FACTS = 5; // Kernaussagen pro Tag
export const KONU_QS = 5;    // Fragen pro Tag
export const KONU_GOOD = 0.8;
const GAP_GOOD = 14, GAP_WEAK = 2; // Tage Pause nach gutem / schwachem Ergebnis
const MIN_HIT = 0.3;               // so viel vom Fehler muss in der Aussage vorkommen (nach Seltenheit gewichtet)

const STOP = new Set(('aber alle allein alles also auch auf aus bei beim beide beiden dann dass deine dem den der des die dies diese diesen dieser doch durch eher eine einem einen einer eines etwas für gegen haben hat ihre immer ist jede jeder jedes kann kein keine können man mehr meist merke mit nach nicht noch nur oder ohne schon sehr sein sich sie sind über und unter viele vom von vor war was welche welcher welches wenn wer werden wie wird wo zum zur zwischen beispiel bzw folie nennen lehrerin').split(' '));

// Wortstämme: klein, ohne Akzente, ab 3 Zeichen; lange Wörter auf 7 Zeichen gekürzt (Ranvier-Schnürringen ≈ Ranvier-Schnürringe)
export function stems(text) {
  const w = String(text || '').toLocaleLowerCase('de').normalize('NFC').split(/[^a-zäöüß0-9]+/);
  return new Set(w.filter((x) => x.length >= 3 && !STOP.has(x) && !/^\d+$/.test(x)).map((x) => x.slice(0, 7)));
}

export const mistakeText = (f) => (f.seg ? f.seg.map((s) => s.t).join('') : [f.q, f.a].filter(Boolean).join(' '));

// Suchindex über alle Kernaussagen und Fragen
export function buildIndex(lessons) {
  const items = [];
  for (const l of lessons) {
    l.kern.forEach((k, i) => items.push({ les: l.id, fach: l.fach, kern: i, st: stems(k.de) }));
    l.mcq.forEach((q) => items.push({ les: l.id, fach: l.fach, kern: -1, st: stems(`${q.q} ${q.o[0]} ${q.x || ''}`) }));
  }
  const df = new Map();
  for (const it of items) for (const s of it.st) df.set(s, (df.get(s) || 0) + 1);
  return { items, idf: (s) => Math.log((items.length + 1) / ((df.get(s) || 0) + 1)) };
}

// Fehler → { les, kern } der ähnlichsten Aussage im selben Fach (kern −1: nur eine Frage passt); null = nichts Passendes
export function matchMistake(f, index) {
  const own = [...stems(mistakeText(f))];
  const total = own.reduce((n, s) => n + index.idf(s), 0);
  if (!total) return null;
  let best = null, bestKern = null;
  for (const it of index.items) {
    if (it.fach !== f.fach) continue;
    const hit = own.filter((s) => it.st.has(s));
    const score = hit.reduce((n, s) => n + index.idf(s), 0) / total;
    if (hit.length < Math.min(2, own.length) || score < MIN_HIT) continue;
    if (!best || score > best.score) best = { ...it, score };
    if (it.kern >= 0 && (!bestKern || score > bestKern.score)) bestKern = { ...it, score };
  }
  if (!best) return null;
  // eine Kernaussage ist hilfreicher als eine Frage, wenn sie fast genauso gut passt
  const m = bestKern && bestKern.score >= best.score * 0.75 ? bestKern : best;
  return { les: m.les, kern: m.kern };
}

// Alle Fehler nach Lektion: { [lektion]: [{ f, kern }] }
export function mistakesByLesson(fehler, lessons) {
  const index = buildIndex(lessons);
  const out = Object.create(null);
  for (const f of fehler) {
    const m = matchMistake(f, index);
    if (m) (out[m.les] = out[m.les] || []).push({ f, kern: m.kern });
  }
  return out;
}

// Abgeschlossene Wiederholungen aus den Tagen lesen: { [lektion]: { last, pct, n } }
export function konuHistory(days) {
  const out = Object.create(null);
  for (const d of Object.keys(days || {}).sort()) {
    const k = days[d] && days[d].konu;
    if (!k || !k.les || !(k.n > 0)) continue;
    out[k.les] = { last: d, pct: k.r / k.n, n: ((out[k.les] || {}).n || 0) + 1 };
  }
  return out;
}

const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const isWeak = (q) => !!q && q.w > 0 && (q.st || 0) < 2;

// Lektion des Tages. qids(l) = Frage-ids der Lektion, quiz = Lernstand der Fragen
export function pickKonu(lessons, { today, days = {}, quiz = {}, mistakes = {}, qids, exam = [], school = [] }) {
  const pool = lessons.filter((l) => l.kern.length >= 3 && l.mcq.length >= 3);
  if (!pool.length) return null;
  const hist = konuHistory(days);
  const lastDay = Object.values(hist).map((h) => h.last).sort().pop();
  const lastFach = lastDay && (pool.find((l) => l.id === days[lastDay].konu.les) || {}).fach;
  const rows = pool.map((l, i) => {
    const h = hist[l.id];
    const age = h ? dayDiff(h.last, today) : Infinity;
    const weak = qids(l).filter((id) => isWeak(quiz[id])).length;
    const fresh = l.created && !h && dayDiff(String(l.created).slice(0, 10), today) <= 10;
    const score = Math.min((mistakes[l.id] || []).length, 3) * 2 + Math.min(weak, 4)
      + (fresh ? 4 : 0)                              // neue Themen dürfen nicht untergehen
      + (h && h.pct < KONU_GOOD ? 3 : 0)
      + (exam.includes(l.fach) ? 3 : 0) + (school.includes(l.fach) ? 2 : 0)
      - (l.fach === lastFach ? 3 : 0);               // Fächer abwechseln
    return { l, i, age, score, free: !h || age >= (h.pct < KONU_GOOD ? GAP_WEAK : GAP_GOOD) };
  });
  const free = rows.filter((r) => r.free);
  if (free.length) return free.sort((a, b) => b.score - a.score || (b.age === a.age ? a.i - b.i : b.age - a.age))[0].l;
  return rows.sort((a, b) => b.age - a.age)[0].l; // alles frisch wiederholt: die älteste
}

// Kernaussagen des Tages (Indizes in Unterrichtsreihenfolge): Fehlerstellen zuerst, Rest rollt bei jeder Wiederholung weiter
export function pickFacts(l, own = [], round = 0, n = KONU_FACTS) {
  const len = l.kern.length;
  const out = [...new Set(own.map((m) => m.kern).filter((i) => i >= 0 && i < len))].slice(0, 3);
  for (let k = 0; k < len && out.length < Math.min(n, len); k++) {
    const i = (round * n + k) % len;
    if (!out.includes(i)) out.push(i);
  }
  return out.sort((a, b) => a - b);
}

// Fachbegriffe der Lektion, die in den gezeigten Aussagen vorkommen – sollen beim Erklären benutzt werden
export function keyTerms(l, facts, max = 6) {
  const text = facts.map((i) => l.kern[i].de).join(' ').toLocaleLowerCase('de');
  const out = [];
  for (const v of l.vocab) {
    const w = v.de.replace(/\|/g, '').replace(/^(der|die|das)\s+/i, '').replace(/\s*[(,;/].*$/, '').trim();
    if (w.length >= 3 && text.includes(w.toLocaleLowerCase('de')) && !out.includes(w)) out.push(w);
    if (out.length === max) break;
  }
  return out;
}

// Fragen des Tages: falsch beantwortete und zu den gelesenen Aussagen passende zuerst, sichere zuletzt
export function pickQuestions(qs, { quiz = {}, facts = [], n = KONU_QS, rnd = Math.random }) {
  const read = facts.map(stems);
  return qs.map((q) => {
    const s = quiz[q.id];
    const st = stems(`${q.q} ${q.o[0]}`);
    const fit = Math.max(0, ...read.map((r) => [...st].filter((x) => r.has(x)).length));
    return { q, p: (isWeak(s) ? 4 : 0) + Math.min(fit, 4) + (!s ? 1 : 0) - (s && (s.st || 0) >= 2 ? 3 : 0) + rnd() * 0.9 };
  }).sort((a, b) => b.p - a.p).slice(0, n).map((x) => x.q);
}
