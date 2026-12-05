/* My memories : Carnet V2 ouvert DANS l'appli (pièces Armoire et Achats et courses, noyau/cadres.js, D26).
   Chargé après le script de Carnet (script classique : il voit S, UI, VIEWS et les fonctions de Carnet).
   Hors du cadre (page ouverte seule), il ne fait rien : Carnet reste tel quel.
   Dans le cadre, la page garde son allure et son menu à étiquettes (1.16.1, choix de Louenn) mais plus rien ne la
   relie à « Carnet » : ni logo, ni bureau, ni onglets Carnet / Achats / Garde-robe, ni bouton de retour, ni fenêtre de
   bienvenue, ni sauvegarde à part ; l'ambiance suit celle de My memories ; Ctrl K ouvre la recherche de l'appli. */
(function () {
  'use strict';
  var cadre = null;
  try { cadre = window.frameElement; } catch (e) { return; }
  if (!cadre || !cadre.hasAttribute('data-dans-mm')) return;
  var doc = document.documentElement;
  doc.classList.add('dans-mm');
  var style = document.createElement('style');
  style.textContent = [
    // ce qui liait la page à Carnet : le bouton de retour, les onglets des trois logiciels, la recherche de Carnet,
    // l'alerte de sauvegarde à part et le bouton d'ambiance
    '.dans-mm #vers-grenier,.dans-mm .apptabs,.dans-mm #rail .find,.dans-mm #rail .bk,.dans-mm #rail [data-act="theme"]{display:none!important}',
    // le nom de la pièce à la place du logo « Carnet »
    '.dans-mm #rail .brand .wm{pointer-events:none}',
    // au téléphone : la barre d\'étiquettes de la page reste en bas, posée sur la barre de l\'appli
    '@media (max-width:860px){.dans-mm #tabbar{bottom:0;left:0;right:0;padding-bottom:6px}.dans-mm #main{padding-bottom:110px}.dans-mm body.has-dock #main{padding-bottom:170px}}',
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
    return _settings(r).replace('Carnet · version', 'Version')
      .replace(/<section class="sblock"><h2>Ambiance<\/h2>[\s\S]*?<\/section>/, '<section class="sblock"><h2>Ambiance</h2><p class="note">L’ambiance suit celle de My memories : change-la dans ses Réglages.</p></section>')
      .replace('<section class="sblock"><h2>Sauvegarde et échanges</h2>', '<section class="sblock"><h2>Sauvegarde et échanges</h2><p class="note">Les sauvegardes de My memories (Réglages, Sauvegardes) emportent déjà ta liste, ton armoire et leurs photos. Les boutons ci-dessous font une copie de cette partie seule, ou l’importent depuis un tableur.</p>');
  };

  /* ---------- le menu à étiquettes : le nom de la pièce à la place de « Carnet » ---------- */
  var nom = cadre.getAttribute('title') || '';
  var _rail = renderRail;
  renderRail = function () {
    _rail();
    var br = document.querySelector('#rail .brand');
    if (!br) return;
    var t = br.querySelector('.wm-t'), sous = br.querySelector('small');
    if (t) t.textContent = nom;
    if (sous) sous.textContent = appOf() === 'wr' ? 'vêtements et tenues' : 'listes et panier';
    var wm = br.querySelector('.wm'); if (wm) { wm.removeAttribute('href'); wm.setAttribute('aria-label', nom); }
  };
  /* le ticket de caisse portait « CARNET » en tête */
  var _ticket = ticketHTML;
  ticketHTML = function (a, b, c) { return _ticket(a, b, c).replace('<b>CARNET</b>', '<b>MY MEMORIES</b>'); };
  /* le menu « Plus » du téléphone : sans le bureau ni le passage vers l'autre logiciel */
  var _more = openMore;
  openMore = function () {
    _more();
    var l = document.querySelector('.more-list'); if (!l) return;
    l.querySelectorAll('.more-h').forEach(function (h) { if (/carnet/i.test(h.textContent)) h.remove(); });
    l.querySelectorAll('a[href="#/"], a[href="#/home"], a[href="#/armoire"]').forEach(function (a) { if (/bureau|autre logiciel/i.test(a.textContent)) a.remove(); });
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
