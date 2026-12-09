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

// Le filtre annonce le nombre de résultats aux lecteurs d’écran.
const filters = document.querySelector('.filters');
const projects = document.querySelectorAll('[data-category]');
const projectStatus = document.querySelector('#project-status');

filters.hidden = false;
filters.addEventListener('click', (event) => {
  const selected = event.target.closest('[data-filter]');
  if (!selected || selected.getAttribute('aria-pressed') === 'true') return;

  filters.querySelectorAll('[data-filter]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button === selected));
  });

  let visible = 0;
  for (const project of projects) {
    project.hidden = selected.dataset.filter !== 'all' && project.dataset.category !== selected.dataset.filter;
    if (project.hidden) continue;

    if (!reducedMotion.matches && typeof project.animate === 'function') {
      project.getAnimations().forEach((animation) => animation.cancel());
      project.animate(
        [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 280, delay: visible * 35, easing: 'cubic-bezier(.2, .65, .3, 1)', fill: 'backwards' },
      );
    }
    visible++;
  }
  projectStatus.textContent = visible === 1 ? '1 réalisation affichée.' : `${visible} réalisations affichées.`;
});

// Le défilement natif laisse les photos accessibles au clavier et au toucher.
const galleryTrack = document.querySelector('#terrain-photos');
const galleryToggle = document.querySelector('.gallery-toggle');
const gallerySlides = galleryTrack.querySelectorAll('figure');
const canHover = window.matchMedia('(hover: hover)');
let galleryPaused = reducedMotion.matches;

function updateGalleryButton() {
  galleryToggle.textContent = galleryPaused ? 'Lancer le défilement' : 'Mettre en pause';
}

galleryToggle.hidden = false;
updateGalleryButton();
galleryToggle.addEventListener('click', () => {
  galleryPaused = !galleryPaused;
  updateGalleryButton();
});
reducedMotion.addEventListener('change', (event) => {
  galleryPaused = event.matches;
  updateGalleryButton();
});

window.setInterval(() => {
  if (galleryPaused || document.hidden || galleryTrack.matches(':focus-within, :active')) return;
  if (canHover.matches && galleryTrack.matches(':hover')) return;

  const bounds = galleryTrack.getBoundingClientRect();
  if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;

  const end = galleryTrack.scrollWidth - galleryTrack.clientWidth;
  if (end <= 1) return;
  const step = gallerySlides[1].offsetLeft - gallerySlides[0].offsetLeft;
  const left = galleryTrack.scrollLeft >= end - 2 ? 0 : Math.min(end, galleryTrack.scrollLeft + step);
  galleryTrack.scrollTo({ left, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
}, 3500);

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
