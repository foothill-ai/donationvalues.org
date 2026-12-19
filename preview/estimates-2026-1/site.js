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

Promise.resolve().then(() => loadEstimates()).then(estimates => {
  document.querySelector('.status').textContent =
    'U.S. donations · ' + estimates.size.toLocaleString('en-US') + ' guide values';
  const samples = document.querySelector('#sample-items');
  for (const name of ['Winter coat', 'Jeans', 'Toaster']) {
    const item = [...estimates.values()].find(row => row.name === name);
    if (!item) continue;
    const link = document.createElement('a');
    link.href = 'catalog.html#' + item.id;
    const price = document.createElement('strong');
    price.textContent = dollars.format(item.estimate_cents / 100);
    link.append(name + ' · ' + item.unit, price);
    samples.append(link);
  }
  document.querySelector('.samples').hidden = !samples.childElementCount;
}).catch(() => {
  document.querySelector('.status').textContent = 'U.S. guide · Values unavailable';
});
