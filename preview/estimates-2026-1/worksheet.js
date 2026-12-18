// Donor-entered evidence stays in this form. Nothing is submitted or stored.
const form = document.querySelector('#worksheet');
const sales = document.querySelector('#sales');
const gift = document.querySelector('#gift');
const money = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
const value = (row, key) => row.querySelector(key).value.trim();
const normalize = text => text.toLowerCase().replace(/\s+/g, ' ');
const counts = list => {
  const result = new Map();
  for (const key of list) result.set(key, (result.get(key) || 0) + 1);
  return result;
};

function evaluateSale(row, sources) {
  if (!Number.isFinite(gift.valueAsNumber)) return 'Enter the donation date above.';
  const age = (gift.valueAsNumber - row.querySelector('.sold').valueAsNumber) / 86400000;
  if (!Number.isFinite(age)) return 'Enter the sale date.';
  if (age < 0) return 'Excluded. The sale followed your donation.';
  if (age >= 90) return 'Excluded. Outside the 90-day window.';
  const amount = row.querySelector('.amount');
  const cents = Math.round(amount.valueAsNumber * 100);
  if (!amount.validity.valid || !Number.isSafeInteger(cents) || cents < 1 ||
      cents > Number.MAX_SAFE_INTEGER / 2 || !/^\d*\.?\d{0,2}$/.test(amount.value)) {
    return 'Enter a positive sale price in dollars and cents.';
  }
  if (!value(row, '.seller') || !value(row, '.details') || !value(row, '.source')) {
    return 'Add the seller, item details and a unique source reference.';
  }
  if (sources.get(normalize(value(row, '.source'))) > 1) return 'Excluded. Repeated source reference.';
  if (!row.querySelector('.confirmed').checked) return 'Excluded until you confirm the comparison.';
  return cents;
}

function update() {
  const rows = [...sales.children];
  const sources = counts(rows.map(row => normalize(value(row, '.source'))));
  const prices = [];
  const sellers = [];
  rows.forEach((row, i) => {
    row.querySelector('.number').textContent = i + 1;
    const empty = ![...row.querySelectorAll('input, textarea')].some(control =>
      control.type === 'checkbox' ? control.checked : control.value.trim() || control.validity.badInput);
    row.classList.toggle('empty', empty);
    const result = empty ? '' : evaluateSale(row, sources);
    const accepted = typeof result === 'number';
    row.querySelector('.reason').textContent = accepted ? 'Included in your sample.' : result;
    if (accepted) {
      prices.push(result);
      sellers.push(normalize(value(row, '.seller')));
    }
  });
  const n = prices.length;
  const groups = counts(sellers);
  const outcome = document.querySelector('#outcome');
  const summary = document.querySelector('#summary');
  const count = n + (n === 1 ? ' sale' : ' sales') + ' from ' + groups.size +
    (groups.size === 1 ? ' seller.' : ' sellers.');
  outcome.textContent = n ? 'Limited evidence' : 'Your evidence';
  if (!n) {
    summary.textContent = 'No sales included yet. You can still save your receipt details and explain the value you chose.';
  } else if (n < 5) {
    summary.textContent = count + ' Keep these examples. The pilot needs at least five sales to show a median.';
  } else if (groups.size < 3 || 2 * Math.max(...groups.values()) > n) {
    summary.textContent = count + ' The pilot needs at least three independent sellers, with no seller providing more than half the sales.';
  } else if (!['#item', '#condition', '#market'].every(key => value(form, key))) {
    summary.textContent = count + ' Complete your item description, condition and market above.';
  } else {
    prices.sort((a, b) => a - b);
    const median = Math.round((prices[Math.floor((n - 1) / 2)] + prices[Math.floor(n / 2)]) / 2);
    const usd = cents => money.format(cents / 100);
    outcome.textContent = 'Your sample median · ' + usd(median);
    summary.textContent = count + ' The middle half of prices runs from ' + usd(prices[Math.ceil(n / 4) - 1]) +
      ' to ' + usd(prices[Math.ceil(3 * n / 4) - 1]) + '.';
  }
}

function addSale(focus) {
  const row = document.querySelector('#sale-template').content.firstElementChild.cloneNode(true);
  row.querySelector('.remove').addEventListener('click', () => {
    row.remove();
    update();
    document.querySelector('#add').focus();
  });
  sales.append(row);
  update();
  if (focus) row.querySelector('.sold').focus();
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', update);
document.querySelector('#add').addEventListener('click', () => addSale(true));
document.querySelector('#clear-worksheet').addEventListener('click', () => {
  if (!window.confirm('Clear this worksheet and all the sales you entered?')) return;
  form.reset();
  sales.replaceChildren();
  addSale(false);
  document.querySelector('#item').focus();
});
document.querySelector('#print').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => {
  update();
  for (const input of form.querySelectorAll('input:not([type="checkbox"]), textarea, select')) {
    if (input.nextElementSibling?.classList.contains('print-value')) continue;
    const copy = document.createElement('span');
    copy.className = 'print-value';
    copy.textContent = (input.tagName === 'SELECT' ? input.selectedOptions[0]?.text : input.value) || '—';
    input.after(copy);
  }
});
window.addEventListener('afterprint', () => {
  for (const copy of form.querySelectorAll('.print-value')) copy.remove();
});
addSale(false);

// Only look up a fixed catalog file. Never send the fragment or any form field.
async function useCatalogItem() {
  const id = location.hash.slice(1);
  if (!/^DV-[0-9]{5}$/.test(id)) return;
  const item = document.querySelector('#item');
  const note = document.querySelector('#item-note');
  let changed = false;
  form.addEventListener('input', () => { changed = true; }, {once: true});
  form.addEventListener('reset', () => {
    changed = true;
    note.hidden = true;
    note.textContent = '';
    history.replaceState(null, '', location.pathname);
  }, {once: true});
  try {
    const {items, prompts} = await import('./data/2026.2/worksheet-items.js');
    if (changed || item.value) return;
    if (!items[id]) throw Error('Unknown ID');
    const [name, group] = items[id];
    item.value = name;
    note.textContent = name + ' · ' + prompts[group];
    item.addEventListener('input', () => {
      if (!item.value.trim()) note.hidden = true;
    });
  } catch {
    if (changed) return;
    note.textContent = 'Enter your item below. The catalog entry could not be loaded.';
  }
  note.hidden = false;
}
useCatalogItem();
