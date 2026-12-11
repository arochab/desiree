// Désirée, le geste. Au clic sur « Ajouter », chaque mot de la phrase part du message
// et va prendre sa place dans la citation de l'action (FLIP mot par mot, API Web Animations).
// L'état reste dans le navigateur. Même fichier pour la démo complète et pour le portfolio.
// Avec data-auto (page du portfolio), sans état enregistré, la démo joue le geste une fois, seule :
// il se voit sans clic. Rien n'est enregistré, et toute interaction du visiteur l'annule.
(() => {
  const CLE = 'desiree-geste-v1';
  const COURBE = 'cubic-bezier(.455,.03,.515,.955)'; // power2.inOut
  const calme = matchMedia('(prefers-reduced-motion: reduce)');

  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } };
  const ecrire = v => { try { v ? localStorage.setItem(CLE, JSON.stringify(v)) : localStorage.removeItem(CLE); return true; } catch { return false; } };

  document.querySelectorAll('.dg').forEach(dg => {
    const T = dg.dataset;
    const fr = (dg.closest('[lang]')?.lang || 'fr').startsWith('fr');
    const $ = s => dg.querySelector(s);
    const etiquette = $('.dg-etiquette'), titre = $('.dg-titre'), boutons = $('.dg-boutons'), annonce = $('.dg-annonce');
    const source = [...dg.querySelectorAll('.dg-source .dg-mot')], cible = [...dg.querySelectorAll('.dg-citation .dg-mot')];
    const heure = t => { const d = new Date(t), m = String(d.getMinutes()).padStart(2, '0'); return fr ? `${d.getHours()} h ${m}` : `${d.getHours()}:${m}`; };
    let etat = lire() || { etat: 'suggestion' };

    // Sans stockage, le geste marche le temps de la visite : la consigne de rechargement se cache.
    if (!ecrire(lire())) dg.querySelectorAll('.dg-recharge').forEach(e => { e.hidden = true; });

    // signaler : le visiteur a agi, la démo complète reporte l'état sur sa liste d'actions (événement dg:etat).
    // montre : la démo joue seule, rien n'est enregistré.
    function poser(nouvel, signaler, montre) {
      etat = nouvel;
      dg.dataset.etat = etat.etat;
      etiquette.textContent = etat.etat === 'afaire' ? T.lAfaire.replace('{h}', heure(etat.ajout))
        : etat.etat === 'fait' ? T.lFait.replace('{h}', heure(etat.fin)) : T.lSuggestion;
      if (!montre) ecrire(etat.etat === 'suggestion' ? null : etat);
      if (signaler) dg.dispatchEvent(new CustomEvent('dg:etat', { bubbles: true, detail: etat.etat }));
    }
    // Dans la démo complète, la liste d'actions fait foi : elle repose l'état sans animation.
    dg.addEventListener('dg:poser', e => {
      const { etat: x, quand } = e.detail;
      if (x && x !== etat.etat) poser({ etat: x, ajout: quand, fin: quand });
    });
    const dire = texte => { annonce.textContent = ''; requestAnimationFrame(() => { annonce.textContent = texte; }); };

    function ajouter(montre) {
      const avant = source.map(m => m.getBoundingClientRect()), b0 = boutons.getBoundingClientRect();
      poser({ etat: 'afaire', ajout: Date.now() }, !montre, montre);
      if (calme.matches) {
        $('.dg-citation').animate({ opacity: [0, 1] }, { duration: 150 });
      } else {
        dg.classList.add('dg-vol');
        const vols = cible.map((m, i) => {
          const a = avant[i], b = m.getBoundingClientRect();
          return m.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 650, delay: (cible.length - 1 - i) * 18, easing: COURBE, fill: 'backwards' }); // le dernier mot part le premier : les mots ne s'empilent pas
        });
        const b1 = boutons.getBoundingClientRect();
        boutons.animate([{ transform: `translateY(${b0.top - b1.top}px)` }, { transform: 'none' }], { duration: 650, easing: COURBE });
        Promise.all(vols.map(v => v.finished)).then(() => dg.classList.remove('dg-vol'));
      }
      etiquette.animate({ opacity: [0, 1] }, { duration: 150 });
      if (montre) return;
      titre.focus();
      dire(T.lAnnonceAjout);
    }

    // Lecture seule : 800 ms après que la phrase et les boutons sont entièrement visibles, un trait
    // se trace sous la phrase (450 ms), gonfle en bande (250 ms, transition CSS), Ajouter s'enfonce, le vol part.
    function montrer() {
      const minuteurs = [], vus = new Set();
      let annule = false;
      const plus = (ms, f) => minuteurs.push(setTimeout(f, ms));
      const obs = new IntersectionObserver(es => {
        es.forEach(e => e.intersectionRatio >= .98 ? vus.add(e.target) : vus.delete(e.target));
        if (vus.size < 2) return;
        obs.disconnect();
        // seule Literata compte ici, et 300 ms au plus : fonts.ready attendait aussi les polices lourdes du site
        Promise.race([document.fonts.load('1em Literata').catch(() => {}), new Promise(r => setTimeout(r, 300))]).then(() => {
          if (annule) return;
          plus(800, () => { dg.dataset.auto = 'trait'; });
          plus(1250, () => { delete dg.dataset.auto; });
          plus(1700, () => $('[data-geste=ajouter]').animate([{ transform: 'none' }, { transform: 'scale(.95)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }));
          plus(1860, () => ajouter(true));
        });
      }, { threshold: [0, .98, 1] });
      const annuler = () => { annule = true; obs.disconnect(); minuteurs.forEach(clearTimeout); delete dg.dataset.auto; };
      // le défilement au doigt n'annule rien : seuls un clic, une touche ou le focus dans le module
      ['click', 'keydown', 'focusin'].forEach(t => dg.addEventListener(t, annuler, { once: true, capture: true }));
      obs.observe($('.dg-source')); obs.observe(boutons);
    }

    function ecarter() {
      const fin = () => { poser({ etat: 'ecartee' }, true); $('.dg-rien').focus(); dire(T.lAnnonceEcart); };
      if (calme.matches) return fin();
      $('.dg-action').animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(8px)' }], { duration: 200, easing: 'ease-out' }).finished.then(fin);
    }

    dg.addEventListener('click', e => {
      const geste = e.target.closest('[data-geste]')?.dataset.geste;
      if (geste === 'ajouter') ajouter();
      else if (geste === 'ecarter') ecarter();
      else if (geste === 'terminer') { poser({ ...etat, etat: 'fait', fin: Date.now() }, true); titre.focus(); dire(T.lAnnonceFin); }
      else if (geste === 'zero') { poser({ etat: 'suggestion' }, true); $('[data-geste=ajouter]').focus(); dire(T.lAnnonceZero); }
    });

    poser(etat); // reprend l'état enregistré, sans animation
    if ('auto' in T && !lire()) {
      if (calme.matches) poser({ etat: 'afaire', ajout: Date.now() }, false, true); // mouvement réduit : l'état final, fixe
      else { dg.dataset.auto = 'attente'; montrer(); }
    }
  });

  // la capture du produit ne défile qu'au téléphone : son cadre ne prend le focus clavier que là
  const cadre = document.querySelector('.dg-defile'), tel = matchMedia('(max-width:699px)');
  const focusCadre = () => tel.matches ? cadre.tabIndex = 0 : cadre.removeAttribute('tabindex');
  if (cadre) { focusCadre(); tel.addEventListener('change', focusCadre); }
})();
