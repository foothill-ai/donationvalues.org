const menu = document.querySelector('.menu');
const navigation = document.querySelector('nav');
menu.hidden = false;
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') === 'true';
  menu.setAttribute('aria-expanded', String(!open));
});
navigation.addEventListener('click', () => menu.setAttribute('aria-expanded', 'false'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});

const tasks = document.querySelectorAll('#checklist input');
const progress = document.querySelector('.progress');
const resetButton = document.querySelector('#reset');
function showProgress() {
  const completed = Array.from(tasks).filter(task => task.checked).length;
  progress.textContent = completed + ' of ' + tasks.length + ' completed';
  progress.hidden = resetButton.hidden = completed === 0;
}
document.querySelector('fieldset').addEventListener('change', showProgress);
resetButton.addEventListener('click', () => {
  tasks.forEach(task => task.checked = false);
  showProgress();
  tasks[0].focus();
});
showProgress();

const printButton = document.querySelector('#print');
printButton.hidden = false;
printButton.addEventListener('click', () => window.print());
let closedSections = [];
window.addEventListener('beforeprint', () => {
  closedSections = document.querySelectorAll('#records details:not([open])');
  closedSections.forEach(section => section.open = true);
});
window.addEventListener('afterprint', () => {
  closedSections.forEach(section => section.open = false);
});
