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
    update();
  };
  feed.src = 'img/feed-' + file + '.webp';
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
const list = extend(screens[0], 'list', 100 * 1534 / 1304);
const tiles = extend(screens[1], 'grid', 100 * 1510 / 1304);
const gallery = extend(tablet, 'ipad', 100 * 1600 / 750);

function controls(device) {
  const button = document.createElement('button');
  button.className = 'more';
  device.after(button);
  const state = {button, override:null, progress:0};
  button.addEventListener('click', () => {
    state.override = state.progress < .5 ? 1 : 0;
    update();
  });
  return state;
}
const mobile = controls(phone);
const pad = controls(tablet);
buttons.forEach((button, index) => {
  button.addEventListener('click', () => {
    mobile.override = null;
    mobile.button.hidden = index > 1;
    buttons.forEach((option, i) => {
      option.setAttribute('aria-pressed', String(i === index));
      screens[i].hidden = descriptions[i].hidden = i !== index;
    });
    update();
  });
});

const clamp = n => Math.min(1, Math.max(0, n));
function position(device, state, box, view) {
  const progress = (view - box.top) / (view + box.height);
  const tilt = moving() ? (1 - clamp(progress * 2)) ** 2 : 0;
  device.style.transform = tilt ? 'perspective(1100px) rotateY(' + (-24 * tilt) +
    'deg) rotateZ(' + (6 * tilt) + 'deg) scale(' + (1 - .18 * tilt) + ')' : '';
  const scroll = moving() ? clamp((progress - .29) / .34) : 0;
  state.progress = state.override ?? scroll;
  const label = state.progress < .5 ? 'Weitere Weine ↓' : 'Zurück zum Anfang ↑';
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
  list.style.transform = 'translate3d(0,' + (-100 * 300 / 1534 * p) + '%,0)';
  tiles.style.transform = 'translate3d(0,' + (-100 * 286 / 1510 * p) + '%,0)';
  gallery.style.transform = 'translate3d(0,' + (-100 * 397 / 1600 * t) + '%,0)';
}
function update() {
  if (!pending) requestAnimationFrame(render);
  pending = true;
}
function configureMotion() {
  motion.hidden = !reduced.matches;
  motion.textContent = manualMotion ? 'Animationen ausschalten' : 'Animationen einschalten';
  document.body.classList.toggle('motion-on', manualMotion);
  mobile.override = pad.override = null;
  render();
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

const annual = document.querySelector('#annual');
const digit = annual.querySelector('.digit');
const rate = document.querySelector('.annual-rate');
if ('IntersectionObserver' in window) {
  const end = Number(digit.textContent);
  const start = 20;
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .6) return;
    observer.disconnect();
    if (!moving()) return;

    // Keep the actual price available to screen readers throughout the countdown.
    annual.setAttribute('aria-hidden', 'true');
    rate.hidden = false;
    const began = performance.now();
    function count(now) {
      const t = moving() ? clamp((now - began) / 1400) : 1;
      digit.textContent = start - Math.floor((start - end) * t);
      if (t < 1) {
        requestAnimationFrame(count);
      } else {
        annual.removeAttribute('aria-hidden');
        rate.hidden = true;
      }
    }
    count(began);
  }, {threshold:.6});
  observer.observe(annual);
}
