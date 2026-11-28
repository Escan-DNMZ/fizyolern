// Fragestil: „Indirekt“ (die Frage nennt den Begriff nicht, sondern beschreibt eine Situation) und
// „Physio-Bezug“ (Anwendung in der Physiotherapie). Fehlt der Stil, ist die Frage „Direkt“ – alte Fragen bleiben unverändert.
// Hier nur reine Logik (ohne Speicher, ohne DOM), damit sie mit node getestet werden kann.
// Die App erzeugt keine Fragen: Stil, Konzept und Physio-Bezug kommen aus Notion („FizyoLern Sorular“).
import { t } from './i18n.js';
import './strings.js';

export const STIL_IND = 'Indirekt', STIL_PHY = 'Physio-Bezug';
export const KONZEPT_DAYS = 2; // Konzept an so vielen verschiedenen Tagen gefunden = nicht mehr offen (wie bei den Fehlern)

// Notion-Auswahl (auch türkisch/englisch geschrieben) → fester Wert; leer/„Direkt“/unbekannt → ''
export function canonStil(s) {
  // bewusst nicht toLocaleLowerCase('tr'): das macht aus „I“ ein „ı“ und „Indirekt“ würde nicht erkannt
  const k = String(s || '').toLowerCase().trim();
  if (/^(indire[kc]t|dolayl[ıi])/.test(k)) return STIL_IND;
  if (/^(physio|fizyo|praxis)/.test(k)) return STIL_PHY;
  return '';
}

const clip = (x, n) => (typeof x === 'string' ? x.slice(0, n).trim() : '');
// Die drei Felder einer Zeile/Frage geprüft übernehmen (nur gesetzte Felder → alte Daten sehen aus wie vorher)
export function stilFields(r) {
  if (!r || typeof r !== 'object') return {};
  const stil = canonStil(r.stil), konzept = clip(r.konzept, 200), physio = clip(r.physio, 1000);
  return { ...(stil ? { stil } : {}), ...(konzept ? { konzept } : {}), ...(physio ? { physio } : {}) };
}

export const isIndirect = (q) => !!q && q.stil === STIL_IND;
export const isApplied = (q) => !!q && (q.stil === STIL_IND || q.stil === STIL_PHY);

// Das Konzept, nach dem die Frage eigentlich fragt: Feld „Konzept“, sonst erster Schlüsselbegriff (offene Frage)
// bzw. die richtige Antwort (Multiple Choice)
export function konzeptOf(q) {
  if (!q) return '';
  if (q.konzept) return q.konzept;
  if (Array.isArray(q.kw) && q.kw.length) return String(q.kw[0]).split('|')[0].trim();
  if (Array.isArray(q.opts) && Number.isInteger(q.ans)) return q.opts[q.ans] || '';
  if (Array.isArray(q.o)) return q.o[q.a || 0] || '';
  return '';
}

// Gewicht im Test: Lektion noch nie richtig beantwortet → zuerst die direkten Fragen;
// sobald eine Frage der Lektion richtig war → indirekte und Physio-Bezug-Fragen deutlich öfter
export function stilFactor(q, lessonKnown) {
  if (!isApplied(q)) return 1;
  return lessonKnown ? 3 : 0.3;
}

// Prüfung/mündlich: indirekte und Physio-Bezug-Fragen zuerst (Reihenfolge innerhalb der Gruppen bleibt)
export const appliedFirst = (list) => [...list.filter(isApplied), ...list.filter((q) => !isApplied(q))];

// ───── „Konzept gefunden?“ je Frage: { h, m, last, miss, ok } ─────
// h/m = wie oft gefunden/nicht gefunden, miss = letzter Tag „nicht gefunden“, ok = Tage danach mit „gefunden“
export function stepKonzept(e, found, today) {
  const k = { h: (e && e.h) || 0, m: (e && e.m) || 0, ...(e && e.miss ? { miss: e.miss, ok: [...(e.ok || [])] } : {}) };
  if (found) { k.h++; if (k.miss) k.ok = [...new Set([...k.ok, today])].slice(-5); }
  else { k.m++; k.miss = today; k.ok = []; }
  k.last = today;
  return k;
}
// Noch offen: nach dem letzten „nicht gefunden“ noch nicht an zwei verschiedenen Tagen gefunden
export const konzeptOpen = (e) => !!e && !!e.miss && (e.ok || []).length < KONZEPT_DAYS;

// Zahlen für den Bericht. log = store.konzept, days = store.days, last7 = die letzten 7 Tage (ISO),
// lookup(id) → Frage (für den Konzeptnamen) oder null, wenn es die Frage nicht mehr gibt
export function konzeptStats(log, days, last7, lookup) {
  let h = 0, m = 0, open = 0;
  const miss = Object.create(null);
  for (const [id, e] of Object.entries(log || {})) {
    h += e.h || 0; m += e.m || 0;
    const q = lookup(id);
    if (!q) continue;
    if (konzeptOpen(e)) open++;
    const name = konzeptOf(q);
    if (name && e.m) miss[name] = (miss[name] || 0) + e.m;
  }
  const w = last7.reduce((a, d) => ({ h: a.h + (((days || {})[d] || {}).kzH || 0), n: a.n + (((days || {})[d] || {}).kzN || 0) }), { h: 0, n: 0 });
  const pct = (a, n) => (n ? Math.round((a / n) * 100) : null);
  return {
    h, n: h + m, pct: pct(h, h + m), h7: w.h, n7: w.n, pct7: pct(w.h, w.n), open,
    top: Object.entries(miss).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([name, n]) => ({ name, n })),
  };
}

// ───── Anzeige nach der Antwort ─────
// „Bu soru aslında şunu soruyordu: <Konzept>“ + Physio-Bezug (falls vorhanden). Für direkte Fragen leer.
export function revealHtml(q, esc) {
  if (!isApplied(q)) return '';
  const k = konzeptOf(q);
  return `<div class="reveal">${k ? `<div class="muted small">${t('stil.reveal')}</div><div class="reveal-k" lang="de">${esc(k)}</div>` : ''}${q.physio ? `<div class="muted small" style="margin-top:8px">${t('stil.physio')}</div><div class="small" lang="de">${esc(q.physio)}</div>` : ''}</div>`;
}
// Erste der zwei Selbsteinschätzungen: „Kavramı buldun mu?“ (Knöpfe mit data-kz="1|0")
export const foundHtml = () => `<h3>${t('stil.qFound')}</h3>
  <div class="grid2"><button class="btn plain" data-kz="0">${t('stil.missed')}</button><button class="btn plain" data-kz="1">${t('stil.found')}</button></div>`;
