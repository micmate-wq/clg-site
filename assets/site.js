const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const slides = [...hero.querySelectorAll('.hero-slide')];
const images = slides.map(slide => slide.querySelector('img'));
const dots = [...hero.querySelectorAll('.slide-dot')];
const controls = hero.querySelector('.slide-controls');
const slideCount = controls.querySelector('.slide-count');
const pauseButton = hero.querySelector('.pause-slides');
const header = document.querySelector('.site-header');
const menuButton = header.querySelector('.menu-toggle');
const nav = header.querySelector('#primary-nav');
const slideDelay = 6500;

let current = 0;
let paused = motion.matches;
let inView = true;
let timer;
let request = 0;
let lenis;

function loadSlide(index) {
  const image = images[index];
  if (image.dataset.src) {
    image.src = image.dataset.src;
    delete image.dataset.src;
  }
  return image.decode();
}

async function showSlide(index) {
  const activeRequest = ++request;
  try {
    await loadSlide(index);
  } catch {
    return;
  }
  if (activeRequest !== request) return;

  current = index;
  slideCount.textContent = `${String(current + 1).padStart(2, '0')} / ${slides.length}`;
  slides.forEach((slide, i) => {
    slide.classList.toggle('active', i === current);
    if (i === current) slide.removeAttribute('aria-hidden');
    else slide.setAttribute('aria-hidden', 'true');
  });
  dots.forEach((dot, i) => {
    if (i === current) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });
}

function queueSlide(next = (current + 1) % slides.length) {
  clearTimeout(timer);
  if (paused || !inView || document.hidden) return;
  loadSlide(next).catch(() => {});
  timer = setTimeout(async () => {
    const activeRequest = request + 1;
    await showSlide(next);
    if (activeRequest === request) queueSlide((next + 1) % slides.length);
  }, slideDelay);
}

function setPaused(value) {
  paused = value;
  request++;
  pauseButton.textContent = paused ? 'Play' : 'Pause';
  pauseButton.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
  controls.classList.toggle('is-playing', !paused);
  queueSlide();
}

dots.forEach((dot, i) => dot.addEventListener('click', () => {
  setPaused(true);
  showSlide(i);
}));
pauseButton.addEventListener('click', () => setPaused(!paused));
controls.hidden = false;
setPaused(paused);

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) request++;
    queueSlide();
  }).observe(hero);

  const arrivals = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('arriving');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -30px 0px', threshold: .12 });
  document.querySelectorAll('.find-copy, .map-wrap, .previous-clients-heading, .previous-clients-image, .services h2, .service-item')
    .forEach(element => arrivals.observe(element));
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) request++;
  queueSlide();
});

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

header.classList.add('nav-ready');
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
header.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
  setMenu(false);
  menuButton.focus();
});

function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 36);
}

window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('pageshow', updateHeader);
updateHeader();

function updateScrolling() {
  if (motion.matches) {
    lenis?.destroy();
    lenis = undefined;
  } else if (!lenis && window.Lenis) {
    lenis = new window.Lenis({ autoRaf: true, lerp: .19, syncTouch: false });
  }
}

updateScrolling();
motion.addEventListener('change', () => {
  if (motion.matches) setPaused(true);
  updateScrolling();
});

document.addEventListener('click', event => {
  if (!lenis || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.classList.contains('skip-link')) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;

  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  target.focus({ preventScroll: true });
  lenis.scrollTo(link.hash === '#top' ? 0 : target);
});

// Phones: the clients' names scroll sideways, so the strip can take the keyboard (arrow keys move it).
const clientsScroll = document.querySelector('.clients-scroll');
const phone = window.matchMedia('(max-width: 620px)');
function updateClientsScroll() {
  if (phone.matches) {
    clientsScroll.tabIndex = 0;
    clientsScroll.setAttribute('role', 'region');
    clientsScroll.setAttribute('aria-label', 'Previous clients. Scroll sideways to see all the names.');
  } else {
    clientsScroll.removeAttribute('tabindex');
    clientsScroll.removeAttribute('role');
    clientsScroll.removeAttribute('aria-label');
    clientsScroll.scrollLeft = 0;
  }
}
updateClientsScroll();
phone.addEventListener('change', updateClientsScroll);

document.querySelector('#year').textContent = new Date().getFullYear();
