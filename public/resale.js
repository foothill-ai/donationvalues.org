const byId = id => document.getElementById(id);
const query = byId('query');
const category = byId('category');
const maker = byId('maker');
const giftDate = byId('gift-date');
const timing = byId('timing-note');
const results = byId('results');
const count = byId('count');
const reset = byId('reset-search');
const usd = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
const dates = new Intl.DateTimeFormat('en-US', {dateStyle: 'medium', timeZone: 'UTC'});
const price = cents => usd.format(cents / 100);
const pageSize = 20;
let items = [];
let page = 0;

function words(text) {
  return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\bt shirts?\b/g, 'tshirt');
}

function product(row) {
  const li = byId('product').content.firstElementChild.cloneNode(true);
  const link = li.querySelector('a');
  link.href = '#' + encodeURIComponent(row.item_id);
  link.textContent = row.brand + ' ' + row.item;
  li.querySelector('small').textContent = row.type;
  const windowNote = document.createElement('small');
  windowNote.textContent = 'Sales window starts ' + dates.format(Date.parse(row.date_checked) - 90 * 86400000);
  link.parentElement.append(windowNote);
  const fields = li.querySelectorAll('dd');
  fields[0].textContent = price(row.median_cents);
  fields[1].textContent = price(row.low_cents) + '–' + price(row.high_cents);
  fields[2].textContent = row.sales_count.toLocaleString('en-US');
  fields[3].textContent = dates.format(new Date(row.date_checked));
  return li;
}

function render() {
  const selected = items.find(row => location.hash === '#' + encodeURIComponent(row.item_id));
  const parts = words(query.value).split(' ');
  const candidates = selected ? [selected] : items.filter(row =>
    (!category.value || category.value === row.type) &&
    (!maker.value || maker.value === row.brand) &&
    parts.every(part => row.search.includes(part)));
  const day = giftDate.valueAsNumber;
  const matches = candidates.filter(row => {
    if (Number.isNaN(day)) return true;
    const age = (day - Date.parse(row.date_checked)) / 86400000;
    return age >= 0 && age < 90;
  });
  const excluded = candidates.length - matches.length;
  timing.hidden = !giftDate.value;
  timing.textContent = giftDate.value
    ? 'Gift on ' + dates.format(day) + ' · ' + excluded + ' excluded by date. Checks must fall in the 90 days ending on your gift date. ' +
      'Sales can precede a check by 90 days and your gift by up to 179 days.'
    : '';
  byId('empty').textContent = candidates.length
    ? 'No matching check. This report can only cover gifts from Nov 27, 2026 to Feb 26, 2027. Look for sales closer to your donation.'
    : 'No matches. Try a shorter name or clear the filters.';
  const start = selected ? 0 : page * pageSize;
  const n = matches.length;
  byId('print-one').hidden = n !== 1;
  byId('print-id').textContent = n === 1 ? 'Product ID · ' + matches[0].item_id : '';
  count.textContent = n + (n === 1 ? ' product' : ' products');
  reset.hidden = !selected && !category.value && !maker.value && !query.value && !giftDate.value;
  byId('back-results').hidden = !selected;
  reset.textContent = 'Clear filters';
  byId('empty').hidden = n > 0;
  byId('pages').hidden = n <= pageSize;
  byId('prev').disabled = !start;
  byId('next').disabled = start + pageSize >= n;
  byId('page').textContent = 'Page ' + (page + 1) + ' of ' + Math.ceil(n / pageSize);
  results.replaceChildren(...matches.slice(start, start + pageSize).map(product));
}

function filter() {
  page = 0;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  render();
}

function turnPage(step) {
  page += step;
  render();
  count.focus();
  count.scrollIntoView();
}

async function load() {
  count.textContent = 'Loading products…';
  const response = await fetch('data/resale-2026-11/items.json');
  if (!response.ok) throw Error('Unavailable');
  items = await response.json();
  if (!Array.isArray(items) || items.length !== 286 ||
      new Set(items.map(row => row.item_id)).size !== items.length ||
      items.some(r => r.edition !== 'resale-2026-11' ||
        !['2026-11-27', '2026-11-29'].includes(r.date_checked) ||
        !Number.isSafeInteger(r.sales_count) || r.sales_count < 15 ||
        ![r.low_cents, r.median_cents, r.high_cents].every(v => Number.isSafeInteger(v) && v > 0) ||
        r.low_cents > r.median_cents || r.median_cents > r.high_cents)) {
    throw Error('Invalid release');
  }
  for (const row of items) row.search = words(row.brand + ' ' + row.item);
  items.sort((a, b) => a.search.localeCompare(b.search, 'en-US'));
  for (const [select, key] of [[category, 'type'], [maker, 'brand']]) {
    const values = new Set(items.map(row => row[key]));
    for (const value of [...values].sort((a, b) => a.localeCompare(b, 'en-US'))) {
      select.add(new Option(value, value));
    }
    select.addEventListener('change', filter);
    select.disabled = false;
  }
  byId('print-one').addEventListener('click', () => window.print());
  giftDate.disabled = false;
  giftDate.addEventListener('input', () => {
    page = 0;
    render();
  });
  query.disabled = false;
  query.addEventListener('input', filter);
  byId('back-results').addEventListener('click', () => {
    history.replaceState(null, '', location.pathname + location.search);
    render();
    count.focus();
  });
  reset.addEventListener('click', () => {
    giftDate.value = '';
    query.value = category.value = maker.value = '';
    filter();
    query.focus();
  });
  byId('prev').addEventListener('click', () => turnPage(-1));
  byId('next').addEventListener('click', () => turnPage(1));
  window.addEventListener('hashchange', () => {
    render();
    if (location.hash && items.some(row => location.hash === '#' + encodeURIComponent(row.item_id))) {
      count.focus();
    }
  });
  render();
}

load().catch(() => {
  count.textContent = 'Couldn’t load products. Reload this page or try the downloads below.';
});
