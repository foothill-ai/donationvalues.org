'use strict';
const $ = (id) => document.getElementById(id),
  [baseItems, baseGroups, brands, hints] = guideData;
const items = [...baseItems, ...browseData.extraItems],
  groups = { ...baseGroups, ...browseData.extraGroups };
const sectionFor = (x) => browseData.exceptions[x.id] || browseData.groupSections[x.group_id || x.group];
let section = '';
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  );
const norm = (s) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[’'\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\bt shirts?\b/g, 'tshirt');
const byId = new Map(),
  standalone = [],
  fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }),
  usd = (c) => fmt.format(c / 100);
const cents = (s) =>
  /^(?:\d{1,6}(?:\.\d{1,2})?|\.\d{1,2})$/.test(s.trim()) ? Math.round(Number(s) * 100) : null;
const day = (d) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
const cleanLabel = (b) =>
  b.brand.toLowerCase().endsWith(' ' + b.item.toLowerCase())
    ? b.brand
    : b.brand + (b.type.startsWith('Kids') && !/kids/i.test(b.item) ? ' kids’ ' : ' ') + b.item;
const extras = {
  'DV-01796': 'winter gloves mittens',
  'DV-00901': 'two slice toaster',
  'DV-00910': 'kitchenaid mixer',
  'DV-00921': 'instant pot duo',
  'DV-01421': 'denim pants',
};
for (const i of items) {
  const words = norm(
    [
      i.name,
      ...i.aliases,
      extras[i.id] || '',
      ...hints.filter((x) => x.item_id === i.id).map((x) => x.description),
    ].join(' '),
  );
  byId.set(i.id, {
    id: i.id,
    name: i.name,
    group: groups[i.group_id],
    section: sectionFor(i),
    words,
    brands: [],
  });
}
for (const b of brands) {
  b.name = cleanLabel(b);
  const i = {
    id: b.item_id,
    name: b.name,
    words: norm(b.name),
    group: groups[b.group],
    section: sectionFor(b),
    b,
    brands: [],
  };
  byId.set(i.id, i);
  if (b.related) byId.get(b.related).brands.push(b);
  else standalone.push(i);
}
const featured = [
  'levis-jeans',
  'columbia-jacket',
  'herschel-backpack',
  'adidas-samba',
  'j-crew-sweater',
  'lee-jeans',
  'wrangler-jeans',
  'patagonia-fleece',
  'nike-air-force-1',
  'coach-bag',
  'll-bean-sweater',
];
const tags = {
  Jeans: ['Jeans', 'denim trousers pants'],
  Activewear: ['Activewear', 'sportswear workout gym wear'],
  'Tops, shirts and hoodies': ['Tops', 'tops'],
  'Boots and sandals': ['Boots & sandals', 'shoes footwear'],
  'Bags and backpacks': ['Bags', 'bags'],
  'Coats, jackets and fleece': ['Outerwear', 'outerwear'],
  Sweaters: ['Sweaters', 'sweater knitwear'],
  Dresses: ['Dresses', 'dress'],
  'Pants, shorts and skirts': ['Pants & skirts', 'bottoms'],
  "Kids' clothes and shoes": ['Kids', 'kids child children baby'],
  Sneakers: ['Sneakers', 'trainers shoes sneakers footwear'],
};
const sorted = [...brands].sort(
  (a, b) =>
    (featured.includes(a.item_id) ? featured.indexOf(a.item_id) : 100) -
      (featured.includes(b.item_id) ? featured.indexOf(b.item_id) : 100) || a.name.localeCompare(b.name),
);
const drafts = new Map(),
  booked = new Set(),
  perPage = 12;
let filter = '',
  priceLimit = perPage,
  noteLimit = 5,
  shown = null,
  lastScroll = 0,
  backFocus = null;
const categories = Object.keys(tags);
for (const k of categories) $('category').append(new Option(tags[k][0], k));
const bookmark =
  '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z"/></svg>';
const priceRange = (b) => short(b.low_cents) + '–' + short(b.high_cents);
function matchScore(text, q) {
  if (!q) return 0;
  const a = norm(text),
    flat = a.replaceAll(' ', ''),
    target = q.replaceAll(' ', '');
  if (flat === target) return 0;
  if (flat.startsWith(target)) return 1;
  if ((' ' + a).includes(' ' + q)) return 2;
  const words = a.split(' ');
  return q
    .split(' ')
    .every((t) =>
      words.some((w) => w.startsWith(t) || w + 's' === t || w + 'es' === t || w.replace(/y$/, 'ies') === t),
    )
    ? 3
    : 99;
}
function icon(i) {
  const b = i.b,
    cat = b?.type || '',
    term = b?.item || i.name;
  let key =
    cat === 'Jeans'
      ? 'denim'
      : cat === 'Sneakers'
        ? 'shoe'
        : cat === 'Sweaters'
          ? 'knit'
          : cat === 'Dresses'
            ? 'dress'
            : cat.includes('Bags')
              ? 'bag'
              : cat.includes('Boots')
                ? 'boot'
                : cat.includes('Coats')
                  ? 'coat'
                  : cat.includes('Pants')
                    ? 'pants'
                    : cat.includes('Kids')
                      ? 'kids'
                      : cat === 'Activewear'
                        ? 'active'
                        : 'shirt';
  if (!b) key = 'tag';
  else if (cat.includes('Bags') && !/backpack|Kanken/.test(term)) key = 'tote';
  return (
    '<span class="icon ' +
    (key === 'bag' ? 'pack' : key) +
    '"><svg aria-hidden="true" viewBox="0 0 56 56"><use href="#art-' +
    key +
    '"/></svg></span>'
  );
}
function card(i) {
  const b = i.b;
  const store = !b && storesById.has(i.id);
  return (
    '<div class="product"><button class="openItem" data-open="' +
    esc(i.id) +
    '">' +
    icon(i) +
    '<span class="prodName">' +
    esc(i.name) +
    '<small>' +
    (b ? b.sales_count + ' eBay sales' : esc(i.group.group || i.group.category || 'Your description')) +
    '</small></span><span class="priceText">' +
    (b ? priceRange(b) : store ? 'Price list ↗' : 'View →') +
    '</span></button><button class="mark" data-mark="' +
    esc(i.id) +
    '" aria-pressed="' +
    booked.has(i.id) +
    '" aria-label="Bookmark ' +
    esc(i.name) +
    '">' +
    bookmark +
    '</button></div>'
  );
}
for (const [key, label] of Object.entries(browseData.sections)) {
  const button = document.createElement('button');
  button.dataset.section = key;
  button.innerHTML = esc(label) + '<span>' + browseData.counts[key] + '</span>';
  button.onclick = () => {
    section = key;
    filter = '';
    $('q').value = '';
    $('browse').open = false;
    search();
    $('resultTitle').focus({ preventScroll: true });
    $('browse').scrollIntoView();
  };
  $('departments').append(button);
}
$('allPrices').onclick = () => selectCategory('');
function render() {
  $('selection').hidden = !section;
  $('priceFilters').hidden = !!section;
  $('browse').querySelector('summary').textContent = section ? 'Change category' : 'Browse 22 categories';

  const q = norm($('q').value),
    buttons = [...document.querySelectorAll('[data-filter]')];
  $('clearQuery').hidden = !$('q').value;
  for (const opt of buttons) opt.setAttribute('aria-pressed', String(opt.dataset.filter === filter));
  const picked = buttons.some((b) => b.dataset.filter === filter && b.offsetWidth);
  $('category').value = picked ? '' : filter;
  $('category').classList.toggle('selected', !picked);
  const scores = sorted
    .filter((b) => (!section || sectionFor(b) === section) && (!filter || b.type === filter))
    .map((b) => {
      const exact = matchScore(b.name, q);
      const general = matchScore(
        b.name +
          (b.item_id === 'levis-jeans' ? ' 505 regular 34 29 mens' : '') +
          ' ' +
          b.item_id +
          ' ' +
          tags[b.type][1],
        q,
      );
      return [b, exact < 99 ? exact : general < 99 ? 4 : 99];
    })
    .filter((pair) => pair[1] < 99)
    .sort((a, b) => a[1] - b[1]);
  const prices = scores.map(([b]) => byId.get(b.item_id));
  const notes =
    (q || section) && !filter
      ? items
          .filter((x) => !section || sectionFor(x) === section)
          .map((x) => byId.get(x.id))
          .map((x) => [x, matchScore(x.name, q), matchScore(x.words, q)])
          .filter((x) => x[1] < 99 || x[2] < 99)
          .sort(
            (a, b) =>
              a[1] - b[1] ||
              a[2] - b[2] ||
              (section && Number(storesById.has(b[0].id)) - Number(storesById.has(a[0].id))) ||
              (section ? a[0].name.localeCompare(b[0].name) : a[0].name.length - b[0].name.length),
          )
          .map((x) => x[0])
      : [];
  const n = prices.length;
  $('resultTitle').textContent = section
    ? browseData.sections[section]
    : n
      ? filter
        ? tags[filter][0]
        : 'Used eBay prices'
      : notes.length
        ? 'Item guide'
        : filter
          ? 'No matches here'
          : 'No resale prices found';
  $('resultCount').textContent = section
    ? notes.length + ' item types' + (n ? ' · ' + n + ' eBay comparisons' : '')
    : n
      ? n + ' ' + (n === 1 ? 'item' : 'items')
      : '';
  $('introNote').hidden = !n;
  $('results').innerHTML = prices.slice(0, priceLimit).map(card).join('');
  $('load').hidden = n <= priceLimit;
  $('load').textContent = 'Show ' + Math.min(perPage, n - priceLimit) + ' more';
  $('resetBrowse').hidden = !filter && !q && !section;
  $('topLink').hidden = n < 10 && notes.length < 9;
  $('notes').innerHTML =
    filter && !n
      ? '<p>Try searching across all categories.</p>'
      : notes.length
        ? (n ? '<h3>Item guide</h3>' : '') +
          '<p class="context">Choose an item for tips and sold listings. We don’t have verified sale prices for these items.</p>' +
          '<div class="unpriced">' +
          notes.slice(0, noteLimit).map(card).join('') +
          '</div>' +
          (notes.length > noteLimit ? '<button class="back" id="moreNotes">Show more items</button>' : '')
        : !n
          ? '<p>Try a shorter name or another spelling. Try the everyday name, like jeans or a toaster.</p>'
          : '';
  if ($('moreNotes'))
    $('moreNotes').onclick = () => {
      const prev = noteLimit;
      noteLimit += 15;
      render();
      $('notes').querySelectorAll('.openItem')[prev]?.focus();
    };
}
function search() {
  priceLimit = perPage;
  noteLimit = section ? 18 : 5;
  render();
}
function selectCategory(key) {
  section = '';
  $('browse').open = false;
  filter = key;
  $('q').value = '';
  search();
}
document
  .querySelectorAll('[data-filter]')
  .forEach((btn) => (btn.onclick = () => selectCategory(btn.dataset.filter)));
$('category').onchange = (e) => selectCategory(e.target.value);
$('q').oninput = () => {
  section = '';
  $('browse').open = false;
  filter = '';
  search();
};
$('q').onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === 'ArrowDown') {
    e.preventDefault();
    [...$('start').querySelectorAll('.openItem')].find((el) => el.offsetWidth)?.focus();
  }
  if (e.key === 'Escape') {
    selectCategory('');
  }
};
$('clearQuery').onclick = () => {
  selectCategory('');
  $('q').focus();
};
$('load').onclick = () => {
  const first = priceLimit;
  priceLimit += perPage;
  render();
  $('results').querySelectorAll('.openItem')[first]?.focus({ preventScroll: true });
};
$('resetBrowse').onclick = () => {
  selectCategory('');
  $('q').focus();
};
$('topLink').onclick = () => $('q').focus();
function refreshMarks() {
  for (const el of document.querySelectorAll('[data-mark]'))
    el.setAttribute('aria-pressed', String(booked.has(el.dataset.mark)));
  $('count').textContent = entries.reduce((v, x) => v + x.qty, 0) + booked.size;
}
function toggle(id) {
  if (booked.has(id)) {
    if (drafts.has(id) && !confirm('Remove this bookmark and its saved notes?')) return;
    drafts.delete(id);
    booked.delete(id);
  } else booked.add(id);
  refreshMarks();
  if (!$('record').hidden) list();
}
function tip(i) {
  const id = i.b?.related || i.id;
  return (
    {
      'DV-00901':
        'For a working two-slice toaster, check the model number underneath. Look for that model in sold listings. Leave out broken units and four-slice models.',
      'DV-01421':
        'Match the cut, size and wear at the knees and hems. Set vintage pairs aside if yours were everyday jeans.',
      'DV-01796': 'Match the lining and material. Look at local demand for the same season.',
    }[id] || i.group.record + ' ' + i.group.inspect
  );
}
// Public links only. These regional schedules contain asking prices and may change.
const priceLists = [
  [
    'St. Augustine’s, Hawaiʻi',
    'https://www.staugustineskohala.com/household-items.html',
    [
      701, 706, 707, 752, 801, 802, 806, 821, 822, 823, 825, 841, 848, 849, 850, 857, 859, 860, 901, 902, 903,
      906, 907, 913, 914, 915, 916, 926, 929, 933, 956, 1161, 1201, 1202, 1203, 1212, 1221, 1222, 1223, 1225,
      1261, 2005,
    ],
  ],
  [
    'Goodwill, Eastern North Carolina',
    'https://www.gienc.org/price-list',
    [
      'DVX-00286',
      'DVX-00287',
      101,
      102,
      103,
      104,
      105,
      106,
      107,
      108,
      109,
      110,
      111,
      112,
      113,
      114,
      164,
      165,
      181,
      188,
      1201,
      1202,
      1203,
      1405,
      1421,
      1441,
      1442,
      1443,
      1444,
      1445,
      1446,
      1447,
      1448,
      1449,
      1450,
      1481,
      1482,
      1483,
      1484,
      1485,
      1486,
    ],
  ],
  [
    'Goodwill, Southern Piedmont',
    'https://goodwillsp.org/shop/price-list/',
    [
      1401, 1402, 1405, 1409, 1421, 1441, 1442, 1443, 1444, 1445, 1446, 1447, 1448, 1449, 1450, 1481, 1482,
      1483, 1484, 1485, 1486, 1490, 1491, 1492,
    ],
  ],
];
const storesById = new Map();
for (const [name, url, ids] of priceLists) {
  for (const key of ids) {
    const id = typeof key === 'number' ? 'DV-' + String(key).padStart(5, '0') : key;
    if (!storesById.has(id)) storesById.set(id, []);
    storesById.get(id).push({ name, url });
  }
}
function storeLinks(i) {
  const links = (storesById.get(i.id) || []).map(
    ({ name, url }) => '<a href="' + url + '" target="_blank" rel="noreferrer">' + name + ' ↗</a>',
  );
  if (!links.length) return '';
  return (
    '<div class="storeLinks"><strong>Thrift store price ' +
    (links.length === 1 ? 'list' : 'lists') +
    '</strong><br>' +
    links.join('<br>') +
    '<p>Look for the same type and size. These are regional asking prices. Actual sales may differ.</p></div>'
  );
}
function openDetail(i) {
  shown = i;
  const b = i.b;
  $('kind').textContent = b ? tags[b.type][0] + ' · Used' : 'Item guide';
  const pair = b?.type === 'Jeans' || i.id === 'DV-01421';
  $('keep').textContent = booked.has(i.id) ? 'Remove bookmark' : 'Save for later';
  $('estimate').textContent = drafts.has(i.id) ? 'Continue estimate →' : 'Set my estimate →';
  const stores = storeLinks(i);
  $('detailContent').innerHTML = `
    <div class="detailTitle">${icon(i)}<h2 id="detailName">${esc(i.name)}</h2></div>
    ${
      b
        ? `<div class="priceBand"><div><small>Middle half of sales</small><b>${priceRange(b)}</b></div><div><small>eBay median</small><b>${short(b.median_cents)}</b></div></div>
    <p class="caption">${b.sales_count} reported eBay sales · 90 days before ${day(b.date_checked)} · <a href="https://getmustgo.com/data" target="_blank" rel="noreferrer">Mustgo ↗</a></p>`
        : stores
          ? ''
          : '<p class="note">No resale prices here yet. You can save this item and come back to it.</p>'
    }
    ${stores}
    <p><a href="${soldSearch(i)}" rel="noopener noreferrer" target="_blank">Check sold listings for ${esc(i.name)} ↗</a></p>
    <h3>How to value ${pair ? 'your pair' : 'yours'}</h3>
    <p>${esc(tip(i))}</p>
    <p>Favor the closest match sold near your donation date. ${b ? 'These online prices give context. Your item may be worth more or less.' : 'A price tag shows what a store asked. A sale tells you what someone paid.'}</p>
    ${b ? `<details><summary>Can I use the eBay median?</summary><p>Use it as a cross-check. It doesn’t tell you what your item was worth. We don’t know the condition, shipping or location of each sale. A closer match carries more weight, even outside this range.</p></details>` : ''}
    <details><summary>What if I have no other prices?</summary><p>Think of what similar items usually cost secondhand near you. What about yours would make a buyer pay more or less? Note what you remember and keep a photo. If you’re unsure, save the item now. One useful check later is a sold listing for the same model and wear near your donation date.</p></details>
    <details><summary>How do I choose between prices?</summary><p>One close sale can be a starting point. With several equally good matches, start in the middle. Favor a closer match whether it’s higher or lower.</p><p><b>Fictional example</b> · ${pair ? 'A pair like yours sold for $14. A more worn pair has a $9 shop tag. We’d start at $14 because the wear matches and a buyer paid that price.' : 'A buyer paid $8 for a toaster matching the donated one. A newer toaster has a $12 tag. We’d start at $8 because the model and wear match and someone paid that price.'}</p></details>`;
  $('detail').showModal();
  $('detail').scrollTop = 0;
}
// Only a public catalog label goes in the link, never donor input.
function soldSearch(item) {
  const link = new URL('https://www.ebay.com/sch/i.html');
  link.searchParams.set('_nkw', item.name);
  for (const flag of ['LH_Sold', 'LH_Complete']) link.searchParams.set(flag, '1');
  link.searchParams.set('LH_ItemCondition', '3000');
  return esc(link.href);
}
$('dismiss').onclick = () => $('detail').close();
$('keep').onclick = () => {
  toggle(shown.id);
  $('detail').close();
};
$('estimate').onclick = () => {
  $('detail').close();
  start(shown);
};
for (const container of ['start', 'saved'])
  $(container).addEventListener('click', (e) => {
    const mark = e.target.closest('[data-mark]'),
      op = e.target.closest('[data-open]');
    if (mark) toggle(mark.dataset.mark);
    if (op) {
      backFocus = op;
      openDetail(byId.get(op.dataset.open));
    }
  });
let current = null,
  demo = false,
  edit = -1,
  entries = [],
  dirty = false,
  unsaved = false,
  brand = null;
const sources = ['I bought it used', 'Similar item sold', 'Shop price tag', 'Online asking price'];
function show(id) {
  for (const k of ['start', 'item', 'record']) $(k).hidden = k !== id;
  window.scrollTo(0, 0);
}
function reset() {
  if (dirty && !demo && !confirm('Discard this unfinished item? Your list will stay here.')) return false;
  dirty = false;
  current = null;
  demo = false;
  edit = -1;
  $('form').reset();
  $('day').value = '';
  $('why').value = '';
  $('optional').open = false;
  $('pins').replaceChildren();
  $('delta').replaceChildren();
  $('visual').hidden = true;
  scaleKey = '';
  $('slider').value = '0';
  $('sum').textContent = '—';
  $('examples').replaceChildren();
  $('title').textContent = '';
  $('saved').replaceChildren();
  $('summary').replaceChildren();
  $('rows').replaceChildren();
  $('paper').replaceChildren();
  return true;
}
function home() {
  if (!reset()) return;
  show('start');
  selectCategory('');
  backFocus = null;
  lastScroll = 0;
}
function browseBack() {
  if (!reset()) return;
  show('start');
  window.scrollTo(0, lastScroll);
  backFocus?.focus({ preventScroll: true });
}
$('home').onclick = home;
$('new').onclick = browseBack;
for (const k of ['cancel', 'back']) $(k).onclick = browseBack;
$('how').onclick = $('about').onclick = () => {
  for (const d of $('info').querySelectorAll('details')) d.open = false;
  $('info').showModal();
  $('info').scrollTop = 0;
};
$('close').onclick = () => $('info').close();
$('sample').onclick = () => {
  $('info').close();
  start(byId.get('DV-00901'), true);
};
function start(item, practice = false, idx = -1) {
  if (!$('start').hidden) lastScroll = scrollY;
  if (!reset()) return;
  const old = idx >= 0 ? entries[idx] : practice ? null : drafts.get(item.id);
  current = item;
  demo = practice;
  edit = idx;
  $('editGrade').hidden = demo;
  if (!demo) $('condition').value = old?.grade || 'Medium';
  $('item').classList.toggle('practice', demo);
  $('toast').style.display = item.id === 'DV-00901' ? 'block' : 'none';
  $('optional').hidden = demo;
  $('extras').hidden = $('unit').hidden = $('duty').hidden = demo;
  $('again').hidden = !demo;

  $('cancel').hidden = demo;
  brand = old?.brand || item.b || null;
  $('title').textContent = item.name;
  $('demoLabel').hidden = !demo;
  $('back').textContent = '← Back to prices';

  $('day').value = old?.date || '';
  if (!demo) (old?.examples || []).forEach(addExample);
  $('optional').open = !!(old && (old.date || old.why || old.examples.length));
  $('amount').value = demo ? '8' : old?.amount || '';
  $('qty').value = old?.qty || 1;
  $('why').value = old?.why || '';
  $('amount').setCustomValidity('');
  $('why').setCustomValidity('');
  $('save').textContent = demo ? 'Try my own item →' : idx >= 0 ? 'Update my list →' : 'Add to my list →';

  show('item');
  $('title').focus({ preventScroll: true });
  scaleKey = '';
  update();
  dirty = false;
}
$('form').addEventListener(
  'invalid',
  (e) => {
    if ($('optional').contains(e.target)) $('optional').open = true;
  },
  true,
);
function addExample(v = {}) {
  const box = document.createElement('div');
  box.className = 'entry';
  box.innerHTML =
    '<label>Price<div class="cash"><input class="price" inputmode="decimal" maxlength="10" placeholder="Price" required></div></label><label>Source<select class="kind" required><option value="">Choose</option>' +
    sources.map((s, k) => '<option value="' + k + '">' + s + '</option>').join('') +
    '</select></label><label class="date">Price date<input type="date" class="when" required></label><label class="ref">Where and what matched<input class="reftext" maxlength="250" placeholder="Shop or receipt, condition" required></label><button type="button" class="back remove">Remove example</button>';
  for (const [cl, key] of [
    ['price', 'price'],
    ['kind', 'source'],
    ['when', 'date'],
    ['reftext', 'note'],
  ])
    box.querySelector('.' + cl).value = v[key] ?? '';
  box.querySelector('.remove').onclick = () => {
    box.remove();
    dirty = true;
    update();
    $('more').focus();
  };
  $('examples').append(box);
  update();
  return box;
}
$('more').onclick = () => {
  if ($('examples').children.length < 3) addExample().querySelector('.price').focus();
};
function data() {
  return [...document.querySelectorAll('.entry')].map((row) => {
    const val = (c) => row.querySelector('.' + c).value.trim();
    return { price: val('price'), source: val('kind'), date: val('when'), note: val('reftext') };
  });
}
const short = (c) => (c % 100 === 0 ? '$' + (c / 100).toLocaleString('en-US') : usd(c));
const field = (c) => (c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2));
const references = [
  { c: 800, label: 'Sold', detail: 'Same model & wear', type: 1 },
  { c: 1200, label: 'Shop tag', detail: 'Newer, less worn', type: 2 },
];
let scaleKey = '',
  lo = 0,
  hi = 0,
  dragging = false;
function choose(c) {
  if (!Number.isFinite(c) || c <= 0 || c > 99999999) return;
  $('amount').value = field(Math.round(c));
  $('amount').setCustomValidity('');
  dirty = true;
  update();
}
$('again').onclick = () => {
  scaleKey = '';
  choose(800);
};
function limits(prices, val) {
  const low = Math.min(...prices),
    high = Math.max(...prices);
  const pad = demo ? 100 : Math.max(100, Math.round(((high - low || high) * 0.6) / 100) * 100);
  lo = Math.max(0, low - pad);
  hi = Math.min(99999999, high + pad);
  if (val > hi) hi = Math.min(99999999, val + pad);
  if (val && val < lo) lo = Math.max(0, val - pad);
}
function pct(c) {
  return (100 * (c - lo)) / (hi - lo);
}
function pins(refs) {
  const scale = $('visual'),
    area = $('pins');
  area.replaceChildren();
  const taken = [[], []];
  const width = Math.max(154, area.clientWidth);
  let rows = [0, 0];
  for (const [index, r] of refs.entries()) {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'pin' + (r.type >= 2 ? ' tag' : ' sale');
    pin.innerHTML =
      '<span class="pintext"><span class="pinMain"><strong>' +
      short(r.c) +
      '</strong> ' +
      esc(r.label) +
      '</span>' +
      (r.detail ? '<small>' + esc(r.detail) + '</small>' : '') +
      '</span>';
    pin.setAttribute(
      'aria-label',
      'Choose ' + short(r.c) + ' · ' + r.label + (r.detail ? ', ' + r.detail : ''),
    );
    pin.onclick = () => choose(r.c);
    area.append(pin);
    const x = (pct(r.c) * width) / 100,
      half = pin.offsetWidth / 2;
    const center = Math.max(half, Math.min(width - half, x));
    const side = r.type >= 2 ? 1 : 0;
    const intersects = (s, n) =>
      taken[s].some((t) => t.n === n && Math.abs(t.x - center) < half + t.half + 6);
    let lane = 0,
      slot = side;
    if (intersects(side, 0) && !intersects(1 - side, 0)) slot = 1 - side;
    while (intersects(slot, lane)) lane++;
    taken[slot].push({ n: lane, x: center, half });
    rows[slot] = Math.max(rows[slot], lane + 1);
    pin.classList.add(slot ? 'under' : 'over');
    pin.style.setProperty('--x', pct(r.c) + '%');
    pin.style.setProperty('--offset', center - x + 'px');
    pin.style.setProperty('--lane', lane);
  }
  scale.style.setProperty('--top', rows[0]);
  scale.style.setProperty('--bottom', rows[1]);
}
function compare(refs, val) {
  const visual = $('visual'),
    range = $('slider'),
    delta = $('delta');
  visual.hidden = !refs.length;
  $('plus').hidden = $('minus').hidden = !val;
  $('plus').disabled = val >= 99999900;
  $('minus').disabled = val <= 100;
  $('measure').textContent = $('amount').value || '0000';
  $('again').disabled = val === 800;
  $('save').disabled = !demo && !val;
  $('amount').parentElement.parentElement.classList.toggle('long', $('amount').value.length >= 5);

  if (!refs.length) {
    $('pins').replaceChildren();
    range.hidden = true;
    delta.textContent = val ? '' : 'Enter your best estimate.';
    scaleKey = '';
    return;
  }
  const key = JSON.stringify(refs);
  if (key !== scaleKey || (!dragging && val && (val < lo || val > hi))) {
    limits(
      refs.map((r) => r.c),
      val,
    );
    range.min = lo / 100;
    range.max = hi / 100;
    scaleKey = key;
    pins(refs);
  }
  visual.classList.toggle('empty', !val);
  range.hidden = !val;
  if (val) {
    range.value = val / 100;
    range.setAttribute('aria-valuetext', usd(val));
    $('scale').style.setProperty('--chosen', pct(val) + '%');
  }
  const buttons = $('pins').querySelectorAll('.pin');
  buttons.forEach((p, i) => p.setAttribute('aria-pressed', String(refs[i].c === val)));
  if (!val) {
    delta.textContent = 'Tap a price or type your value.';
    return;
  }
  const exact = refs.filter((r) => r.c === val);
  if (exact.length) {
    delta.textContent = demo
      ? val === 800
        ? 'Matches the sale'
        : 'Matches the asking price'
      : exact.length > 1
        ? 'Matches ' + exact.length + ' examples'
        : 'Matches your ' + exact[0].label.toLowerCase();
    return;
  }
  const diff = (r, name) => short(Math.abs(val - r.c)) + (val > r.c ? ' above ' : ' below ') + name;
  if (demo) {
    delta.textContent = diff(refs[0], 'sale') + ' · ' + diff(refs[1], 'tag');
    return;
  }
  const low = Math.min(...refs.map((r) => r.c)),
    high = Math.max(...refs.map((r) => r.c));

  delta.textContent =
    val < low
      ? short(low - val) + ' below ' + short(low)
      : val > high
        ? short(val - high) + ' above ' + short(high)
        : 'Between ' + short(low) + ' and ' + short(high);
}
function update() {
  const d = $('day').value;
  const age = brand && d ? (Date.parse(d) - Date.parse(brand.date_checked)) / 86400000 : 0;
  $('inspect').textContent = demo
    ? 'Two slices · Works well · Light wear'
    : !brand
      ? 'No price on file. Enter your own estimate or save a draft.'
      : age < 0 || age >= 90 || !Number.isFinite(age)
        ? 'No resale comparison for this donation date.'
        : 'eBay · ' +
          priceRange(brand) +
          ' · median ' +
          short(brand.median_cents) +
          ' · Middle half of sales reported ' +
          day(brand.date_checked) +
          '. Use this as background only.';
  const all = data();
  $('draft').hidden = demo || edit >= 0 || !!$('amount').value.trim();
  $('cancel').hidden = demo || !$('draft').hidden;
  const paid = all.filter(
    (v) => v.source === '1' && cents(v.price) && v.date && v.date <= (d || '2026-12-31') && v.note,
  );
  const bought = all.some(
    (v) => v.source === '0' && cents(v.price) && v.date && v.date <= (d || '2026-12-31') && v.note,
  );
  const ask = all.some((v) => ['2', '3'].includes(v.source) && cents(v.price));
  $('guidance').hidden = demo || !(paid.length || bought || ask);
  $('guidance').textContent = bought
    ? 'Your own used purchase can be a strong comparison if it was recent, at market price and the item hasn’t changed.'
    : paid.length === 1
      ? 'If timing, item, wear and market match, start with the ' +
        short(cents(paid[0].price)) +
        ' sale. ' +
        (ask ? 'Keep asking prices separate.' : 'Note any differences in condition or timing.')
      : paid.length
        ? 'Favor the closest sale, whether higher or lower. If they match equally well, start in the middle. Check for duplicate sales first.'
        : 'A tag or listing shows an asking price. Keep a photo and note how closely the item matched.';
  $('more').hidden = all.length >= 3;
  for (const row of $('examples').children) {
    row.querySelector('.remove').hidden = false;
    row.querySelector('.when').max = $('day').value || '2026-12-31';
  }
  const val = cents($('amount').value),
    qty = Number($('qty').value);
  const refs = demo
    ? references
    : all
        .filter(
          (v) => cents(v.price) && v.source !== '' && (!v.date || v.date <= ($('day').value || '2026-12-31')),
        )
        .map((v) => ({
          c: cents(v.price),
          type: Number(v.source),
          label: ['Purchase', 'Sale', 'Shop tag', 'Listing'][v.source],
        }));
  compare(refs, val);
  $('sum').textContent = val && qty > 0 && qty < 1000 && Number.isInteger(qty) ? usd(val * qty) : '—';
}
$('form').oninput = (e) => {
  if (e.target === $('slider')) return;
  e.target.setCustomValidity('');
  dirty = true;
  update();
};
$('amount').onfocus = (e) => e.target.select();
$('slider').onpointerdown = () => {
  dragging = true;
};
for (const k of ['pointerup', 'pointercancel'])
  window.addEventListener(k, () => {
    dragging = false;
  });
$('slider').oninput = (e) => {
  const raw = e.target.valueAsNumber * 100;
  const gap = hi - lo,
    step = gap < 500 ? 25 : 100;
  let c = Math.max(lo || Math.min(100, step), Math.min(hi, Math.round(raw / step) * step));
  for (const pin of $('pins').children) {
    const candidate = lo + (parseFloat(pin.style.getPropertyValue('--x')) * (hi - lo)) / 100;
    if (Math.abs(raw - candidate) <= Math.min(gap * 0.022, step * 0.45)) c = Math.round(candidate);
  }
  choose(c);
};
$('slider').onkeydown = (e) => {
  const val = cents($('amount').value),
    d = {
      ArrowUp: 100,
      ArrowRight: 100,
      ArrowDown: -100,
      ArrowLeft: -100,
      PageUp: 500,
      PageDown: -500,
      Home: (lo || 1) - val,
      End: hi - val,
    }[e.key];
  if (d === undefined) return;
  e.preventDefault();
  choose(Math.max(1, Math.min(99999999, val + d)));
};
for (const [id, step] of [
  ['minus', -100],
  ['plus', 100],
])
  $(id).onclick = () => choose(cents($('amount').value) + step);
let lastWidth = innerWidth;
window.addEventListener('resize', () => {
  if (innerWidth === lastWidth) return;
  lastWidth = innerWidth;
  if (current && !$('item').hidden) {
    scaleKey = '';
    update();
  }
});
$('amount').addEventListener('invalid', () => {
  if (!$('amount').value) $('amount').setCustomValidity('Tap a comparison or enter your own estimate.');
});
$('amount').addEventListener('blur', () => {
  const val = cents($('amount').value);
  if (val) $('amount').value = field(val);
  update();
});
function fail(input, msg) {
  input.setCustomValidity(msg);
  input.reportValidity();
}
$('draft').onclick = () => {
  if (!current || demo || edit >= 0 || $('amount').value.trim()) return;
  if (!$('qty').reportValidity()) return;
  drafts.set(current.id, {
    grade: $('condition').value,
    date: $('day').value,
    qty: $('qty').value,
    why: $('why').value.trim(),
    examples: data(),
  });
  booked.add(current.id);
  dirty = false;
  reset();
  list();
};
$('form').onsubmit = (e) => {
  e.preventDefault();
  if (!current) return;
  if (demo) {
    dirty = false;
    home();
    return;
  }
  for (const row of $('examples').children) {
    const p = row.querySelector('.price'),
      ref = row.querySelector('.reftext');
    if (!cents(p.value)) return fail(p, 'Enter a positive price with at most two decimals.');
    if (!ref.value.trim()) return fail(ref, 'Add a brief source note.');
  }
  if (!cents($('amount').value))
    return fail($('amount'), 'Choose a positive amount with up to two decimals.');
  const x = {
    grade: $('condition').value,
    item: current,
    brand,
    date: $('day').value,
    examples: data(),
    amount: $('amount').value,
    qty: Number($('qty').value),
    why: $('why').value.trim(),
  };
  if (edit < 0 && !demo) {
    drafts.delete(x.item.id);
    booked.delete(x.item.id);
  }
  refreshMarks();
  if (edit < 0) entries.push(x);
  else entries[edit] = x;
  dirty = false;
  unsaved = true;
  reset();
  list();
};
const total = (x) => cents(x.amount) * x.qty;
function renderRow(x, i, print = false) {
  const name = x.brand?.name || x.item.name;
  return (
    '<section class="card"><div class="row"><h3>' +
    esc(name) +
    '</h3><strong>' +
    usd(total(x)) +
    '</strong></div><p>' +
    (x.date ? day(x.date) + ' · ' : '') +
    x.qty +
    ' × ' +
    usd(cents(x.amount)) +
    '</p>' +
    '<p class="hint">Condition · ' +
    esc(x.grade) +
    '</p>' +
    (x.why ? '<p>' + esc(x.why) + '</p>' : '') +
    (x.why || x.examples.length
      ? ''
      : '<p class="hint">Keep a separate note of what you based this on.</p>') +
    (x.examples.length
      ? '<div class="hint">' +
        x.examples.length +
        ' comparison' +
        (x.examples.length === 1 ? '' : 's') +
        '</div>'
      : '') +
    x.examples
      .map(
        (v) =>
          '<p><b>' +
          usd(cents(v.price)) +
          '</b> · ' +
          sources[v.source] +
          ' · ' +
          day(v.date) +
          '<br>' +
          esc(v.note) +
          '</p>',
      )
      .join('') +
    (print
      ? ''
      : '<div class="row"><button class="outline edit" data-i="' +
        i +
        '">Edit</button><button class="back delete" data-i="' +
        i +
        '">Remove</button></div>') +
    '</section>'
  );
}
function list() {
  if (!$('start').hidden) lastScroll = scrollY;
  refreshMarks();
  $('summary').textContent = entries.length
    ? 'My estimates · ' + usd(entries.reduce((s, x) => s + total(x), 0))
    : booked.size
      ? 'Saved for later'
      : 'Your list is empty.';
  $('new').textContent = '← Browse prices';
  $('print').hidden = !entries.length;
  $('forget').textContent = entries.length
    ? 'The PDF includes finished estimates only. Drafts and bookmarks disappear when you close or refresh.'
    : 'Bookmarks and drafts stay here until you close or refresh this tab.';
  $('clear').hidden = $('forget').hidden = !entries.length && !booked.size;
  $('saved').innerHTML = booked.size
    ? '<h3>Needs an estimate</h3><p class="hint">These items stay out of your total. Open one to continue.</p>' +
      [...booked]
        .map(
          (id) =>
            card(byId.get(id)) +
            (drafts.has(id)
              ? '<p class="draftNote">Draft saved · ' +
                esc(drafts.get(id).why || 'Open to finish your estimate') +
                '</p>'
              : ''),
        )
        .join('')
    : '';
  $('resume').hidden = !current;
  $('rows').innerHTML = entries.map((x, i) => renderRow(x, i)).join('');
  document
    .querySelectorAll('.edit')
    .forEach((b) => (b.onclick = () => start(entries[b.dataset.i].item, false, +b.dataset.i)));
  document.querySelectorAll('.delete').forEach(
    (b) =>
      (b.onclick = () => {
        if (!confirm('Remove this item from your list?')) return;
        const idx = +b.dataset.i;
        if (edit === idx) {
          dirty = false;
          reset();
        } else if (edit > idx) edit--;
        entries.splice(idx, 1);
        unsaved = !!entries.length;
        list();
      }),
  );
  show('record');
  $('listTitle').focus({ preventScroll: true });
}
$('list').onclick = list;
$('resume').onclick = () => {
  show('item');
  $('title').focus();
};
$('clear').onclick = () => {
  if (!confirm('Clear every entry and draft from this tab?')) return;
  entries = [];
  booked.clear();
  drafts.clear();
  dirty = unsaved = false;
  $('day').value = '';
  $('count').textContent = '0';
  home();
};
function print() {
  if (!entries.length) {
    $('paper').innerHTML = '<h2>No finished estimates</h2>';
    return;
  }
  $('paper').innerHTML =
    '<h2>My donation estimates</h2><p>DonationValues.org · Pre-release 11 · Your values in USD</p><p>Charity ____________________ &nbsp; Receipt ____________________</p>' +
    entries.map((x, i) => renderRow(x, i, true)).join('') +
    '<p><b>Total · ' +
    usd(entries.reduce((s, x) => s + total(x), 0)) +
    '</b></p><p>Personal estimates only. Keep supporting records separately. No deduction has been calculated.</p>';
}
$('print').onclick = () => window.print();
window.addEventListener('beforeprint', print);
window.addEventListener('afterprint', () => $('paper').replaceChildren());
window.addEventListener('beforeunload', (e) => {
  if (booked.size || unsaved || (dirty && !demo)) {
    e.preventDefault();
    e.returnValue = '';
  }
});

render();
if (location.hash === '#browse') {
  $('browse').open = true;
  $('browse').scrollIntoView();
}
if (location.hash === '#practice') start(byId.get('DV-00901'), true);
