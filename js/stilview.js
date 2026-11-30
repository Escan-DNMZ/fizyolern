// Anzeige zum Fragestil (js/stil.js): Kasten nach der Antwort und die Frage „Kavramı buldun mu?“.
// Getrennt von stil.js, weil stil.js von store.js geladen wird und deshalb nichts importieren darf.
import { t } from './i18n.js';
import './strings.js';
import { isApplied, konzeptOf } from './stil.js';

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
