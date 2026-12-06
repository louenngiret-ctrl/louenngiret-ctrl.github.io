// Vérification de My memories : ouvre tous les écrans à 360 px (Samsung A14) et à 1280 px (PC) et signale
// les erreurs de console, le défilement horizontal, les écrans sans titre et le hors connexion qui ne marche pas.
// Outil de développement seulement (jamais chargé par l'appli). Lot A de l'audit, voir docs/AUDIT.md.
//
// Lancer depuis la racine du dépôt :  node verification/verifier.js
// Options : --ambiance=liege|kraft|nuit|auto (défaut : auto)   --port=8123
// Il faut Node et Playwright (require('playwright')). Le script démarre lui-même un petit serveur.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const PORT = Number(opt.port || 8123);
const RACINE = path.resolve(__dirname, '..');

// Les écrans à vérifier. Ajouter ici chaque nouvel espace ou page.
const ECRANS = [
  '#/', '#/accueil',
  '#/n/creation', '#/n/organisation', '#/n/personnel', '#/n/apprentissage', '#/n/quotidien', '#/n/gestion',
  '#/n/creation/projets', '#/n/creation/idees', '#/n/organisation/emploi-du-temps', '#/n/organisation/rendez-vous',
  '#/n/organisation/a-faire', '#/n/organisation/habitudes', '#/n/organisation/objectifs',
  '#/n/personnel/journal', '#/n/personnel/reflexions', '#/n/personnel/moodboard', '#/n/personnel/humeurs',
  '#/n/personnel/loisirs', '#/n/personnel/vie-perso', '#/n/personnel/social',
  '#/n/apprentissage/formations', '#/n/apprentissage/ressources', '#/n/quotidien/routine', '#/n/quotidien/sante',
  '#/n/gestion/professionnel', '#/n/gestion/economie',
  '#/journal', '#/journal/ecrits', '#/journal/calendrier', '#/cerveau', '#/agenda', '#/agenda/?seul=economie',
  '#/passions', '#/passions/watching', '#/passions/reading', '#/passions/listening', '#/passions/gaming',
  '#/passions/going-out', '#/passions/discoveries', '#/passions/loisirs', '#/passions/bucket', '#/passions/wishlist',
  '#/passions/calendrier', '#/passions/souvenirs', '#/passions/mur',
  '#/economie/mois', '#/economie/journal', '#/economie/fixes', '#/economie/postes', '#/economie/tirelire',
  '#/economie/projets', '#/economie/papiers', '#/economie/outils', '#/economie/notes',
  '#/admin/arbre', '#/admin/apps', '#/admin/sauvegardes', '#/admin/corbeille', '#/admin/composants',
  '#/pc', '#/deco', '#/cabinet', '#/reglages', '#/nouveautes', '#/boite', '#/ressources/principal',
  '#/app/armoire', '#/app/achats', '#/app/loge', '#/armoire', '#/armoire/tenues', '#/achats', '#/achats/list/course', '#/achats/settings', '#/loge', '#/loge/soin',
];
// Redirections attendues (le nœud de l'arborescence mène à son espace).
const REDIRECTIONS = { '#/n/personnel/journal': '#/journal', '#/n/personnel/loisirs': '#/passions', '#/n/gestion/economie': '#/economie',
  '#/app/armoire': '#/armoire/armoire', '#/app/achats': '#/achats/home', '#/app/loge': '#/loge/coiffure' };

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary', '.txt': 'text/plain', '.md': 'text/plain' };
function serveur() {
  return http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(RACINE, p);
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(PORT);
}

(async () => {
  const srv = serveur();
  const base = `http://localhost:${PORT}/index.html`;
  const b = await chromium.launch();
  const problemes = [];
  for (const largeur of [360, 1280]) {
    const ctx = await b.newContext({ viewport: { width: largeur, height: largeur === 360 ? 780 : 800 } });
    const p = await ctx.newPage();
    let erreurs = [];
    p.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text().slice(0, 200)); });
    p.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
    if (opt.ambiance) await p.addInitScript((a) => { try { localStorage.setItem('grenier.ambiance', a); } catch (e) { /* rien */ } }, opt.ambiance);
    await p.goto(`${base}#/`);
    await p.waitForTimeout(2500);
    for (const ecran of ECRANS) {
      erreurs = [];
      await p.evaluate((h) => { location.hash = h; }, ecran);
      await p.waitForTimeout(ecran.includes('cerveau') ? 2500 : 900);
      const i = await p.evaluate(() => ({
        deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        titre: (document.querySelector('#vue h1, h1') || {}).textContent?.trim() || '',
        hash: location.hash,
        petits: [...document.querySelectorAll('#vue *')].filter((e) => e.childElementCount === 0 && e.textContent.trim()
          && parseFloat(getComputedStyle(e).fontSize) < 13 && e.getBoundingClientRect().width > 0).length,
      }));
      const ici = [];
      if (erreurs.length) ici.push(`console : ${[...new Set(erreurs)].join(' | ')}`);
      if (i.deborde) ici.push('défilement horizontal');
      if (!i.titre) ici.push('pas de titre h1');
      const attendu = REDIRECTIONS[ecran];
      if (attendu && !i.hash.startsWith(attendu)) ici.push(`redirection vers ${i.hash} au lieu de ${attendu}`);
      const ligne = `${String(largeur).padStart(4)} px  ${ecran.padEnd(36)} ${i.titre.slice(0, 32).padEnd(32)} ${i.petits ? `${i.petits} textes < 13 px` : ''}`;
      console.log(ici.length ? `${ligne}\n          PROBLÈME : ${ici.join(' ; ')}` : ligne);
      if (ici.length) problemes.push(`${largeur} px ${ecran} : ${ici.join(' ; ')}`);
    }
    // Hors connexion : le service worker doit servir l'appli sans réseau.
    if (largeur === 360) {
      await p.evaluate(() => navigator.serviceWorker?.ready).catch(() => {});
      await p.waitForTimeout(1500);
      await ctx.setOffline(true);
      await p.goto(`${base}#/accueil`).catch(() => {});
      await p.waitForTimeout(2500);
      const ok = await p.evaluate(() => Boolean(document.querySelector('#vue h1'))).catch(() => false);
      console.log(`hors connexion : ${ok ? 'l’appli s’ouvre' : 'NE S’OUVRE PAS'}`);
      if (!ok) problemes.push('hors connexion : l’appli ne s’ouvre pas');
      await ctx.setOffline(false);
    }
    await ctx.close();
  }
  await b.close();
  srv.close();
  console.log(problemes.length ? `\n${problemes.length} problème(s) :\n- ${problemes.join('\n- ')}` : '\nTout va bien.');
  process.exit(problemes.length ? 1 : 0);
})();
