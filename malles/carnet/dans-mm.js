/* My memories : Carnet V2 ouvert DANS l'appli (pièces Armoire et Achats et courses, noyau/cadres.js, D26).
   Chargé après le script de Carnet (script classique : il voit S, UI, VIEWS et les fonctions de Carnet).
   Hors du cadre (page ouverte seule), il ne fait rien : Carnet reste tel quel.
   Dans le cadre : la navigation de Carnet (menu latéral, barre du bas, bureau, bouton de retour) se cache, puisque
   My memories montre l'en-tête et les intercalaires ; l'ambiance suit celle de My memories ; Ctrl K ouvre la
   recherche de My memories quand elle existe. */
(function () {
  'use strict';
  var cadre = null;
  try { cadre = window.frameElement; } catch (e) { return; }
  if (!cadre || !cadre.hasAttribute('data-dans-mm')) return;
  var doc = document.documentElement;
  doc.classList.add('dans-mm');
  var style = document.createElement('style');
  style.textContent = [
    // la navigation de Carnet : My memories la remplace (en-tête, intercalaires, barre)
    '.dans-mm #rail,.dans-mm #tabbar,.dans-mm #vers-grenier,.dans-mm .apptabs{display:none!important}',
    '.dans-mm .app{display:block;grid-template-columns:none;padding:0;min-height:100vh}',
    '.dans-mm #main{padding:18px clamp(10px,2.4vw,30px) 60px}',
    '.dans-mm body.has-dock #main{padding-bottom:170px}',
    // l'étiquette « Garde-robe », « Outil » au-dessus des titres : le nom de la pièce est déjà dans l\'en-tête
    '.dans-mm .phead .eyebrow{display:none}',
    '@media (max-width:760px){.dans-mm #main{padding:12px 8px 40px}.dans-mm #bk{bottom:12px}.dans-mm body.has-dock #main{padding-bottom:150px}}',
    // le choix d'une catégorie ou d'un rayon (le menu latéral est caché)
    '.mm-cats{display:inline-flex;align-items:center;gap:10px;margin:2px 0 14px;padding:4px 6px 4px 12px;background:var(--paper,#f4ead4);color:var(--ink,#2a1c12);box-shadow:0 2px 5px rgba(0,0,0,.2);transform:rotate(-.4deg);font:15px "Special Elite",monospace}',
    '.mm-cats select{min-height:40px;max-width:60vw;font:16px "Patrick Hand",cursive;color:inherit;background:transparent;border:0;border-bottom:1.5px dashed currentColor}',
  ].join('\n');
  document.head.appendChild(style);

  /* ---------- l'ambiance : celle de My memories (liège, kraft, nuit), jamais un réglage à part ---------- */
  var THEMES = { liege: 'cork', kraft: 'kraft', nuit: 'night' };
  var ambiance = function () { try { return THEMES[parent.document.documentElement.dataset.amb] || 'cork'; } catch (e) { return 'cork'; } };
  themeNow = function () { return ambiance(); };
  // si l'ambiance change dans My memories pendant que la page est ouverte
  try { new parent.MutationObserver(function () { applyTheme(); }).observe(parent.document.documentElement, { attributes: true, attributeFilter: ['data-amb'] }); } catch (e) { /* rien */ }

  /* ---------- pas de fenêtre de bienvenue : on commence à vide (les exemples restent dans Réglages) ---------- */
  var _openModal = openModal;
  openModal = function (html, o) {
    if (o && o.cls === 'welcome-wrap') { S.settings.welcomed = true; save(); return; }
    return _openModal(html, o);
  };

  /* ---------- les textes qui parlent de « Carnet » comme d'un autre logiciel ---------- */
  var _home = VIEWS.home;
  VIEWS.home = function (r) { return _home(r).replace('Un carnet tout neuf', 'Ta liste est vide'); };
  var _settings = VIEWS.settings;
  VIEWS.settings = function (r) {
    return _settings(r)
      .replace(/<section class="sblock"><h2>Ambiance<\/h2>[\s\S]*?<\/section>/, '<section class="sblock"><h2>Ambiance</h2><p class="note">L’ambiance suit celle de My memories : change-la dans ses Réglages.</p></section>')
      .replace('<section class="sblock"><h2>Sauvegarde et échanges</h2>', '<section class="sblock"><h2>Sauvegarde et échanges</h2><p class="note">Les sauvegardes de My memories (Réglages, Sauvegardes) emportent déjà ta liste, ton armoire et leurs photos. Les boutons ci-dessous font une copie de cette partie seule.</p>');
  };

  /* ---------- la liste : les catégories et les rayons, puisque le menu latéral est caché ---------- */
  var _list = VIEWS.list;
  VIEWS.list = function (r) {
    var html = _list(r), k = r.scope === 'cat' ? routeKind() : r.scope;
    var kinds = k === 'all' ? ['achat', 'course'] : [k];
    var puces = kinds.map(function (kind) { return catsOfKind(kind); }).reduce(function (a, b) { return a.concat(b); }, []);
    if (!puces.length) return html.replace(scopeTabsHTML(r), '');
    // un menu déroulant discret : les rubans sous la saisie rapide servent déjà à ranger en écrivant
    var nom = k === 'course' ? 'Rayon' : k === 'achat' ? 'Catégorie' : 'Catégorie ou rayon';
    var ligne = '<label class="mm-cats"><span>' + nom + '</span><select onchange="location.hash=this.value">' +
      '<option value="#/list/' + (k === 'cat' ? routeKind() : k) + '">' + (k === 'course' ? 'Tous les rayons' : 'Toutes') + '</option>' +
      puces.map(function (c) { return '<option value="#/cat/' + c.id + '"' + (r.scope === 'cat' && r.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') +
      '</select></label>';
    // à la place des onglets Tout, Achats, Courses : ceux-là sont déjà dans les intercalaires de My memories
    // les catégories se posent sous le titre de la liste
    html = html.replace(scopeTabsHTML(r), '');
    var i = html.indexOf('</header>');
    return i >= 0 ? html.slice(0, i + 9) + ligne + html.slice(i + 9) : html;
  };

  /* ---------- Ctrl K : la recherche de My memories si elle répond, sinon celle de Carnet ---------- */
  window.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || String(e.key).toLowerCase() !== 'k') return;
    var ev;
    try {
      ev = new parent.KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: e.ctrlKey, metaKey: e.metaKey, bubbles: true, cancelable: true });
      parent.document.dispatchEvent(ev);
    } catch (err) { return; }
    if (ev.defaultPrevented) { e.preventDefault(); e.stopImmediatePropagation(); try { parent.focus(); } catch (err) { /* rien */ } }
  }, true);
})();
