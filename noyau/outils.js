// Petits outils partagés par les malles (Loge, Cours…).
import { brancherDecor } from './decor.js';
import { esc, $, $$ } from './commun.js';
export { esc, $, $$ };


let toastTimer;
export function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

// Photo réduite (1600 px de côté par défaut) en JPEG ; si quelque chose échoue, on garde l'originale.
export async function compresserPhoto(fichier, cote = 1600, type = 'image/jpeg') {
  try {
    const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
    const k = Math.min(1, cote / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    img.close?.();
    const b = await new Promise((r) => c.toBlob(r, type, 0.85));
    return b && (b.size < fichier.size || type === 'image/png') ? b : fichier;
  } catch (e) { return fichier; }
}

// Adresses temporaires pour afficher des photos stockées en Blob, libérées en bloc.
const urls = [];
export function urlPhoto(blob) { const u = URL.createObjectURL(blob); urls.push(u); return u; }
export function libererPhotos() { while (urls.length) URL.revokeObjectURL(urls.pop()); }

// Ambiance et décor choisis dans le Grenier (même réglage partout : univers, attaches, stickers).
/** Vrai quand la page est ouverte dans un cadre de My memories (pièces en cadre, noyau/cadres.js, D26). */
export function dansMM() { try { return Boolean(window.frameElement?.hasAttribute('data-dans-mm')); } catch (e) { return false; } }

export function appliquerAmbiance() {
  brancherDecor();
  if (dansMM()) { // l'étiquette du solde pend déjà sur l'appli autour ; Ctrl K ouvre la recherche de l'appli
    document.documentElement.classList.add('dans-mm');
    window.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
      const ev = new parent.KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: e.ctrlKey, metaKey: e.metaKey, bubbles: true, cancelable: true });
      parent.document.dispatchEvent(ev);
      if (ev.defaultPrevented) { e.preventDefault(); parent.focus(); }
    });
    // un lien vers une page de l'appli (le retour de la barre, par exemple) s'ouvre dans l'appli, pas dans le cadre
    document.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href]');
      if (!a || e.defaultPrevented || a.target) return;
      const u = new URL(a.href, location.href), p = parent.location;
      if (u.origin !== p.origin || !/\/(index\.html)?$/.test(u.pathname) || u.pathname.startsWith(location.pathname.replace(/[^/]*$/, ''))) return;
      e.preventDefault();
      p.hash = u.hash || '#/';
    });
    return;
  }
  // l'étiquette « ma bourse » (solde) pend aussi sur les pages des malles
  import('./bourse.js').then((m) => m.installerBourse(toast)).catch(() => {});
}

export const JOUR = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
export const aujourdhui = () => new Date().toISOString().slice(0, 10);
