const buttons = document.querySelectorAll('.choices button');
const screens = document.querySelectorAll('.phone img');
const descriptions = document.querySelectorAll('.copy p');

buttons.forEach((button, index) => {
  button.addEventListener('click', () => {
    buttons.forEach((option, i) => {
      option.setAttribute('aria-pressed', String(i === index));
      screens[i].hidden = descriptions[i].hidden = i !== index;
    });
  });
});
