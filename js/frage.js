// „Soruyu çöz“: Aufbau einer offenen Prüfungsfrage aus dem Fragetext ablesen – Operatoren (Nenne, Erkläre …),
// Teile, Punkte, vorgegebene Fachbegriffe, Vergleichskriterien und typische Signalwörter (hinsichtlich, jeweils …).
// Reine Logik: diese Datei importiert nichts (wie stil.js), damit store.js, quizgen.js und die Tests sie laden können.
// Texte für die Oberfläche (türkische Bedeutungen, Hinweise) stehen in js/strings.js unter op.* / opn.* / sw.*.
// Die App erzeugt keine Fragen: alles hier wird nur aus dem Text der Notion-Fragen abgelesen.

// ───── Operatoren: Verbformen (du / Sie) ─────
// Reihenfolge = Reihenfolge der Auswahl in der Oberfläche
export const OPS = [
  { k: 'nenne', de: 'Nenne', forms: ['nenne', 'nennen sie', 'gib', 'geben sie', 'zähle', 'zählen sie'] },
  { k: 'beschreibe', de: 'Beschreibe', forms: ['beschreibe', 'beschreiben sie', 'stelle', 'stellen sie', 'schildere', 'schildern sie'] },
  { k: 'erklaere', de: 'Erkläre', forms: ['erkläre', 'erklären sie'] },
  { k: 'erlaeutere', de: 'Erläutere', forms: ['erläutere', 'erläutern sie'] },
  { k: 'vergleiche', de: 'Vergleiche', forms: ['vergleiche', 'vergleichen sie', 'unterscheide', 'unterscheiden sie', 'grenze', 'grenzen sie'] },
  { k: 'ordne', de: 'Ordne zu', forms: ['ordne', 'ordnen sie'] },
  { k: 'definiere', de: 'Definiere', forms: ['definiere', 'definieren sie'] },
  { k: 'begruende', de: 'Begründe', forms: ['begründe', 'begründen sie'] },
  { k: 'skizziere', de: 'Skizziere', forms: ['skizziere', 'skizzieren sie', 'zeichne', 'zeichnen sie'] },
  { k: 'beurteile', de: 'Beurteile', forms: ['beurteile', 'beurteilen sie', 'bewerte', 'bewerten sie'] },
];
export const opByKey = (k) => OPS.find((o) => o.k === k) || null;

// Fragewörter ohne Operator („Warum …?“, „Wie gehst du vor?“): Operator nur erschlossen → Analyse = Schätzung.
// ok = Operatoren, die bei der eigenen Analyse als richtig gelten
const QWORDS = [
  { re: /^(warum|weshalb|wieso)\b/i, op: 'begruende', ok: ['begruende', 'erklaere'] },
  { re: /^wozu\b/i, op: 'erklaere', ok: ['erklaere', 'begruende', 'nenne'] },
  { re: /^wie\b/i, op: 'beschreibe', ok: ['beschreibe', 'erklaere'] },
  { re: /^was\s+(bedeutet|versteht|ist|sind|heißt)\b/i, op: 'definiere', ok: ['definiere', 'erklaere', 'nenne'] },
  { re: /^was\s+haben\b.*\bgemeinsam/i, op: 'nenne', ok: ['nenne', 'vergleiche'] },
  { re: /^(was|welche[rsmn]?|wann|wo|wofür|womit|wodurch)\b/i, op: 'nenne', ok: ['nenne', 'beschreibe'] },
];

// ───── Signalwörter: Wörter in der Frage, die festlegen, WAS und WIE VIEL geschrieben werden muss ─────
// k = Schlüssel für die Texte (sw.<k> in strings.js), de = Anzeige, re = Erkennung im Fragetext
export const SIGNALS = [
  { k: 'hinsichtlich', de: 'hinsichtlich', re: /\bhinsichtlich\b/i },
  { k: 'jeweils', de: 'jeweils / jeweilig / je', re: /\b(jeweils|jeweilige[nmrs]?|mit je|je einen?|je einer|je eine[mn]?)\b/i },
  { k: 'zujeder', de: 'zu jeder / zu jedem', re: /\bzu jede[rmn]\b/i },
  { k: 'sowie', de: 'sowie', re: /\bsowie\b/i },
  { k: 'zusaetzlich', de: 'zusätzlich', re: /\bzusätzlich\b/i },
  { k: 'modell', de: 'mithilfe eines geeigneten Modells', re: /\b(mithilfe|anhand) (eines|des) (geeigneten )?modells\b/i },
  { k: 'wesentlich', de: 'wesentlich', re: /\bwesentliche[nmrs]?\b/i },
  { k: 'zeitrahmen', de: 'Zeitrahmen', re: /\bzeitrahmen\b/i },
  { k: 'reihenfolge', de: 'zeitliche Reihenfolge', re: /\b(zeitliche[nr]? )?reihenfolge\b/i },
  { k: 'funktionsweise', de: 'Funktionsweise', re: /\bfunktionsweise\b/i },
  { k: 'bedeutung', de: 'Bedeutung', re: /\bbedeutung\b/i },
  { k: 'aufrechterhaltung', de: 'Aufrechterhaltung', re: /\baufrechterhalt(ung|en)\b/i },
  { k: 'ablauf', de: 'Ablauf', re: /\bablauf\b/i },
  { k: 'unterteilt', de: 'unterteilt', re: /\bunterteil(t|en|ung)\b/i },
  { k: 'hauptort', de: 'Hauptort', re: /\bhauptort\b/i },
  { k: 'eigeneworte', de: 'in eigenen Worten', re: /\bin eigenen worten\b/i },
  { k: 'ebenfalls', de: 'ebenfalls (entscheidend)', re: /\bebenfalls\b/i },
  { k: 'erregungsweiterleitung', de: 'Erregungsweiterleitung', re: /\berregungs(weiter)?leitung/i },
  { k: 'unterschied', de: 'Unterschied', re: /\bunterschied(e|en)?\b/i },
  { k: 'kurz', de: 'kurz', re: /\bkurz\b/i },
  { k: 'beispiel', de: 'Beispiel', re: /\bbeispiel(e|en)?\b/i },
  { k: 'vorgehen', de: 'Wie gehst du vor?', re: /\bwie gehst du vor\b|\bvorgehen\b/i },
];
export const signalByKey = (k) => SIGNALS.find((s) => s.k === k) || null;

const NUM = { ein: 1, eine: 1, einen: 1, zwei: 2, beide: 2, beiden: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10 };
const ARTICLE = /^(der|die|das|den|dem|des|ein|eine|einen|einer|eines|ihre[nmrs]?|ihr|seine[nmrs]?|sein|dessen|deren)\s+/i;

// Abkürzungen mit Punkt schützen, damit „z. B.“ keinen Satz beendet
const ABBR = /\b(z\.\s?B|d\.\s?h|u\.\s?a|bzw|ca|ggf|evtl|inkl|max|min|vgl|bspw|Nr|usw|etc)\./g;
const protect = (s) => s.replace(ABBR, (m) => m.replace(/\./g, '․'));
const unprotect = (s) => s.replace(/․/g, '.');

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// „(9 Punkte)“, „(2 + 2 Punkte)“, „(3 P.)“ → { total, split }
export function parsePoints(text) {
  const m = String(text || '').match(/\((\d+(?:[.,]5)?(?:\s*\+\s*\d+(?:[.,]5)?)*)\s*(?:Punkte?|Pkt\.?|P\.?)\s*\)/i);
  if (!m) return null;
  const split = m[1].split('+').map((x) => Number(x.trim().replace(',', '.'))).filter((x) => x > 0);
  return split.length ? { total: split.reduce((a, b) => a + b, 0), split: split.length > 1 ? split : null } : null;
}

// Liste „A, B, C und D“ / „A sowie B und C“ → [A, B, C, D]
function splitList(s) {
  return clean(s).split(/\s*,\s*(?:und\s+|sowie\s+)?|\s+und\s+|\s+sowie\s+/).map((x) => x.trim()).filter(Boolean);
}

// „Verwende dabei die (Fach)begriffe X, Y und Z.“ → [X, Y, Z]; „systolischer und diastolischer Blutdruckwert“ → beide mit Nomen
export function parseTerms(text) {
  const m = String(text || '').match(/\bverwende(?:n sie)?\s+(?:dabei\s+)?(?:die\s+|folgende\s+|diese\s+)?(?:fach)?(?:begriffe?|wörter|fachwörter)\s*:?\s+([^.?!]+)[.?!]?/i);
  if (!m) return [];
  const list = splitList(m[1]);
  return list.map((x, i) => {
    const next = list[i + 1];
    // einzelnes Adjektiv vor „Adjektiv + Nomen“ → Nomen ergänzen
    if (/^[a-zäöüß-]+$/.test(x) && next && /^[a-zäöüß]/.test(next) && next.split(' ').length >= 2) return x + ' ' + next.split(' ').slice(1).join(' ');
    return x;
  }).slice(0, 30);
}

// Operator am Anfang eines Abschnitts erkennen → { op, verb, rest }
const OP_FORMS = OPS.flatMap((o) => o.forms.map((f) => ({ k: o.k, f }))).sort((a, b) => b.f.length - a.f.length);
const OP_RE = new RegExp(`(^|[\\s,;:(])(${OP_FORMS.map((x) => x.f.replace(/ /g, '\\s+')).join('|')})(?=[\\s,.:;!?]|$)`, 'gi');
const opOf = (word) => { const w = word.toLowerCase().replace(/\s+/g, ' '); const x = OP_FORMS.find((o) => o.f === w); return x ? x.k : null; };

// Anzahl („die drei Phasen“, „beide“, „4 Mechanismen“) im Objekt eines Teils
function countIn(s) {
  const m = clean(s).toLowerCase().match(/\b(\d{1,2}|ein|eine|einen|zwei|beide|beiden|drei|vier|fünf|sechs|sieben|acht|neun|zehn)\b\s+(?![a-zäöüß]*\s*(?:prozent|%))/);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? +m[1] : NUM[m[1]];
  // „ein/eine“ nur als Zahl, wenn ein Nomen folgt, das Mehrzahl-Teile hat – sonst nicht zählen
  return n && n > 1 ? n : null;
}

// Artikel/Possessiv weg; nach Genitiv-Artikel auch das Genitiv-s („ihres Sauerstoffbedarfs“ → „Sauerstoffbedarf“, „des Drucks“ → „Druck“)
const strip = (s) => {
  const x = clean(s);
  const gen = /^(des|eines|ihres|seines|dessen)\s+/i.test(x);
  const y = x.replace(ARTICLE, '').replace(ARTICLE, '');
  return gen && !/\s/.test(y) && y.length > 5 ? y.replace(/(?<=[^s])e?s$/, '') : y;
};

// Vergleich: „Vergleiche A, B und C hinsichtlich X, Y und Z“ bzw. „Unterschied zwischen A und B“
function compareOf(body) {
  const h = body.match(/^(.*?)\s+hinsichtlich\s+(.+)$/i);
  if (h) {
    const objects = splitList(h[1]).map(strip);
    const criteria = splitList(h[2].replace(/\s+der jeweiligen\s+\S+$/i, '')).map(strip);
    return { objects, criteria };
  }
  const z = body.match(/\bunterschied(?:e)?\s+zwischen\s+(.+?)(?:\s+(?:durch|in|an|bei|im)\s+.*)?$/i);
  if (z) return { objects: splitList(z[1]).map(strip), criteria: [] };
  return null;
}

// ───── Hauptfunktion ─────
// Ergebnis: { parts: [{ op, verb, text, count, criteria, objects, groups, flags, pts, implicit, ok }], points, pointsSplit,
//   terms, signals, items, guess, why }
export function analyse(question) {
  const raw = clean(question);
  const pts = parsePoints(raw);
  const terms = parseTerms(raw);
  // Punkte und „Verwende dabei …“ gehören nicht zu den Teilen
  let body = raw.replace(/\((\d+(?:[.,]5)?(?:\s*\+\s*\d+(?:[.,]5)?)*)\s*(?:Punkte?|Pkt\.?|P\.?)\s*\)/gi, ' ')
    .replace(/\bverwende(?:n sie)?\s+(?:dabei\s+)?(?:die\s+|folgende\s+|diese\s+)?(?:fach)?(?:begriffe?|wörter|fachwörter)\s*:?\s+[^.?!]+[.?!]?/gi, ' ');
  body = protect(clean(body));
  const sentences = body.split(/(?<=[.?!])\s+(?=[A-ZÄÖÜ])/).map((s) => s.trim()).filter(Boolean);
  const why = [];
  const parts = [];
  for (const sRaw of sentences) {
    const s = sRaw.replace(/[.?!]+$/, '');
    // Operatoren im Satz suchen (nur echte Imperative, nicht „erklärt“)
    const hits = [];
    OP_RE.lastIndex = 0;
    let m;
    while ((m = OP_RE.exec(s))) hits.push({ at: m.index + m[1].length, verb: m[2], k: opOf(m[2]) });
    // „Stelle … dar“, „Gib … an“, „Grenze … ab“, „Zähle … auf“ zählen nur mit Partikel am Ende
    const real = hits.filter((h) => {
      const tail = s.slice(h.at);
      if (/^(stelle|stellen sie)$/i.test(h.verb)) return /\bdar\b/i.test(tail);
      if (/^(gib|geben sie)$/i.test(h.verb)) return /\ban\b/i.test(tail);
      if (/^(grenze|grenzen sie)$/i.test(h.verb)) return /\bab\b/i.test(tail);
      if (/^(zähle|zählen sie)$/i.test(h.verb)) return /\bauf\b/i.test(tail);
      return true;
    });
    if (real.length) {
      // Text vor dem ersten Operator (selten) dem ersten Teil zuschlagen
      real.forEach((h, i) => {
        const end = i + 1 < real.length ? real[i + 1].at : s.length;
        const text = clean(s.slice(h.at + h.verb.length, end)).replace(/^,\s*/, '').replace(/,?\s*(und|sowie|,)\s*$/i, '').replace(/,\s*$/, '');
        parts.push({ op: h.k, verb: h.verb.charAt(0).toUpperCase() + h.verb.slice(1), text: unprotect(text) });
      });
      continue;
    }
    // Fragesatz ohne Operator: an „, und <Fragewort>“ teilen
    const qs = s.split(/,?\s+und\s+(?=(?:warum|weshalb|wieso|wozu|wie|was|welche[rsmn]?|wann|wo|wofür)\b)/i);
    let any = false;
    for (const q of qs) {
      const w = QWORDS.find((x) => x.re.test(q.trim()));
      if (!w) continue;
      any = true;
      parts.push({ op: w.op, verb: q.trim().split(/\s+/)[0], text: unprotect(clean(q)), implicit: true, ok: w.ok });
    }
    if (any) { why.push('frageWort'); continue; }
    // Satz ohne Operator und ohne Fragewort: an den vorigen Teil hängen (z. B. Einleitung „Ein Patient hat …“)
    if (parts.length) parts[parts.length - 1].text += ' ' + unprotect(s);
    else parts.push({ pre: unprotect(s) }); // Fallbeschreibung vor der eigentlichen Frage
  }
  // Fallbeschreibung ohne eigenen Teil → in den nächsten Teil als Kontext
  const out = [];
  let pre = '';
  for (const p of parts) { if (p.pre) { pre += (pre ? ' ' : '') + p.pre; continue; } out.push(pre ? { ...p, ctx: pre } : p); pre = ''; }
  if (!out.length) {
    why.push('keinOperator');
    out.push({ op: null, verb: '', text: unprotect(body), ok: OPS.map((o) => o.k) });
  }

  // Einzelheiten je Teil
  for (const p of out) {
    p.flags = [];
    p.count = countIn(p.text);
    const cmp = p.op === 'vergleiche' || /\bunterschied/i.test(p.text) ? compareOf(p.text) : null;
    if (cmp) { p.objects = cmp.objects; p.criteria = cmp.criteria; if (p.objects.length === 1 && countIn(cmp.objects[0])) p.count = countIn(cmp.objects[0]); }
    if (p.op === 'ordne') { const g = p.text.match(/\bgruppen?\s+(.+?)\s+zu$/i) || p.text.match(/\b(?:den|die)\s+(?:gruppen|kategorien|bereichen?)\s+(.+?)\s+zu$/i); if (g) p.groups = splitList(g[1]).map(strip); }
    // Unterpunkte eines Teils: „in der Systole und in der Diastole“, „die drei Blutzellen mit je einer Aufgabe und den Ort
    // ihrer Bildung“ (nicht bei Vergleich/Zuordnung – dort gibt es Objekte × Kriterien bzw. Gruppen)
    if (!p.criteria && !p.groups && !/\bzwischen\b/i.test(p.text)) {
      const asp = p.text.split(/\s+(?:und|sowie)\s+|\s+(?=mit (?:je|ihren|seinen|deren)\b)/i).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 2);
      if (asp.length >= 2) p.aspects = asp.slice(0, 6).map((x) => x.replace(/,\s*$/, ''));
    }
    if (/\b(jeweils|jeweilige|mit je|je einen?|je einer|je eine[mn]?|zu jede[rmn])\b/i.test(p.text)) p.flags.push('je');
    if (/\bkurz\b/i.test(p.text)) p.flags.push('kurz');
    if (/\b(mithilfe|anhand) (eines|des) (geeigneten )?modells\b/i.test(p.text)) p.flags.push('modell');
    if (/\breihenfolge\b/i.test(p.text)) p.flags.push('reihenfolge');
    if (/\bin eigenen worten\b/i.test(p.text)) p.flags.push('eigeneworte');
    if (/\bbeispiel/i.test(p.text)) p.flags.push('beispiel');
  }
  // Punkte je Teil: „(2 + 2 Punkte)“ mit gleich vielen Teilen
  if (pts && pts.split && pts.split.length === out.length) out.forEach((p, i) => { p.pts = pts.split[i]; });
  else if (pts && pts.split) why.push('punkteTeile');

  const signals = SIGNALS.filter((s) => s.re.test(raw)).map((s) => s.k);
  // Anzahl der Aussagen: Punkte (1 Punkt ≈ 1 Aussage); ohne Punkte grob aus Anzahlen/Teilen geschätzt
  let items = pts ? pts.total : null;
  if (!items) {
    why.push('keinePunkte');
    items = out.reduce((n, p) => n + (p.objects && p.criteria && p.criteria.length ? p.objects.length * p.criteria.length : p.count || 2), 0);
  }
  const guess = why.some((w) => w === 'frageWort' || w === 'keinOperator' || w === 'punkteTeile' || w === 'keinePunkte');
  return { parts: out, points: pts ? pts.total : null, pointsSplit: pts ? pts.split : null, terms, signals, items: Math.round(items), guess, why: [...new Set(why)] };
}

// Felder der Antwort: je Teil eines, bei Unterpunkten je Unterpunkt eines → [{ part, sub, label }]
export function slots(a) {
  return a.parts.flatMap((p, i) => (p.aspects && p.aspects.length >= 2 ? p.aspects.map((x, j) => ({ part: i, sub: j, label: x })) : [{ part: i, sub: -1, label: p.text }]));
}

// ───── Eigene Analyse prüfen ─────
// mine = { n: Anzahl Teile, ops: [opKey …], items: Zahl }
// → { ok, partsOk, opsOk, itemsOk, wrongOps: [erwartete opKeys, die falsch gewählt wurden] }
export function checkAnalyse(a, mine) {
  // Teile zählen nach Operatoren – oder mit Unterpunkten („Systole und Diastole“ = 2); beides gilt
  const partsOk = mine.n === a.parts.length || mine.n === slots(a).length;
  const wrongOps = [];
  a.parts.forEach((p, i) => {
    const ok = p.ok || [p.op];
    if (!ok.includes((mine.ops || [])[i])) wrongOps.push(p.op || '');
  });
  const opsOk = wrongOps.length === 0;
  // Punkte bekannt: höchstens ±1 (bzw. ±20 %) daneben; unbekannt: zählt nicht
  const tol = Math.max(1, Math.round(a.items * 0.2));
  const itemsOk = a.points ? Math.abs((mine.items || 0) - a.items) <= tol : true;
  return { ok: partsOk && opsOk && itemsOk, partsOk, opsOk, itemsOk, wrongOps: wrongOps.filter(Boolean) };
}

// ───── Antwort prüfen (vor der Musterlösung) ─────
// Aussagen zählen: Zeilen, Sätze, Aufzählungen „(1)“, „-“, „•“, „·“; nur Stücke mit mind. 2 Wörtern
export function countStatements(text) {
  return String(text || '')
    .split(/\n+|(?<=[.;!?])\s+|\s+[·•]\s+|\s+-\s+|(?=\(\d+\))/)
    .map((x) => x.replace(/^[\s\-•·*\d.)(]+/, '').trim())
    .filter((x) => x.split(/\s+/).filter((w) => /[a-zäöüß0-9]/i.test(w)).length >= 2).length;
}
// a = analyse(), texts = Antwort je Teil, has(text, term) = Fuzzy-Treffer (fuzzy.js, von außen, damit diese Datei frei bleibt)
// → { missingTerms, emptyParts: [Index], count, short }
export function checkAnswer(a, texts, has) {
  const all = texts.join('\n');
  const termHit = (term) => has(all, term) || (term.includes(' ') && /^[a-zäöüß]/.test(term) && has(all, term.split(' ')[0]));
  const missingTerms = a.terms.filter((x) => !termHit(x));
  const emptyParts = texts.map((x, i) => (String(x || '').trim() ? -1 : i)).filter((i) => i >= 0);
  const count = countStatements(all);
  return { missingTerms, emptyParts, count, short: count < a.items, termHit };
}

// Fehlerart vorschlagen: a = Frage falsch verstanden, b = verstanden, aber Teil/Begriff ausgelassen, c = Inhalt nicht gewusst
// check = checkAnalyse(), ans = checkAnswer(), rating = Selbsteinschätzung 0/0.5/1 (oder null), guess = Analyse unsicher
export function suggestType({ check, ans, rating, guess }) {
  if (check && !check.ok && !guess) return 'a';
  if (ans && (ans.emptyParts.length || ans.missingTerms.length || ans.short)) return 'b';
  if (rating != null && rating < 1) return 'c';
  return '';
}

// ───── „Soru dili“: kleine Übungen nur zum Fragetext (ohne Antwort) ─────
// Liefert Bausteine; die Texte setzt js/frageview.js zusammen. rnd = Zufallsfunktion (für Tests einstellbar)
// type: parts (wie viele Teile?) · op (was verlangt Teil i?) · signal (was heißt <Wort> hier?) · items (wie viele Aussagen?)
export function drillTasks(q, rnd = Math.random) {
  const a = analyse(q.q);
  const out = [];
  if (!a.guess && a.parts.length <= 4) out.push({ type: 'parts', answer: a.parts.length });
  if (!a.guess) a.parts.forEach((p, i) => { if (p.op) out.push({ type: 'op', part: i, verb: p.verb, text: p.text, answer: p.op }); });
  for (const s of a.signals) out.push({ type: 'signal', answer: s });
  if (a.points && a.points >= 3) out.push({ type: 'items', answer: a.points });
  return out.map((x) => ({ ...x, qid: q.id, q: q.q, a })).sort(() => rnd() - 0.5);
}

// ───── Zahlen für den Bericht ─────
// log = store.frage, fwords = store.fwords, days = store.days, last7 = ISO-Daten der letzten 7 Tage
// → { h, n, pct, h7, n7, types7: { a, b, c }, sd7: { h, n }, top: [{ key, label, n }], open }
export function frageStats(log, fwords, days, last7) {
  let h = 0, m = 0, open = 0;
  for (const e of Object.values(log || {})) {
    h += e.h || 0; m += e.m || 0;
    if (e.miss && (e.ok || []).length < 2) open++;
  }
  const sum = (k) => last7.reduce((n, d) => n + (((days || {})[d] || {})[k] || 0), 0);
  const label = (key) => {
    const [kind, k] = key.split(':');
    if (kind === 'op') return (opByKey(k) || {}).de || k;
    return (signalByKey(k) || {}).de || k;
  };
  const top = Object.entries(fwords || {}).filter(([, v]) => v.n > 0).sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))
    .slice(0, 5).map(([key, v]) => ({ key, label: label(key), n: v.n }));
  const n7 = sum('faN');
  return {
    h, n: h + m, pct: h + m ? Math.round((h / (h + m)) * 100) : null,
    h7: sum('faOk'), n7, types7: { a: sum('eA'), b: sum('eB'), c: sum('eC') }, sd7: { h: sum('sdOk'), n: sum('sdN') }, top, open,
  };
}
