// Oberfläche zu „Soruyu çöz“ (Logik in js/frage.js): Analyse-Formular vor der Antwort, richtige Analyse,
// Antwortgerüst je Teil mit Pflichtbegriffen, Prüfung vor der Musterlösung, Fehlerart, Übung „Soru dili“.
// Genutzt von js/app.js (offene Fragen, Test) und js/oral.js (mündlich).
import { t } from './i18n.js';
import './strings.js';
import { OPS, opByKey, signalByKey, slots, checkAnalyse, checkAnswer, drillTasks } from './frage.js';
import { containsFuzzy } from './fuzzy.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opName = (k) => (opByKey(k) ? opByKey(k).de : t('op.none'));
const letter = (j) => 'abcdef'[j] || '';

// Fragetext mit hervorgehobenen Operatoren und Signalwörtern (für die Anzeige NACH der eigenen Analyse)
export function markQuestion(text, a) {
  let h = esc(text);
  const verbs = [...new Set(a.parts.map((p) => p.verb).filter(Boolean))];
  for (const v of verbs) h = h.replace(new RegExp(`(^|[\\s,;(])(${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=[\\s,.:;!?])`, 'gi'), '$1<b class="fa-op">$2</b>');
  for (const k of a.signals) {
    const s = signalByKey(k);
    if (s) h = h.replace(new RegExp(s.re.source, 'gi'), (m) => `<u class="fa-sw">${m}</u>`);
  }
  return h;
}

// ───── 1. Eigene Analyse (Antwortfeld noch gesperrt) ─────
export function formHtml() {
  const chips = (key, from, to) => `<div class="chips" data-fa="${key}">${Array.from({ length: to - from + 1 }, (_, i) => `<button class="chip" data-v="${from + i}">${from + i}</button>`).join('')}</div>`;
  return `<div class="card fa-box" id="faForm">
    <div class="eyebrow">${t('fa.title')}</div>
    <p class="muted small" style="margin:4px 0 0">${t('fa.sub')}</p>
    <h3>${t('fa.qParts')}</h3>${chips('n', 1, 5)}
    <h3>${t('fa.qOps')}</h3><div id="faOps"><div class="muted small">–</div></div>
    <h3>${t('fa.qItems')}</h3>${chips('items', 1, 15)}
    <div id="faMsg" class="muted small" style="margin-top:8px"></div>
    <button class="btn block" id="faShow" style="margin-top:10px">${t('fa.show')}</button>
  </div>`;
}
// root = Element mit formHtml(); onDone(mine, check) nach „Analizi göster“
export function mountForm(root, a, onDone) {
  const mine = { n: 0, ops: [], items: 0 };
  const opsBox = root.querySelector('#faOps');
  const drawOps = () => {
    opsBox.innerHTML = Array.from({ length: mine.n }, (_, i) => `<div style="margin:6px 0"><div class="small"><b>${t('fa.partN', { n: i + 1 })}</b></div>
      <div class="chips" data-op="${i}">${OPS.map((o) => `<button class="chip${mine.ops[i] === o.k ? ' on' : ''}" data-k="${o.k}" lang="de">${esc(o.de)}</button>`).join('')}</div></div>`).join('');
    opsBox.querySelectorAll('[data-op]').forEach((row) => row.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
      mine.ops[+row.dataset.op] = b.dataset.k;
      row.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('on', x === b));
    })));
  };
  root.querySelectorAll('[data-fa]').forEach((row) => row.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => {
    mine[row.dataset.fa] = +b.dataset.v;
    row.querySelectorAll('[data-v]').forEach((x) => x.classList.toggle('on', x === b));
    if (row.dataset.fa === 'n') { mine.ops = mine.ops.slice(0, mine.n); drawOps(); }
  })));
  root.querySelector('#faShow').addEventListener('click', () => {
    const ops = mine.ops.slice(0, mine.n);
    if (!mine.n || !mine.items || ops.length < mine.n || ops.some((x) => !x)) { root.querySelector('#faMsg').textContent = t('fa.pickAll'); return; }
    const res = { ...mine, ops };
    onDone(res, checkAnalyse(a, res));
  });
}

// ───── 2. Richtige Analyse ─────
function partHtml(p, i, a) {
  const op = p.op ? `<b class="fa-op" lang="de">${esc(p.verb)}</b>` : '';
  const bits = [];
  if (p.count) bits.push(t('fa.count', { n: p.count }));
  if (p.pts) bits.push(t('fa.partPts', { n: p.pts }));
  bits.push(...p.flags.map((f) => t('fa.flag.' + f)));
  const extra = [];
  if (p.ctx) extra.push(`<div class="muted small" lang="de">${t('fa.context', { x: esc(p.ctx) })}</div>`);
  if (p.objects && p.objects.length) extra.push(`<div class="small">${t('fa.objects', { x: `<span lang="de">${esc(p.objects.join(' · '))}</span>` })}</div>`);
  if (p.criteria && p.criteria.length) {
    extra.push(`<div class="small">${t('fa.criteria', { x: `<span lang="de">${esc(p.criteria.join(' · '))}</span>` })}</div>`);
    const nObj = p.objects.length === 1 && p.count ? p.count : p.objects.length;
    extra.push(`<div class="small"><b>${t('fa.matrix', { a: nObj, b: p.criteria.length, n: nObj * p.criteria.length })}</b></div>`);
  }
  if (p.groups && p.groups.length) extra.push(`<div class="small">${t('fa.groups', { x: `<span lang="de">${esc(p.groups.join(' · '))}</span>` })}</div>`);
  if (p.aspects && p.aspects.length) extra.push(`<div class="small">${t('fa.aspects', { x: p.aspects.map((x, j) => `<span lang="de">${letter(j)}) ${esc(x)}</span>`).join(' · ') })}</div>`);
  return `<li style="margin:8px 0">${op} <span lang="de">${esc(p.text)}</span>${bits.length ? ` <span class="muted small">· ${bits.map(esc).join(' · ')}</span>` : ''}
    <div class="small">→ ${esc(t('op.' + (p.op || 'none')))}</div>
    ${p.op ? `<div class="muted small">${esc(t('opn.' + p.op))}</div>` : ''}${extra.join('')}</li>`;
}
export function analysisHtml(q, a, mine, check) {
  const head = !mine ? '' : check.ok
    ? `<div class="fa-res good"><b>${t('fa.right')}</b></div>`
    : `<div class="fa-res bad"><b>${t('fa.wrong')}</b>
        ${check.partsOk ? '' : `<div class="small">${t('fa.wrongParts', { m: mine.n, n: a.parts.length })}</div>`}
        ${check.opsOk ? '' : `<div class="small">${t('fa.wrongOps', { x: `<span lang="de">${a.parts.map((p, i) => `${i + 1}. ${esc(opName(mine.ops[i]))} → ${esc(opName(p.op))}`).join(' · ')}</span>` })}</div>`}
        ${check.itemsOk ? '' : `<div class="small">${t('fa.wrongItems', { m: mine.items, n: a.items })}</div>`}</div>`;
  const guess = a.guess ? `<div class="muted small" style="margin-top:6px">${t('fa.guess')} ${a.why.map((w) => esc(t('fa.why.' + w))).join(' ')}</div>` : '';
  const sig = a.signals.length ? `<h3>${t('fa.signals')}</h3>${a.signals.map((k) => `<div class="small"><b lang="de">${esc(signalByKey(k).de)}</b> – ${esc(t('sw.' + k))}</div>`).join('')}` : '';
  const terms = a.terms.length ? `<h3>${t('fa.terms', { n: a.terms.length })}</h3><div>${a.terms.map((x) => `<span class="kw" lang="de">${esc(x)}</span>`).join('')}</div>` : '';
  return `<div class="card fa-box">
    ${head}${guess}
    <div class="question" style="margin-top:10px" lang="de">${markQuestion(q.q, a)}</div>
    ${q.qtr ? `<div class="tr-box small">${t('fa.tr')} ${esc(q.qtr)}</div>` : ''}
    <h3>${t('fa.analysis')}</h3>
    <div class="small"><b>${a.points ? t('fa.points', { n: a.items }) : t('fa.itemsGuess', { n: a.items })}</b></div>
    <ol class="fa-parts" style="padding-left:20px;margin:6px 0 0">${a.parts.map((p, i) => partHtml(p, i, a)).join('')}</ol>
    ${sig}${terms}
  </div>`;
}

// ───── 3. Antwortgerüst: ein Feld je Teil (bzw. Unterpunkt), Pflichtbegriffe darüber ─────
export function scaffoldHtml(a, draft = []) {
  const sl = slots(a);
  return `<div class="card" id="faWrite">
    <div class="eyebrow">${t('fa.write')}</div>
    ${a.terms.length ? `<div class="small" style="margin-top:6px">${t('fa.terms', { n: a.terms.length })}</div><div id="faTerms">${a.terms.map((x, i) => `<span class="kw miss" data-term="${i}" lang="de">${esc(x)}</span>`).join('')}</div>` : ''}
    ${sl.map((s, k) => {
      const p = a.parts[s.part];
      const label = `${t('fa.partN', { n: s.part + 1 })}${s.sub >= 0 ? letter(s.sub) : ''} · ${p.op ? esc(p.verb) + ' – ' : ''}${esc(s.label)}`;
      return `<label class="small" style="display:block;margin-top:10px" lang="de"><b>${label}</b></label><textarea data-slot="${k}" rows="3" lang="de">${esc(draft[k] || '')}</textarea>`;
    }).join('')}
  </div>`;
}
export function mountScaffold(root, a, onInput) {
  const areas = [...root.querySelectorAll('[data-slot]')];
  const update = () => {
    const texts = areas.map((x) => x.value);
    const res = checkAnswer(a, texts, containsFuzzy);
    root.querySelectorAll('[data-term]').forEach((el) => {
      const hit = res.termHit(a.terms[+el.dataset.term]);
      el.classList.toggle('hit', hit);
      el.classList.toggle('miss', !hit);
    });
    if (onInput) onInput(texts);
  };
  areas.forEach((x) => x.addEventListener('input', update));
  update();
  return () => areas.map((x) => x.value);
}

// ───── 4. Prüfung vor der Musterlösung ─────
export function answerCheck(a, texts) { return checkAnswer(a, texts, containsFuzzy); }
export function checkHtml(a, res) {
  const sl = slots(a);
  const name = (i) => `${sl[i].part + 1}${sl[i].sub >= 0 ? letter(sl[i].sub) : ''}`;
  const lines = [];
  if (a.terms.length) lines.push(res.missingTerms.length ? `<div class="bad-text">${t('fa.missTerms', { x: `<span lang="de">${esc(res.missingTerms.join(', '))}</span>` })}</div>` : `<div class="good-text">${t('fa.allTerms')}</div>`);
  lines.push(res.emptyParts.length ? `<div class="bad-text">${t('fa.emptyParts', { x: res.emptyParts.map(name).join(', ') })}</div>` : `<div class="good-text">${t('fa.noEmpty')}</div>`);
  lines.push(res.short ? `<div class="bad-text">${t('fa.short', { c: res.count, n: a.items })}</div>` : `<div class="good-text">${t('fa.enough', { c: res.count, n: a.items })}</div>`);
  return `<div class="card fa-box"><div class="eyebrow">${t('fa.before')}</div><div class="small" style="margin-top:6px">${lines.join('')}</div></div>`;
}

// ───── 5. Fehlerart ─────
export function typeHtml(sug) {
  return `<h3>${t('fa.type')}</h3><div class="chips" id="faType">${['a', 'b', 'c', ''].map((k) => `<button class="chip${sug === k ? ' on' : ''}" data-ty="${k}">${t(k ? 'fa.type.' + k : 'fa.type.none')}</button>`).join('')}</div>`;
}
export function mountType(root, sug, onPick) {
  let cur = sug;
  root.querySelectorAll('[data-ty]').forEach((b) => b.addEventListener('click', () => {
    cur = b.dataset.ty;
    root.querySelectorAll('[data-ty]').forEach((x) => x.classList.toggle('on', x === b));
    if (onPick) onPick(cur);
  }));
  return () => cur;
}

// ───── 6. Übung „Soru dili“: Testfragen nur zum Fragetext ─────
// pool = offene Fragen [{ id, q, cat }], k = Anzahl, weak = store.fwords (oft falsch verstandene Wörter zuerst)
// Ergebnis im Format der Testfragen ({ o, a: 0 } – quizgen.prepare mischt die Optionen); id beginnt mit „SD:“
export function drillQuiz(pool, k, weak = {}, rnd = Math.random) {
  const tasks = [];
  const qs = [...pool].sort(() => rnd() - 0.5).slice(0, Math.max(k * 3, 8));
  for (const q of qs) tasks.push(...drillTasks(q, rnd));
  // oft falsch verstandene Operatoren/Signalwörter zuerst, sonst Abwechslung der Aufgabentypen
  const w = (x) => (x.type === 'op' ? (weak['op:' + x.answer] || {}).n || 0 : x.type === 'signal' ? (weak['sw:' + x.answer] || {}).n || 0 : 0);
  const out = [];
  const used = new Set();
  const order = tasks.map((x) => ({ x, s: w(x) + rnd() })).sort((p, q) => q.s - p.s).map((y) => y.x);
  for (const type of ['parts', 'op', 'signal', 'items', 'op', 'signal', 'parts']) {
    if (out.length >= k) break;
    const x = order.find((y) => y.type === type && !used.has(y.qid + y.type));
    if (x) { used.add(x.qid + x.type); out.push(x); }
  }
  for (const x of order) { if (out.length >= k) break; if (!used.has(x.qid + x.type)) { used.add(x.qid + x.type); out.push(x); } }
  return out.map((x) => drillItem(x, rnd)).filter(Boolean);
}
const others = (all, right, n, rnd) => all.filter((x) => x !== right).sort(() => rnd() - 0.5).slice(0, n);
function drillItem(x, rnd) {
  const base = { cat: 'Soru dili', badge: t('sd.tag'), a: 0 };
  const quote = `„${x.q}“`;
  if (x.type === 'parts') {
    const right = x.answer;
    const wrong = [1, 2, 3, 4].filter((n) => n !== right).slice(0, 3);
    return { ...base, id: `SD:parts:${x.qid}`, q: `${quote} – ${t('sd.parts')}`, o: [right, ...wrong].map((n) => t('sd.partsN', { n })),
      x: t('sd.xParts', { x: x.a.parts.map((p, i) => `${i + 1}. ${p.verb} ${p.text}`).join(' | ') }) };
  }
  if (x.type === 'op') {
    const keys = OPS.map((o) => o.k);
    return { ...base, id: `SD:op:${x.answer}:${x.qid}`, q: `${quote} – ${t('sd.op', { n: x.part + 1, v: x.verb })}`,
      o: [x.answer, ...others(keys, x.answer, 3, rnd)].map((k) => t('op.' + k)), x: `${x.verb}: ${t('opn.' + x.answer)}` };
  }
  if (x.type === 'signal') {
    const s = signalByKey(x.answer);
    const keys = ['hinsichtlich', 'jeweils', 'zujeder', 'sowie', 'zusaetzlich', 'modell', 'wesentlich', 'zeitrahmen', 'reihenfolge', 'funktionsweise', 'bedeutung',
      'aufrechterhaltung', 'ablauf', 'unterteilt', 'hauptort', 'eigeneworte', 'ebenfalls', 'erregungsweiterleitung', 'unterschied', 'kurz', 'beispiel'];
    return { ...base, id: `SD:sw:${x.answer}:${x.qid}`, q: `${quote} – ${t('sd.signal', { w: s.de })}`,
      o: [x.answer, ...others(keys, x.answer, 3, rnd)].map((k) => t('sw.' + k)), x: `${s.de}: ${t('sw.' + x.answer)}` };
  }
  if (x.type === 'items') {
    const p = x.answer;
    const wrong = [...new Set([Math.max(1, Math.ceil(p / 3)), Math.max(1, p - 3), p + 3, p * 2].filter((n) => n !== p && n > 0))].slice(0, 3);
    return { ...base, id: `SD:items:${x.qid}`, q: `${quote} – ${t('sd.items')}`, o: [p, ...wrong].map((n) => t('sd.n', { n })), x: t('sd.xItems', { n: p }) };
  }
  return null;
}
// Was bei einer falschen Übung als „falsch verstanden“ gezählt wird
export const drillWords = (id) => { const m = String(id).match(/^SD:(op|sw):([a-z]+):/); return m ? [`${m[1]}:${m[2]}`] : []; };
export const isDrill = (q) => !!q && String(q.id || '').startsWith('SD:');
