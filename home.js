// The pages in /fr/, /it/ and /en/ share this script; images sit next to it.
const base = new URL('.', document.currentScript.src).href;
const text = {
  de: ['Mehr Weine zeigen ↓', 'Zurück zum Anfang ↑', 'Animationen einschalten', 'Animationen ausschalten'],
  fr: ['Voir plus de vins ↓', 'Retour au début ↑', 'Activer les animations', 'Désactiver les animations'],
  it: ['Mostra altri vini ↓', 'Torna all’inizio ↑', 'Attiva le animazioni', 'Disattiva le animazioni'],
  en: ['Show more wines ↓', 'Back to the top ↑', 'Turn animations on', 'Turn animations off'],
}[document.documentElement.lang.slice(0, 2)];
const buttons = document.querySelectorAll('.choices button');
const phone = document.querySelector('.phone');
const figure = phone.closest('figure');
const tablet = document.querySelector('.ipad');
const stage = document.querySelector('.ipad-stage');
const descriptions = document.querySelectorAll('.copy p');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = document.querySelector('#motion');
let manualMotion = false;
const moving = () => !reduced.matches || manualMotion;

// Keep the original screenshot as a static fallback and as fixed app chrome.
function extend(container, file, length) {
  const strip = document.createElement('div');
  strip.className = 'preview-strip';
  const feed = new Image();
  feed.alt = '';
  feed.className = 'feed';
  feed.style.setProperty('--length', length + '%');
  feed.onload = () => {
    strip.append(feed);
    container.append(strip);
    // On the iPhone the list runs under the floating tab bar, so lay the bar on top.
    if (container.classList.contains('screen')) {
      const bar = new Image();
      bar.alt = '';
      bar.className = 'tabbar';
      bar.src = base + 'img/iphone-tabbar.webp?v=20261213';
      container.append(bar);
    }
    update();
  };
  feed.src = base + 'img/feed-' + file + '.webp?v=2026121302';
  return feed;
}

const screens = Array.from(phone.querySelectorAll('img'), image => {
  const screen = document.createElement('div');
  screen.className = 'screen';
  screen.hidden = image.hidden;
  image.replaceWith(screen);
  image.hidden = false;
  screen.append(image);
  return screen;
});
const list = extend(screens[0], 'list', 100 * 2058 / 1304);
const tiles = extend(screens[1], 'grid', 100 * 1905 / 1304);
// Phones get the 600 px gallery, the same picture at half the weight.
const gallery = extend(tablet, matchMedia('(max-width: 800px)').matches ? 'ipad-600' : 'ipad', 100 * 2984 / 900);

function controls(device) {
  const button = document.createElement('button');
  button.className = 'more';
  device.after(button);
  const state = {button, override:null, progress:0};
  button.addEventListener('click', () => {
    state.override = state.progress < .98 ? 1 : 0;
    update();
  });
  return state;
}
const mobile = controls(phone);
const pad = controls(tablet);
let current = 0;
function show(index) {
  current = index;
  mobile.override = null;
  mobile.button.hidden = index > 1;
  buttons.forEach((option, i) => {
    option.setAttribute('aria-pressed', String(i === index));
    screens[i].hidden = descriptions[i].hidden = i !== index;
  });
  update();
}
buttons.forEach((button, index) => {
  button.addEventListener('click', () => {
    tour.stopped = true; // the visitor has taken over
    clearTimeout(tour.timer);
    show(index);
  });
});

// Whoever lingers on the section gets a tour: after a few quiet seconds the
// views take turns. Scrolling restarts the wait, pointing at the view buttons or
// keyboard focus in the section pauses it, and choosing a view ends it for good.
const tour = {stopped:false, visible:false, held:false, timer:0};
const DWELL = 4500;
function schedule() {
  clearTimeout(tour.timer);
  if (tour.stopped || !tour.visible || tour.held || !moving() || document.hidden) return;
  tour.timer = setTimeout(() => {
    show((current + 1) % buttons.length);
    schedule();
  }, DWELL);
}
new IntersectionObserver(([entry]) => {
  tour.visible = entry.isIntersecting;
  schedule();
}, {threshold:.8}).observe(phone);
const hold = held => () => { tour.held = held; schedule(); };
const choices = document.querySelector('.choices');
choices.addEventListener('pointerenter', hold(true));
choices.addEventListener('pointerleave', hold(false));
const area = document.querySelector('#funktionen');
area.addEventListener('focusin', hold(true));
area.addEventListener('focusout', hold(false));
window.addEventListener('scroll', schedule, {passive:true});
document.addEventListener('visibilitychange', schedule);

const clamp = n => Math.min(1, Math.max(0, n));
function position(device, state, box, view) {
  const progress = (view - box.top) / (view + box.height);
  const tilt = moving() ? (1 - clamp(progress * 2)) ** 2 : 0;
  device.style.transform = tilt ? 'perspective(1100px) rotateY(' + (-24 * tilt) +
    'deg) rotateZ(' + (6 * tilt) + 'deg) scale(' + (1 - .18 * tilt) + ')' : '';
  const scroll = moving() ? clamp((progress - .29) / .34) : 0;
  state.progress = state.override ?? scroll;
  // Only offer the way back once the list has really reached its end.
  const label = state.progress < .98 ? text[0] : text[1];
  if (state.button.textContent !== label) state.button.textContent = label;
  return state.progress;
}

let pending = false;
function render() {
  pending = false;
  const view = window.innerHeight;
  const box = figure.getBoundingClientRect();
  const ipad = stage.getBoundingClientRect();
  const p = position(phone, mobile, box, view);
  const t = position(tablet, pad, ipad, view);
  // Translate the actual image, avoiding inherited animated variables on iOS.
  list.style.transform = 'translate3d(0,' + (-100 * 600 / 2058 * p) + '%,0)';
  tiles.style.transform = 'translate3d(0,' + (-100 * 572 / 1905 * p) + '%,0)';
  gallery.style.transform = 'translate3d(0,' + (-100 * 800 / 2984 * t) + '%,0)';
}
function update() {
  if (!pending) requestAnimationFrame(render);
  pending = true;
}
function configureMotion() {
  motion.hidden = !reduced.matches;
  motion.textContent = manualMotion ? text[3] : text[2];
  document.body.classList.toggle('motion-on', manualMotion);
  mobile.override = pad.override = null;
  render();
  schedule();
}
motion.addEventListener('click', () => {
  manualMotion = !manualMotion;
  configureMotion();
});
window.addEventListener('scroll', update, {passive:true});
window.addEventListener('resize', update);
window.addEventListener('pageshow', update);
window.visualViewport?.addEventListener('scroll', update);
reduced.addEventListener('change', () => {
  manualMotion = false;
  configureMotion();
});
configureMotion();


// The language menu works without script; this only closes it again.
const language = document.querySelector('.lang');
document.addEventListener('click', event => {
  if (!language.contains(event.target)) language.open = false;
});
language.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !language.open) return;
  language.open = false;
  language.querySelector('summary').focus();
});
