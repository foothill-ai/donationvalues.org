// The search box and filters stay local. Only a public catalog ID goes in a link.
const byId = id => document.getElementById(id);
const query = byId('query');
const category = byId('category');
const estimated = byId('estimated');
const results = byId('results');
const panel = byId('detail');
const directory = document.querySelector('.directory');
const narrow = matchMedia('(max-width: 780px)');
const pageSize = 10;
let items = [];
let filtered = [];
let page = 0;

function words(text) {
  return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/\b(?:childrens?|child|kids?)\b/g, 'kids')
    .replace(/\bt shirts?\b/g, 'tshirt');
}

function score(item, term, parts) {
  if (!term) return 0;
  if (item.names.includes(term)) return 1;
  if (item.names.some(n => n + 's' === term || n + 'es' === term)) return 2;
  if (item.names.some(n => n.startsWith(term))) return 2;
  if (item.names.some(n => n.includes(term))) return 3;
  const matches = set => parts.every(p => set.some(w => w.startsWith(p) || w + 's' === p ||
    w + 'es' === p || (w.endsWith('y') && w.slice(0, -1) + 'ies' === p)));
  if (matches(item.direct)) return 4;
  return matches(item.broad) ? 5 : 0;
}

function selectItem(item, opened) {
  panel.hidden = !item;
  directory.classList.toggle('open', Boolean(opened && item));
  if (!item) return;
  const group = item.group;
  byId('selected').textContent = item.name;
  byId('type').textContent = group.category + ' / ' + group.group;
  byId('permalink').href = '#' + item.id;
  byId('permalink').textContent = item.id;
  const estimate = item.estimate;
  byId('missing').hidden = Boolean(estimate);
  byId('reference').hidden = !estimate;
  if (estimate) {
    byId('price').textContent = dollars.format(estimate.estimate_cents / 100);
    byId('unit').textContent = 'for ' + estimate.unit;
    byId('assumption').textContent = estimate.assumption;
    byId('inputs').textContent = estimate.inputs_cents.map(n => dollars.format(n / 100)).join(', ');
    panel.querySelector('details').open = false;
  }
  byId('record').textContent = group.record;
  byId('inspect').textContent = group.inspect;
  const boat = ['DV-00461', 'DV-00462', 'DV-00463', 'DV-00477'].includes(item.id);
  const artOrJewelry = ['DEC', 'ACD'].includes(item.group_id);
  byId('boat-rule').hidden = !boat;
  byId('appraisal-rule').hidden = !artOrJewelry;
  byId('condition-rule').hidden = boat || artOrJewelry ||
    !['AP', 'OW', 'FW', 'AC', 'DE', 'KC', 'DT', 'HA', 'FU', 'TX', 'HS', 'CH', 'EL'].includes(item.group_id.slice(0, 2));
  byId('start').href = 'worksheet.html#' + item.id;
  byId('sold').href = 'https://www.ebay.com/sch/i.html?LH_Sold=1&LH_Complete=1&_nkw=' +
    encodeURIComponent(item.name);
  for (const link of results.querySelectorAll('a')) {
    if (link.hash === '#' + item.id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  if (opened) {
    byId('selected').focus({preventScroll: true});
    if (narrow.matches || panel.getBoundingClientRect().top < 0) panel.scrollIntoView();
  }
}

function render(chosen) {
  const n = filtered.length;
  const start = page * pageSize;
  const visible = filtered.slice(start, start + pageSize);
  byId('count').textContent = n.toLocaleString('en-US') + (n === 1 ? ' item' : ' items');
  byId('empty').hidden = n > 0;
  byId('reset-search').hidden = !category.value && !query.value && !estimated.checked;
  byId('pages').hidden = n <= pageSize;
  byId('prev').disabled = !page;
  byId('next').disabled = start + pageSize >= n;
  byId('page').textContent = 'Page ' + (page + 1) + ' of ' + Math.ceil(n / pageSize);
  results.replaceChildren();
  for (const item of visible) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + item.id;
    link.className = 'entry';
    const label = document.createElement('span');
    const title = document.createElement('strong');
    const description = document.createElement('small');
    title.textContent = item.name;
    description.textContent = item.group.category + ' · ' + item.group.group;
    label.append(title, description);
    link.append(label);
    if (item.estimate) {
      const amount = document.createElement('span');
      amount.className = 'quote';
      amount.textContent = dollars.format(item.estimate.estimate_cents / 100);
      const note = document.createElement('small');
      note.textContent = 'AI · ' + item.estimate.unit;
      amount.append(note);
      link.append(amount);
    }
    li.append(link);
    results.append(li);
  }
  selectItem(chosen || visible[0], Boolean(chosen));
}

function clearLink() {
  if (location.hash) history.replaceState(null, '', location.pathname);
}

function search() {
  clearLink();
  page = 0;
  // Adult apparel has one shared entry across sizes and gender labels.
  const term = words(query.value).replace(/^(?:mens?|womens?|ladies|adult) /, '');
  const parts = term.split(' ');
  filtered = items.filter(item => !category.value || category.value === item.group.category);
  if (estimated.checked) filtered = filtered.filter(item => item.estimate);
  if (term) {
    const matches = filtered.map(item => ({item, rank: score(item, term, parts)}))
      .filter(match => match.rank).sort((a, b) => a.rank - b.rank);
    const useGroups = matches[0]?.rank === 5;
    filtered = matches.filter(match => useGroups || match.rank < 5).map(match => match.item);
  }
  render();
}

function followLink() {
  const id = location.hash.slice(1);
  if (id === 'estimates') {
    category.value = query.value = '';
    estimated.checked = !byId('limit').hidden;
    filtered = estimated.checked ? items.filter(item => item.estimate) : items;
    page = 0;
    render();
    return;
  }
  if (!id || id === 'download' || id === 'main') return;
  const item = items.find(row => row.id === id);
  if (!item) {
    selectItem(null, false);
    byId('count').textContent = 'Unknown item. Try a new search.';
    return;
  }
  if (!filtered.includes(item)) {
    category.value = query.value = '';
    estimated.checked = false;
    filtered = items;
  }
  page = Math.floor(filtered.indexOf(item) / pageSize);
  render(item);
}

function pageBy(amount) {
  clearLink();
  page += amount;
  render();
  byId('count').focus();
  byId('count').scrollIntoView({block: 'start'});
}

function init([data, estimates]) {
  if (data.edition !== '2026.2' || data.items.length !== data.item_count) throw Error('Bad catalog');
  const popular = ['Winter coat', 'Jeans', 'Table lamp', 'Toaster', 'T-shirt', 'Sofa',
    'Dining chair', 'Sneakers', 'Pressure cooker', 'Laptop'];
  items = data.items.map(item => {
    const group = data.groups[item.group_id];
    const names = [item.name, ...item.aliases, item.id].map(words);
    const direct = names.flatMap(name => name.split(' '));
    const broad = direct.concat(words(group.category + ' ' + group.group).split(' '));
    const order = popular.indexOf(item.name);
    return {...item, group, names, direct, broad, order: order < 0 ? popular.length : order};
  }).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'en-US'));

  const catalog = new Map(items.map(item => [item.id, item]));
  if (estimates && [...estimates.values()].every(row => {
    const item = catalog.get(row.id);
    return item && row.name === item.name && row.category === item.group.category;
  })) {
    for (const item of items) item.estimate = estimates.get(item.id);
    byId('coverage').textContent = estimates.size.toLocaleString('en-US');
    byId('limit').hidden = false;
  } else {
    byId('unavailable').hidden = false;
    byId('missing').textContent = 'Guide values are temporarily unavailable.';
  }
  estimated.checked = false;
  estimated.addEventListener('change', search);
  for (const name of [...new Set(items.map(item => item.group.category))].sort()) {
    category.add(new Option(name, name));
  }
  query.disabled = category.disabled = byId('examples').hidden = false;
  query.addEventListener('input', search);
  category.addEventListener('change', search);
  for (const button of [...byId('examples').querySelectorAll('button'), byId('reset-search')]) {
    button.addEventListener('click', () => {
      category.value = '';
      if (button.id) estimated.checked = false;
      query.value = button.id ? '' : button.textContent;
      search();
      query.focus();
    });
  }
  byId('return').addEventListener('click', () => {
    clearLink();
    directory.classList.remove('open');
    results.querySelector('[aria-current]')?.focus();
  });
  byId('prev').addEventListener('click', () => pageBy(-1));
  byId('next').addEventListener('click', () => pageBy(1));
  window.addEventListener('hashchange', () => {
    if (location.hash) followLink();
    else directory.classList.remove('open');
  });
  filtered = items;
  render();
  followLink();
}

const catalogData = fetch('data/2026.2/catalog.json').then(response => {
  if (!response.ok) throw Error('Unavailable');
  return response.json();
});
const referenceData = typeof loadEstimates === 'function' ? loadEstimates().catch(() => null) : null;
Promise.all([catalogData, referenceData]).then(init).catch(() => {
  byId('count').textContent = 'The catalog couldn’t load. Refresh or try the downloads below.';
});
