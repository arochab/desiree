// Désirée, le geste. Au clic sur « Ajouter », chaque mot de la phrase part du message
// et va prendre sa place dans la citation de l'action (FLIP mot par mot, API Web Animations).
// L'état reste dans le navigateur. Même fichier pour la démo complète et pour le portfolio.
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
    function poser(nouvel, signaler) {
      etat = nouvel;
      dg.dataset.etat = etat.etat;
      etiquette.textContent = etat.etat === 'afaire' ? T.lAfaire.replace('{h}', heure(etat.ajout))
        : etat.etat === 'fait' ? T.lFait.replace('{h}', heure(etat.fin)) : T.lSuggestion;
      ecrire(etat.etat === 'suggestion' ? null : etat);
      if (signaler) dg.dispatchEvent(new CustomEvent('dg:etat', { bubbles: true, detail: etat.etat }));
    }
    // Dans la démo complète, la liste d'actions fait foi : elle repose l'état sans animation.
    dg.addEventListener('dg:poser', e => {
      const { etat: x, quand } = e.detail;
      if (x && x !== etat.etat) poser({ etat: x, ajout: quand, fin: quand });
    });
    const dire = texte => { annonce.textContent = ''; requestAnimationFrame(() => { annonce.textContent = texte; }); };

    function ajouter() {
      const avant = source.map(m => m.getBoundingClientRect()), b0 = boutons.getBoundingClientRect();
      poser({ etat: 'afaire', ajout: Date.now() }, true);
      if (calme.matches) {
        $('.dg-citation').animate({ opacity: [0, 1] }, { duration: 150 });
      } else {
        dg.classList.add('dg-vol');
        const vols = cible.map((m, i) => {
          const a = avant[i], b = m.getBoundingClientRect();
          return m.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 650, easing: COURBE });
        });
        const b1 = boutons.getBoundingClientRect();
        boutons.animate([{ transform: `translateY(${b0.top - b1.top}px)` }, { transform: 'none' }], { duration: 650, easing: COURBE });
        Promise.all(vols.map(v => v.finished)).then(() => dg.classList.remove('dg-vol'));
      }
      etiquette.animate({ opacity: [0, 1] }, { duration: 150 });
      titre.focus();
      dire(T.lAnnonceAjout);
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
  });
})();
