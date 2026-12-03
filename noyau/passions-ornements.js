// Les ornements dessinés de Passions et découvertes : rideau de scène, lambrequin à franges, glycine, théière, tasse,
// feuillages, lanterne. Des SVG faits main (aucun fichier à télécharger, aucune licence à vérifier), qui suivent
// les couleurs de la page par currentColor et des variables CSS.

// Le lambrequin : le haut du rideau, drapé en festons, avec sa frange dorée
export const LAMBREQUIN = `<svg class="ps-lambrequin" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="ps-velours" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c0f17"/><stop offset=".55" stop-color="#8e1c26"/><stop offset="1" stop-color="#5a0d14"/></linearGradient>
    <pattern id="ps-frange" width="10" height="18" patternUnits="userSpaceOnUse"><rect width="10" height="18" fill="none"/><path d="M5 0v14" stroke="#d7a948" stroke-width="2.2"/><circle cx="5" cy="15" r="2.4" fill="#e9c46a"/></pattern>
  </defs>
  <path d="M0 0h1200v54c-40 30-110 40-150 0-40 40-110 40-150 0-40 40-110 40-150 0-40 40-110 40-150 0-40 40-110 40-150 0-40 40-110 40-150 0-40 40-110 40-150 0-40 40-110 40-150 0z" fill="url(#ps-velours)"/>
  <path d="M0 18h1200" stroke="#d7a948" stroke-width="5"/><path d="M0 26h1200" stroke="#7a5216" stroke-width="1.5" opacity=".7"/>
  <path d="M0 54c40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0" fill="none" stroke="#d7a948" stroke-width="3"/>
  <path d="M0 56c40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0 40 40 110 40 150 0v26H0z" fill="url(#ps-frange)" opacity=".95"/>
  <g fill="#2a0508" opacity=".28"><path d="M75 30c-6 20-4 40 0 58M225 30c-6 20-4 40 0 58M375 30c-6 20-4 40 0 58M525 30c-6 20-4 40 0 58M675 30c-6 20-4 40 0 58M825 30c-6 20-4 40 0 58M975 30c-6 20-4 40 0 58M1125 30c-6 20-4 40 0 58" stroke="#2a0508" stroke-width="10" fill="none"/></g>
</svg>`;

// Un pan de rideau, relevé par une embrasse dorée (côté gauche ; le droit est le même retourné en CSS)
export const RIDEAU = `<svg class="ps-rideau" viewBox="0 0 160 600" preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id="ps-plis" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#4f0b12"/><stop offset=".12" stop-color="#9b2330"/><stop offset=".24" stop-color="#5e0f17"/><stop offset=".38" stop-color="#a62a36"/>
    <stop offset=".52" stop-color="#650f18"/><stop offset=".68" stop-color="#9d2531"/><stop offset=".84" stop-color="#5a0c14"/><stop offset="1" stop-color="#3b070c"/></linearGradient></defs>
  <path d="M0 0h160c-6 120-30 220-70 300 30 90 46 200 50 300H0z" fill="url(#ps-plis)"/>
  <path d="M90 300c-30 6-60 8-90 4" stroke="#d7a948" stroke-width="7" fill="none" stroke-linecap="round"/>
  <circle cx="96" cy="300" r="11" fill="#e9c46a" stroke="#8a5a12" stroke-width="2"/><path d="M92 310l-6 34M100 310l4 34M96 311v38" stroke="#d7a948" stroke-width="3"/>
</svg>`;

// Une grappe de glycine qui pend (jardin de thé)
export const GLYCINE = `<svg class="ps-glycine" viewBox="0 0 120 170" aria-hidden="true">
  <path d="M60 0c-4 30 6 50-2 80" stroke="#5d7a3a" stroke-width="3" fill="none"/>
  <g fill="#5f7d36"><path d="M58 14c-20-6-34 2-40 14 16 2 30-2 40-14zM62 26c18-8 34-2 42 10-16 4-30 0-42-10z"/></g>
  <g fill="#b9a0d8"><circle cx="60" cy="48" r="9"/><circle cx="48" cy="58" r="8"/><circle cx="71" cy="60" r="8"/><circle cx="58" cy="70" r="8"/><circle cx="46" cy="78" r="7"/><circle cx="68" cy="82" r="7"/><circle cx="56" cy="92" r="7"/><circle cx="64" cy="104" r="6"/><circle cx="52" cy="110" r="5.5"/><circle cx="60" cy="122" r="5"/><circle cx="56" cy="134" r="4"/><circle cx="59" cy="145" r="3"/></g>
  <g fill="#8f72b8" opacity=".7"><circle cx="63" cy="52" r="4"/><circle cx="51" cy="63" r="4"/><circle cx="62" cy="75" r="3.5"/><circle cx="58" cy="97" r="3"/><circle cx="57" cy="126" r="2.4"/></g>
</svg>`;

// La théière du salon de thé
export const THEIERE = `<svg class="ps-theiere" viewBox="0 0 160 120" aria-hidden="true">
  <path d="M38 54c-22-6-34 10-28 24 5 12 20 12 28 6" fill="none" stroke="#7c5a2a" stroke-width="7" stroke-linecap="round"/>
  <path d="M120 66c14-8 22-22 34-26-6 18-14 32-30 40" fill="#e9dcc2" stroke="#7c5a2a" stroke-width="3"/>
  <ellipse cx="80" cy="74" rx="48" ry="38" fill="#f3e6cc" stroke="#7c5a2a" stroke-width="3"/>
  <path d="M40 66c26 10 54 10 80 0" stroke="#b3261e" stroke-width="3" fill="none"/>
  <g fill="#b3261e"><circle cx="66" cy="84" r="5"/><circle cx="80" cy="90" r="6"/><circle cx="94" cy="84" r="5"/></g><g fill="#5f7d36"><path d="M70 92c-6 4-12 2-14-2 6-2 10-2 14 2zM90 92c6 4 12 2 14-2-6-2-10-2-14 2z"/></g>
  <path d="M56 40c4-10 44-10 48 0" fill="#e9dcc2" stroke="#7c5a2a" stroke-width="3"/><circle cx="80" cy="30" r="7" fill="#d7a948" stroke="#7c5a2a" stroke-width="2"/>
  <ellipse cx="80" cy="112" rx="40" ry="5" fill="#000" opacity=".18"/>
</svg>`;

export const TASSE = `<svg class="ps-tasse" viewBox="0 0 100 70" aria-hidden="true">
  <path d="M72 26c14-4 18 12 6 18" fill="none" stroke="#7c5a2a" stroke-width="5" stroke-linecap="round"/>
  <path d="M16 20h60c0 22-10 38-30 38S16 42 16 20z" fill="#f3e6cc" stroke="#7c5a2a" stroke-width="3"/>
  <ellipse cx="46" cy="20" rx="30" ry="6" fill="#a8743a" stroke="#7c5a2a" stroke-width="2"/>
  <path d="M30 36c6 4 26 4 32 0" stroke="#b3261e" stroke-width="2.5" fill="none"/>
  <ellipse cx="46" cy="62" rx="38" ry="6" fill="#efe1c4" stroke="#7c5a2a" stroke-width="2"/>
</svg>`;

// Feuillage en guirlande : un rameau de thé et des petites fleurs blanches de camélia
export const FEUILLAGE = `<svg class="ps-feuillage" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 30c60-26 120 22 200 0s140-24 200 0" stroke="#4f6b2f" stroke-width="3" fill="none"/>
  <g fill="#5f7d36"><path d="M30 22c-10-14 4-22 14-18-2 10-6 16-14 18z"/><path d="M70 36c4 14 18 14 24 6-8-6-14-8-24-6z"/><path d="M120 18c-6-14 8-20 16-14-2 8-8 12-16 14z"/><path d="M170 34c6 12 20 10 24 2-8-4-16-6-24-2z"/>
    <path d="M230 20c-8-14 6-22 16-16-2 8-8 14-16 16z"/><path d="M280 34c4 14 18 12 24 4-8-6-14-6-24-4z"/><path d="M330 20c-6-14 8-20 16-14-2 8-8 12-16 14z"/><path d="M370 34c6 12 20 10 24 2-8-4-16-6-24-2z"/></g>
  <g fill="#7fa057"><path d="M50 30c-14 2-18 14-12 20 8-4 12-10 12-20z"/><path d="M150 26c-12-6-22 2-20 10 8 0 14-4 20-10z"/><path d="M255 30c-14 2-18 14-12 20 8-4 12-10 12-20z"/><path d="M355 26c-12-6-22 2-20 10 8 0 14-4 20-10z"/></g>
  <g fill="#fbf2e6" stroke="#d9b8a8" stroke-width="1"><circle cx="100" cy="24" r="7"/><circle cx="210" cy="30" r="8"/><circle cx="310" cy="26" r="7"/></g>
  <g fill="#e9c46a"><circle cx="100" cy="24" r="2.4"/><circle cx="210" cy="30" r="2.8"/><circle cx="310" cy="26" r="2.4"/></g>
</svg>`;

export const LANTERNE = `<svg class="ps-lanterne" viewBox="0 0 60 110" aria-hidden="true">
  <path d="M30 0v14" stroke="#5d4a3b" stroke-width="2"/><rect x="18" y="14" width="24" height="6" rx="2" fill="#5d4a3b"/>
  <ellipse cx="30" cy="54" rx="24" ry="34" fill="#d9603b"/><g stroke="#a8381f" stroke-width="1.6" fill="none"><ellipse cx="30" cy="54" rx="14" ry="34"/><path d="M6 44h48M6 64h48M10 30h40M10 78h40"/></g>
  <ellipse cx="30" cy="54" rx="12" ry="20" fill="#ffd38a" opacity=".45"/>
  <rect x="20" y="86" width="20" height="6" rx="2" fill="#5d4a3b"/><path d="M30 92v14" stroke="#b3261e" stroke-width="3"/>
</svg>`;

// Une petite bobine de film (en tampon dans les titres)
export const BOBINE = `<svg class="ps-bobine" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="3"/>
  <circle cx="24" cy="24" r="4" fill="currentColor"/><g fill="currentColor"><circle cx="24" cy="11" r="5"/><circle cx="24" cy="37" r="5"/><circle cx="11" cy="24" r="5"/><circle cx="37" cy="24" r="5"/></g></svg>`;
