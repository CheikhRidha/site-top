'use strict';

// Les liens d’ancrage restent natifs. Le CSS gère le défilement et le mouvement réduit.
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const mobile = window.matchMedia('(width < 48rem)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.hidden = mobile.matches && !open;
}

function syncMenu() {
  menu.hidden = !mobile.matches;
  setMenu(false);
}

syncMenu();
mobile.addEventListener('change', syncMenu);
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!mobile.matches || !link) return;

  const destination = document.querySelector(link.hash);
  if (destination) {
    destination.setAttribute('tabindex', '-1');
    destination.focus({ preventScroll: true });
  }
  setMenu(false);
});
document.querySelector('.header').addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

// Une animation par bloc, déclenchée à son entrée dans la fenêtre.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('reveal-pending');
      observer.unobserve(entry.target);
    }
  });

  document.querySelectorAll('[data-reveal]').forEach((element) => {
    element.classList.add('reveal-pending');
    observer.observe(element);
  });
}

// Le filtre « Toutes » affiche les réalisations par groupes de deux.
const filters = document.querySelector('.filters');
const projects = document.querySelectorAll('[data-category]');
const projectYears = document.querySelectorAll('.timeline-year');
const projectStatus = document.querySelector('#project-status');
const moreProjects = document.querySelector('.project-more');
const projectPageSize = 2;
let activeProjectFilter = 'all';
let projectLimit = projectPageSize;

function renderProjects(animateFrom = Infinity) {
  const showAll = activeProjectFilter === 'all';
  const limit = showAll ? projectLimit : Infinity;
  let visible = 0;

  for (const project of projects) {
    const matches = showAll || project.dataset.category.split(' ').includes(activeProjectFilter);
    project.hidden = !matches || visible >= limit;
    if (project.hidden) continue;

    if (visible >= animateFrom && !reducedMotion.matches && typeof project.animate === 'function') {
      project.getAnimations().forEach((animation) => animation.cancel());
      project.animate(
        [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 280, delay: (visible - animateFrom) * 35, easing: 'cubic-bezier(.2, .65, .3, 1)', fill: 'backwards' },
      );
    }
    visible++;
  }
  for (const year of projectYears) {
    year.hidden = !year.querySelector('article:not([hidden])');
  }

  const hasMore = showAll && visible < projects.length;
  moreProjects.hidden = !hasMore;
  if (hasMore) projectStatus.textContent = `${visible} réalisations sur ${projects.length} affichées.`;
  else projectStatus.textContent = visible === 1 ? '1 réalisation affichée.' : `${visible} réalisations affichées.`;
}

filters.hidden = false;
renderProjects();
filters.addEventListener('click', (event) => {
  const selected = event.target.closest('[data-filter]');
  if (!selected || selected.dataset.filter === activeProjectFilter) return;

  activeProjectFilter = selected.dataset.filter;
  projectLimit = projectPageSize;
  filters.querySelectorAll('[data-filter]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button === selected));
  });
  renderProjects(0);
});
moreProjects.addEventListener('click', () => {
  const firstNewProject = projects[projectLimit];
  if (!firstNewProject || activeProjectFilter !== 'all') return;
  const previousLimit = projectLimit;
  projectLimit += projectPageSize;
  renderProjects(previousLimit);
  const heading = firstNewProject.querySelector('h4');
  heading.setAttribute('tabindex', '-1');
  heading.focus();
});

// Les logos de la brochure servent de secours si une source externe ne répond pas.
document.querySelectorAll('.partners img[data-logo-fallback]').forEach((logo) => {
  function useLocalLogo() {
    logo.src = logo.dataset.logoFallback;
    logo.removeAttribute('data-logo-fallback');
  }

  if (logo.complete && logo.naturalWidth === 0) useLocalLogo();
  else logo.addEventListener('error', useLocalLogo, { once: true });
});

// Le nom reste lisible si un fournisseur externe ne renvoie pas son logo.
document.querySelectorAll('.partner-names img').forEach((logo) => {
  function handleMissingLogo() {
    const alternate = logo.dataset.alternateSrc;
    if (alternate) {
      delete logo.dataset.alternateSrc;
      logo.src = alternate;
    } else {
      logo.hidden = true;
    }
  }

  logo.addEventListener('error', handleMissingLogo);
  if (logo.complete && logo.naturalWidth === 0) handleMissingLogo();
});

// Les deux galeries partagent la navigation au clavier et le réglage de mouvement.
function mountCarousel(track, { speed, autoplayDelay, loop = true, ...options }) {
  const carousel = new window.Swiper(track, {
    ...options,
    loop,
    speed: reducedMotion.matches ? 0 : speed,
    autoplay: {
      delay: autoplayDelay,
      disableOnInteraction: false,
      pauseOnMouseEnter: true,
    },
  });

  function syncAutoplay() {
    carousel.params.speed = reducedMotion.matches ? 0 : speed;
    if (reducedMotion.matches || carousel.isLocked || track.matches(':focus-within')) {
      carousel.autoplay.stop();
    } else if (!carousel.autoplay.running) {
      carousel.autoplay.start();
    }
  }

  syncAutoplay();
  carousel.on('lock unlock', syncAutoplay);
  reducedMotion.addEventListener('change', syncAutoplay);
  track.addEventListener('focusin', syncAutoplay);
  track.addEventListener('focusout', () => window.requestAnimationFrame(syncAutoplay));
  track.addEventListener('keydown', (event) => {
    if (carousel.isLocked || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') carousel.slidePrev();
    else carousel.slideNext();
  });
}

if (typeof window.Swiper === 'function') {
  mountCarousel(document.querySelector('#terrain-photos'), {
    slidesPerView: 1.15,
    spaceBetween: 14,
    speed: 900,
    autoplayDelay: 2400,
    breakpoints: {
      608: { slidesPerView: 2 },
      768: { slidesPerView: 3 },
    },
    a11y: { slideLabelMessage: 'Photo {{index}} sur {{slidesLength}}' },
  });

  mountCarousel(document.querySelector('.partner-carousel'), {
    loop: false,
    rewind: true,
    slidesPerView: 2,
    spaceBetween: 12,
    speed: 750,
    autoplayDelay: 2600,
    breakpoints: {
      560: { slidesPerView: 3 },
      768: { slidesPerView: 5 },
    },
    a11y: { slideRole: 'listitem', slideLabelMessage: '' },
  });
}

// La validation native couvre les champs requis et le format de l’adresse.
const form = document.querySelector('#contact-form');
const formStatus = document.querySelector('#form-status');
const mailto = document.querySelector('#contact-email').getAttribute('href');

form.hidden = false;
form.addEventListener('input', (event) => {
  event.target.setCustomValidity('');
  formStatus.hidden = true;
});
form.addEventListener('submit', (event) => {
  event.preventDefault();

  for (const field of form.querySelectorAll('[required]')) {
    if (field.value.trim()) continue;
    field.setCustomValidity('Veuillez renseigner ce champ.');
    field.reportValidity();
    return;
  }

  const fields = new FormData(form);
  const subject = fields.get('sujet').trim();
  const message = [
    fields.get('message').trim(),
    '',
    `Nom : ${fields.get('nom').trim()}`,
    `E-mail : ${fields.get('email').trim()}`,
  ].join('\r\n');
  formStatus.textContent = 'Envoyez le brouillon depuis votre application de messagerie. Si elle ne s’ouvre pas, utilisez l’adresse e-mail affichée sur cette page.';
  formStatus.hidden = false;
  window.location.href = `${mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
});
