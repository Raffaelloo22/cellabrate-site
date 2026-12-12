const buttons = document.querySelectorAll('.choices button');
const phone = document.querySelector('.phone');
const figure = phone.closest('figure');
const tablet = document.querySelector('.tablet img');
const descriptions = document.querySelectorAll('.copy p');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Clip copies of the same screenshot to keep the toolbar and tab bar stationary.
const screens = Array.from(phone.querySelectorAll('img'), (image, index) => {
  const screen = document.createElement('div');
  screen.className = 'screen';
  screen.hidden = image.hidden;
  image.replaceWith(screen);
  image.hidden = false;
  screen.append(image);
  if (index < 2) {
    screen.classList.add('moving');
    image.className = 'feed';
    for (const part of ['top', 'bottom']) {
      const overlay = image.cloneNode();
      overlay.className = part;
      overlay.setAttribute('aria-hidden', 'true');
      screen.append(overlay);
    }
  }
  return screen;
});

phone.classList.add('scrolling');
buttons.forEach((button, index) => {
  button.addEventListener('click', () => {
    phone.classList.toggle('scrolling', index < 2);
    buttons.forEach((option, i) => {
      option.setAttribute('aria-pressed', String(i === index));
      screens[i].hidden = descriptions[i].hidden = i !== index;
    });
  });
});

const clamp = n => Math.min(1, Math.max(0, n));
function pose(progress) {
  const tilt = (1 - clamp(progress * 2)) ** 2;
  return 'perspective(1100px) rotateY(' + (-24 * tilt) + 'deg) rotateZ(' +
    (6 * tilt) + 'deg) scale(' + (1 - .18 * tilt) + ')';
}

let pending = false;
function render() {
  pending = false;
  if (reduced.matches) {
    phone.style.transform = tablet.style.transform = '';
    return;
  }
  const view = window.innerHeight;
  const box = figure.getBoundingClientRect();
  const ipad = tablet.getBoundingClientRect();
  const progress = (view - box.top) / (view + box.height);
  phone.style.transform = pose(progress);
  phone.style.setProperty('--offset', -6.5 * clamp((progress - .26) / .5) + '%');
  tablet.style.transform = pose((view - ipad.top) / (view + ipad.height));
}
function update() {
  if (!pending) requestAnimationFrame(render);
  pending = true;
}
window.addEventListener('scroll', update, {passive:true});
window.addEventListener('resize', update);
reduced.addEventListener('change', update);
render();

const annual = document.querySelector('#annual');
const digit = annual.querySelector('.digit');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .6) return;
    observer.disconnect();
    if (reduced.matches) return;
    const start = performance.now();
    const end = Number(digit.textContent);
    annual.setAttribute('aria-label', annual.textContent);
    digit.setAttribute('aria-hidden', 'true');
    function count(now) {
      const t = reduced.matches ? 1 : clamp((now - start) / 850);
      digit.textContent = Math.round(end * (1 - (1 - t) ** 2));
      if (t < 1) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  }, {threshold:.6});
  observer.observe(annual);
}
