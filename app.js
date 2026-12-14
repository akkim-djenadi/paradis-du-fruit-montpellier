/* ==========================================================================
   Dossier 10, Place de la Comédie — Interactivité & Visualisations
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initReadingProgress();
  initMobileNav();
  initScrollReveal();
  initBodaccChart();
  initScenarioSwitcher();
  initInseeChart();
  initSimulator();
  initSourceFilters();
  initActions();
});

/* 1. Barre de progression de lecture & lien actif */
function initReadingProgress() {
  const bar = document.getElementById('readingProgress');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  function update() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    if (bar) bar.style.width = `${pct}%`;

    const offset = scrollTop + 140;
    let activeId = '';
    for (const sec of sections) {
      if (sec.offsetTop <= offset) activeId = `#${sec.id}`;
    }
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === activeId);
    });
  }

  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* 2. Menu mobile */
function initMobileNav() {
  const btn = document.getElementById('mobileMenuBtn');
  const nav = document.getElementById('navLinks');
  if (!btn || !nav) return;

  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    });
  });
}

/* 3. Apparition au scroll (avec fallback sûr) */
function initScrollReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
  );

  els.forEach((el) => observer.observe(el));
}

/* 4. Graphique BODACC interactif */
function initBodaccChart() {
  const container = document.getElementById('bodaccChart');
  const sub = document.getElementById('bodaccSub');
  const buttons = document.querySelectorAll('[data-bodacc-view]');
  if (!container) return;

  const datasets = {
    sector: {
      subtitle: "Répartition des 149 établissements touchés par secteur d'activité (BODACC, 11 mois)",
      max: 100,
      items: [
        { label: 'Restauration / Bars / Hôtellerie', count: 81, pct: '54,4 %', width: 81, tone: 'terra' },
        { label: 'Alimentaire / Équipement / Autres', count: 34, pct: '22,8 %', width: 34, tone: 'muted' },
        { label: 'Beauté / Services à la personne', count: 18, pct: '12,1 %', width: 18, tone: 'slate' },
        { label: 'Maison / Loisirs / Culture', count: 16, pct: '10,7 %', width: 16, tone: 'slate' },
      ],
    },
    zone: {
      subtitle: 'Concentration géographique en cœur de ville et part des liquidations judiciaires (sur 149 dossiers)',
      max: 100,
      items: [
        { label: 'Liquidations judiciaires déjà prononcées (61 en cours + 50 clôturées)', count: 111, pct: '74,5 %', width: 74.5, tone: 'terra' },
        { label: "Écusson (cœur historique)", count: 64, pct: '43,0 %', width: 43.0, tone: 'ink' },
        { label: 'Hypercentre Comédie', count: 48, pct: '32,2 %', width: 32.2, tone: 'forest' },
        { label: 'Sauvegarde, redressement ou plan de continuation', count: 21, pct: '14,1 %', width: 14.1, tone: 'slate' },
      ],
    },
  };

  function render(view) {
    const data = datasets[view];
    if (!data) return;
    if (sub) sub.textContent = data.subtitle;

    container.innerHTML = data.items
      .map(
        (item) => `
        <div class="hbar-item">
          <div class="hbar-meta">
            <span class="hbar-label">${item.label}</span>
            <span class="hbar-val tabular">${item.count} commerces (${item.pct})</span>
          </div>
          <div class="hbar-track">
            <div class="hbar-fill ${item.tone}" data-width="${item.width}"></div>
          </div>
        </div>
      `
      )
      .join('');

    requestAnimationFrame(() => {
      container.querySelectorAll('.hbar-fill').forEach((bar) => {
        bar.style.width = `${bar.dataset.width}%`;
      });
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.bodaccView;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      render(view);
    });
  });

  render('sector');
}

/* 5. Bascule interactive : Avec terrasse vs Sans terrasse */
function initScenarioSwitcher() {
  const btnYes = document.getElementById('btnWithTerrace');
  const btnNo = document.getElementById('btnWithoutTerrace');
  if (!btnYes || !btnNo) return;

  const pdfLabel = document.getElementById('pdfScenarioLabel');
  const pdfVal = document.getElementById('pdfScenarioVal');
  const pdfBar = document.getElementById('pdfScenarioBar');
  const noTerraceVal = document.getElementById('noTerraceVal');
  const noTerraceBar = document.getElementById('noTerraceBar');
  const verdict = document.getElementById('scenarioVerdict');

  const cards = {
    invest: {
      el: document.getElementById('cardInvest'),
      val: document.getElementById('valInvest'),
      sub: document.getElementById('subInvest'),
    },
    jobs: {
      el: document.getElementById('cardJobs'),
      val: document.getElementById('valJobs'),
      sub: document.getElementById('subJobs'),
    },
    cap: {
      el: document.getElementById('cardCap'),
      val: document.getElementById('valCap'),
      sub: document.getElementById('subCap'),
    },
    tax: {
      el: document.getElementById('cardTax'),
      val: document.getElementById('valTax'),
      sub: document.getElementById('subTax'),
    },
  };

  function setScenario(withTerrace) {
    btnYes.className = `scenario-btn ${withTerrace ? 'active-yes' : ''}`;
    btnNo.className = `scenario-btn ${!withTerrace ? 'active-no' : ''}`;
    btnYes.setAttribute('aria-pressed', String(withTerrace));
    btnNo.setAttribute('aria-pressed', String(!withTerrace));

    if (withTerrace) {
      pdfLabel.textContent = 'Le Paradis du Fruit (10, Comédie — avec terrasse)';
      pdfVal.textContent = '2,50 M€ HT — Équilibre atteint';
      pdfVal.className = 'threshold-value forest tabular';
      pdfBar.style.width = '86.2%';
      pdfBar.style.background = 'var(--forest-800)';
      pdfBar.textContent = 'Viable dès la 2e année (2,20 – 2,50 M€ HT)';

      noTerraceVal.textContent = '1,15 M€ HT théorique → 0 € (projet bloqué)';
      noTerraceBar.style.width = '39.65%';
      noTerraceBar.style.background = '#8f9da8';
      noTerraceBar.textContent = 'Déficitaire dès le 1er jour';

      updateCard(cards.invest, true, '1,2 – 1,4 M€', 'Travaux & aménagement injectés localement');
      updateCard(cards.jobs, true, '25 à 30 CDI', '+ contrats étudiants en service continu');
      updateCard(cards.cap, true, '100 – 200 places', '300 à 350 m² + terrasse conforme à la Charte');
      updateCard(cards.tax, true, 'Redevance annuelle', 'Occupation du domaine public perçue chaque année');

      verdict.className = 'verdict-box is-ok';
      verdict.innerHTML =
        "<strong>Avec terrasse autorisée :</strong> Le modèle économique atteint son seuil d'équilibre dès la 2e année grâce au service continu en extérieur (jus pressés minute, coupes glacées, pauses d'après-midi et afterwork sous le climat méditerranéen). Le local vacant retrouve immédiatement vie.";
    } else {
      pdfLabel.textContent = 'Le Paradis du Fruit (10, Comédie — SANS terrasse)';
      pdfVal.textContent = '0 € réel (1,15 M€ théorique déficitaire)';
      pdfVal.className = 'threshold-value terra tabular';
      pdfBar.style.width = '39.65%';
      pdfBar.style.background = 'var(--terra-600)';
      pdfBar.textContent = 'Sous le seuil de rentabilité (-1,05 M€)';

      noTerraceVal.textContent = '0 € — Ouverture impossible (100 % bloqué)';
      noTerraceBar.style.width = '6%';
      noTerraceBar.style.background = 'var(--terra-700)';
      noTerraceBar.textContent = '0 €';

      updateCard(cards.invest, false, '0 € (100 % bloqué)', '1,2 à 1,4 M€ d’investissement privé perdus');
      updateCard(cards.jobs, false, '0 CDI créé', '25 à 30 CDI et emplois étudiants sacrifiés');
      updateCard(cards.cap, false, 'Local vacant', 'Vitrine majeure fermée au 10, place de la Comédie');
      updateCard(cards.tax, false, '0 € de recette', 'Aucune redevance de terrasse perçue par la Ville');

      verdict.className = 'verdict-box is-blocked';
      verdict.innerHTML =
        "<strong>Avec terrasse refusée (statu quo actuel) :</strong> Sans terrasse, le chiffre d'affaires chute autour de 1,15 M€ HT — très loin du seuil de rentabilité de 2,20 M€ HT. L'amortissement des travaux est impossible : le projet est bloqué, le local reste vide et la Ville ne perçoit aucune recette.";
    }
  }

  function updateCard(card, ok, val, sub) {
    if (!card.el) return;
    card.el.className = `impact-card ${ok ? 'is-ok' : 'is-blocked'}`;
    card.val.textContent = val;
    card.sub.textContent = sub;
  }

  btnYes.addEventListener('click', () => setScenario(true));
  btnNo.addEventListener('click', () => setScenario(false));
  setScenario(true);
}

/* 6. Graphique INSEE interactif */
function initInseeChart() {
  const container = document.getElementById('inseeChart');
  const sub = document.getElementById('inseeSub');
  const buttons = document.querySelectorAll('[data-insee-view]');
  if (!container) return;

  const datasets = {
    poverty: {
      subtitle: 'Part de la population vivant avec moins de 1 296 €/mois (seuil officiel de pauvreté, INSEE)',
      max: 36,
      items: [
        { label: 'Ville de Montpellier (74 191 habitants concernés)', val: '31,0 % — Près d’1 habitant sur 3', num: 31.0, tone: 'terra' },
        { label: "Département de l'Hérault (34)", val: '21,0 % — 1 habitant sur 5', num: 21.0, tone: 'slate' },
        { label: 'Moyenne France métropolitaine', val: '15,9 % — Près de deux fois moins', num: 15.9, tone: 'forest' },
      ],
    },
    unemployment: {
      subtitle: 'Taux de chômage au sens du recensement chez les 15–64 ans (INSEE RP2023)',
      max: 22,
      items: [
        { label: 'Commune de Montpellier', val: '18,3 % des actifs', num: 18.3, tone: 'terra' },
        { label: "Département de l'Hérault (34)", val: '14,5 % des actifs', num: 14.5, tone: 'slate' },
        { label: 'Moyenne France métropolitaine', val: '11,4 % des actifs', num: 11.4, tone: 'forest' },
      ],
    },
  };

  function render(view) {
    const data = datasets[view];
    if (!data) return;
    if (sub) sub.textContent = data.subtitle;

    container.innerHTML = data.items
      .map((item) => {
        const width = Math.min(100, (item.num / data.max) * 100).toFixed(1);
        return `
          <div class="hbar-item">
            <div class="hbar-meta">
              <span class="hbar-label">${item.label}</span>
              <span class="hbar-val tabular">${item.val}</span>
            </div>
            <div class="hbar-track">
              <div class="hbar-fill ${item.tone}" data-width="${width}"></div>
            </div>
          </div>
        `;
      })
      .join('');

    requestAnimationFrame(() => {
      container.querySelectorAll('.hbar-fill').forEach((bar) => {
        bar.style.width = `${bar.dataset.width}%`;
      });
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.inseeView;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      render(view);
    });
  });

  render('poverty');
}

/* 7. Simulateur cumulé sur la durée du contrat (1 à 10 ans) */
function initSimulator() {
  const sliderCa = document.getElementById('sliderCa');
  const sliderJobs = document.getElementById('sliderJobs');
  const sliderYears = document.getElementById('sliderYears');
  if (!sliderCa || !sliderJobs || !sliderYears) return;

  const outCa = document.getElementById('outCa');
  const outJobs = document.getElementById('outJobs');
  const outYears = document.getElementById('outYears');

  const simTotalCa = document.getElementById('simTotalCa');
  const simTotalCaNote = document.getElementById('simTotalCaNote');
  const simJobsYears = document.getElementById('simJobsYears');
  const simJobsNote = document.getElementById('simJobsNote');
  const simMeals = document.getElementById('simMeals');

  const fmtDec = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const fmtInt = new Intl.NumberFormat('fr-FR');

  function update() {
    const ca = parseFloat(sliderCa.value); // M€ HT / an
    const jobs = parseInt(sliderJobs.value, 10);
    const years = parseInt(sliderYears.value, 10);

    outCa.textContent = `${fmtDec.format(ca)} M€ / an`;
    outJobs.textContent = `${jobs} CDI`;
    outYears.textContent = years === 1 ? '1 an' : `${years} ans`;

    const totalCa = ca * years;
    const jobsYears = jobs * years;
    // Ticket moyen 27 € TTC -> ~24,55 € HT (TVA restauration 10 %)
    const meals = Math.round(((totalCa * 1_000_000) / (27 / 1.1)) / 1000) * 1000;

    simTotalCa.textContent = `${fmtDec.format(totalCa)} M€ HT`;
    simTotalCaNote.textContent = `Chiffre d'affaires généré en cœur de ville sur ${years === 1 ? '1 an' : `${years} ans`} (hors investissement initial)`;
    simJobsYears.textContent = `${fmtInt.format(jobsYears)} emplois-ans`;
    simJobsNote.textContent = `${jobs} salaires CDI versés chaque mois localement + emplois étudiants`;
    simMeals.textContent = `~${fmtInt.format(meals)}`;
  }

  [sliderCa, sliderJobs, sliderYears].forEach((s) => s.addEventListener('input', update));
  update();
}

/* 8. Filtres sur l'index des sources */
function initSourceFilters() {
  const pills = document.querySelectorAll('.filter-pill');
  const items = document.querySelectorAll('.source-item');
  const countEl = document.getElementById('sourcesCount');
  if (!pills.length || !items.length) return;

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const filter = pill.dataset.filter;
      pills.forEach((p) => p.classList.toggle('active', p === pill));

      let visible = 0;
      items.forEach((item) => {
        const match = filter === 'all' || item.dataset.category === filter;
        item.style.display = match ? '' : 'none';
        if (match) visible += 1;
      });

      if (countEl) {
        countEl.textContent = `${visible} source${visible > 1 ? 's' : ''} affichée${visible > 1 ? 's' : ''}`;
      }
    });
  });
}

/* 9. Actions Exporter PDF & Copier le lien */
function initActions() {
  const printBtns = [document.getElementById('printBtn'), document.getElementById('printBtnBottom')];
  const copyBtn = document.getElementById('copyLinkBtn');
  const toast = document.getElementById('toast');
  let toastTimer;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2800);
  }

  printBtns.forEach((btn) => {
    if (btn) btn.addEventListener('click', () => window.print());
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast('Lien du dossier copié dans le presse-papiers.');
      } catch {
        showToast('Copiez directement l’URL dans votre barre d’adresse.');
      }
    });
  }
}
