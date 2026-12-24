'use strict';
const $ = (id) => document.getElementById(id);
const [catalog, groups, brands, cases] = guideData;
const html = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const money = (n) =>
  '$' + (n / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dayName = (d) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
const link = (url, name) =>
  '<a href="' + html(url) + '" target="_blank" rel="noreferrer">' + html(name) + ' ↗</a>';
const norm = (v) =>
  v
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\bt shirts?\b/g, 'tshirt')
    .replace(/\b(childrens?|children|child|kid)\b/g, 'kids');

const byId = new Map(),
  popular = [
    'DV-01421',
    'levis-jeans',
    'DV-00102',
    'DV-01430',
    'DV-01520',
    'DV-01796',
    'DV-00910',
    'DV-00901',
    'DV-01081',
    'DV-00021',
    'DV-01620',
    'DV-00101',
    'DV-00921',
  ];
const extras = {
  'DV-00910': 'kitchenaid kitchen aid stand mixer',
  'DV-00021': 'canon digital camera',
  'DV-01796': 'winter gloves knit winter glove pair',
  'DV-00921': 'instant pot multicooker',
  'DV-01081': 'kitchen table',
  'DV-01421': 'denim jeans mens womens',
  'DV-00101': 'hardback book hardcover book',
  'DV-00102': 'paperback book softcover book',
};
const branded = (r) =>
  r.brand.toLowerCase().endsWith(' ' + r.item.toLowerCase())
    ? r.brand
    : r.type === "Kids' clothes and shoes" && !/kids/i.test(r.item)
      ? r.brand + ' kids’ ' + r.item
      : r.brand + ' ' + r.item;
for (const r of catalog.concat(brands)) {
  const online = !!r.item_id,
    id = online ? r.item_id : r.id,
    parent = online ? r.related : id;
  const name = online ? branded(r) : r.name;
  const group = groups[online ? r.group : r.group_id];
  const words = [
    name,
    online ? r.type : group.group,
    online ? '' : r.aliases.join(' '),
    online ? '' : extras[id] || '',
    id,
  ];
  const search = norm(words.join(' '));
  const hints = cases.filter((c) => c.item_id === id);
  const variants = [search, ...hints.map((c) => search + ' ' + norm(c.description))];
  const position = popular.indexOf(id);
  byId.set(id, {
    name,
    id,
    parent,
    group,
    b: online ? r : null,
    category: online ? r.type : group.category,
    variants: variants.map((v) => v.split(' ')),
    terms: norm(name),
    rank: position < 0 ? 999 : position,
    hints,
  });
}
const opts = Array.from(byId.values());
const related = (x) => brands.filter((r) => r.related && r.related === x.parent);
const option = (v, l) => new Option(l, v);
for (const [type, labels] of [
  ['Item categories', catalog.map((c) => groups[c.group_id].category)],
  ['Online collections', brands.map((b) => b.type)],
]) {
  const g = document.createElement('optgroup');
  g.label = type;
  for (const c of [...new Set(labels)].sort()) g.append(option((type[0] === 'I' ? 'c' : 'b') + c, c));
  $('filter').append(g);
}
let sel = byId.get('DV-01421'),
  channel = 'local',
  page = 0,
  results = [],
  demo = false;
let entries = [],
  draft = null,
  editAt = -1;
const perPage = 9;
function score(row, term, parts) {
  if (!term) return 0;
  if (row.terms === term || row.terms + 's' === term || norm(row.id) === term) return 0;
  if (row.terms.startsWith(term)) return 1;
  if (row.terms.includes(term)) return 2;
  return row.variants.some((words) =>
    parts.every((p) =>
      words.some((w) => w.startsWith(p) || w + 's' === p || w + 'es' === p || w.replace(/y$/, 'ies') === p),
    ),
  )
    ? 3
    : 9;
}
function find() {
  const filter = $('filter').value,
    t = norm($('search').value),
    parts = t.split(' ');
  results = opts
    .filter((r) => !filter || (filter === 'brand' ? r.b : (r.b ? 'b' : 'c') + r.category === filter))
    .map((r) => [r, score(r, t, parts)])
    .filter((pair) => pair[1] < 9)
    .sort(([a, x], [b, y]) => x - y || a.rank - b.rank || a.name.localeCompare(b.name))
    .map((pair) => pair[0]);
  page = 0;
  draw();
  $('detail').hidden = !!($('search').value || filter);
  $('choose').hidden = !$('detail').hidden;
  $('choice').textContent = results.length
    ? 'Select a match to see its sources and condition checks.'
    : 'Try just the item type, without a brand or a model number.';
  if ($('detail').hidden) $('panel').replaceChildren();
  else render();
}
function draw() {
  $('found').textContent = results.length.toLocaleString('en-US') + ' search results';
  const list = $('matches');
  list.replaceChildren();
  results.slice(page * perPage, page * perPage + perPage).forEach((r) => {
    const b = document.createElement('button');
    b.dataset.key = r.id;
    b.setAttribute('aria-current', String(sel === r));
    b.innerHTML = html(r.name) + '<small>' + html(r.b ? 'Online · ' + r.category : r.category) + '</small>';
    b.onclick = () => selectItem(r.id);
    list.append(b);
  });
  if (!results.length)
    list.innerHTML = '<p class="quiet">No match. Try a shorter product name or clear the filter.</p>';
  $('prev').disabled = page === 0;
  $('next').disabled = (page + 1) * perPage >= results.length;
  $('pages').textContent = results.length ? page + 1 + ' / ' + Math.ceil(results.length / perPage) : '';
  list.scrollTop = 0;
}
$('search').oninput = find;
$('filter').onchange = find;
$('search').onkeydown = (e) => {
  if (e.key === 'Enter' && results.length) {
    e.preventDefault();
    selectItem(results[0].id);
  }
};
$('prev').onclick = () => {
  page--;
  draw();
};
$('next').onclick = () => {
  page++;
  draw();
};
$('reset').onclick = () => {
  $('filter').value = '';
  $('search').value = '';
  find();
  $('search').focus();
};
$('mobileSearch').onclick = () => {
  $('finder').scrollIntoView();
  $('search').focus({ preventScroll: true });
};
function fresh() {
  demo = false;
  $('market').selectedIndex = 0;
  $('day').value = '';
  $('other').value = '';
  $('grade').selectedIndex = 0;
  $('special').checked = false;
}
function selectItem(id, example = false, keep = false) {
  if (!byId.has(id)) return;
  if (demo && !example) fresh();
  $('detail').hidden = false;
  $('choose').hidden = true;
  demo = example;
  sel = byId.get(id);
  channel = sel.b ? 'online' : 'local';
  if (!example && !keep) {
    $('grade').selectedIndex = 0;
    $('special').checked = false;
  }
  if (example) {
    $('market').selectedIndex = 1;
    $('day').value = '2026-12-23';
    $('grade').selectedIndex = 1;
    $('special').checked = false;
  }
  draw();
  render();
  $('detail').focus({ preventScroll: true });
  if (matchMedia('(max-width:740px)').matches) $('detail').scrollIntoView({ block: 'start' });
}
$('demo').onclick = () => {
  $('filter').value = '';
  $('search').value = '';
  find();
  selectItem('levis-jeans', true);
};
$('leaveDemo').onclick = () => {
  fresh();
  selectItem(sel.id);
};
const market = () => ($('market').selectedIndex === 7 ? $('other').value.trim() : $('market').value);
function eligible() {
  return !!($('day').value && $('day').validity.valid && market() && $('grade').value);
}
function blocker() {
  if (!eligible())
    return 'Choose a 2026 gift date, local market and condition to check available comparisons.';
  if ($('special').checked)
    return 'Specialty pieces need a closer match. Check the exact edition, authenticity, age and demand.';
  if ($('grade').selectedIndex > 2)
    return 'These references cover ordinary used goods only. Check function, condition and any missing parts before choosing a comparison.';
  return '';
}
function tip() {
  const id = sel.parent || '',
    m = $('market').selectedIndex,
    season = Number($('day').value.slice(5, 7));
  if (
    ['DV-00461', 'DV-00462', 'DV-00463', 'DV-00477'].includes(id) ||
    sel.group === groups.DEC ||
    sel.group === groups.ACD
  )
    return 'Boats, artwork and jewelry can require specialized valuation and documentation. Check the applicable requirements before relying on comparisons.';
  if (['DV-00101', 'DV-00102'].includes(id)) {
    if (m === 3)
      return (
        link('https://friendsofthelibraryofhawaii.org/hslbookstore/', 'Hawai‘i State Library lobby shop') +
        ' marks books individually. Match the title, format and condition.'
      );
    if (m === 4)
      return (
        link('https://peoriapubliclibrary.org/friends-of-ppl/book-store/', 'Peoria’s Friendly Finds') +
        ' sells used books. Compare library marks, edition and ordinary pricing outside special sales.'
      );
  }
  if (
    /glove|mittens|coat|parka|fleece|ski jacket|boot|snow|swimsuit|heater|fan\b|air conditioner/i.test(
      sel.name,
    )
  ) {
    const winter = season === 12 || season === 1 || season === 2;
    return (
      (m === 5
        ? 'In Anchorage, check insulation, lining and weather protection. '
        : m === 6
          ? 'In Phoenix, distinguish everyday use from gear bought for winter travel. '
          : '') +
      (season
        ? 'Compare similar ' +
          (winter ? 'winter' : season < 6 ? 'spring' : season < 9 ? 'summer' : 'fall') +
          ' offers in the same market. '
        : 'Check the same season and climate. ') +
      'No regional markup is assumed.'
    );
  }
  if (id === 'DV-00910')
    return 'Match the mixer model, bowl capacity and attachments. A replacement bowl alone is a different product.';
  if (id === 'DV-00901')
    return 'Check both slots, heat controls and the crumb tray. Compare a working unit of the same model.';
  if (sel.group.category === 'Furniture')
    return 'Prefer nearby pickup comparisons. Check dimensions, stability and whether the listing is for one piece or a set.';
  if (id === 'DV-01421')
    return 'Start with local prices for ordinary jeans. For a branded pair, compare the same cut, size and wear before using online evidence.';
  if (sel.group.category === 'Electronics')
    return 'Match the model and generation. Check function and exclude parts-only or refurbished listings unless they match.';
  return 'Prefer a recent purchase of the same used item when its condition and market have stayed similar.';
}
const note = (s) => '<div class="quiet">' + s + '</div>';
function help() {
  const tip = sel.hints.length === 1 ? sel.hints[0].comparison : '';
  return (
    '<p class="small">' +
    html(
      tip ||
        'Look for a similar used item near the donation date. Keep the source, date, amount and any important differences.',
    ) +
    '</p>'
  );
}
function displayLocal() {
  const gate = blocker();
  if (gate) return note(gate);
  const m = $('market').selectedIndex;
  const sources =
    m === 1
      ? [
          link('https://www.gienc.org/price-list', 'Goodwill Eastern NC'),
          link('https://missionsthriftnc.com/shop', 'Missions Thrift'),
        ]
      : m === 2
        ? [link('https://goodwillsp.org/shop/price-list/', 'Goodwill Southern Piedmont')]
        : [];
  let text = '<h3>What to check in ' + html(market()) + '</h3>';
  if (sources.length) text += '<p>Local price lists to check · ' + sources.join(' · ') + '</p>';
  text +=
    '<p>Look for a recent secondhand receipt, a comparable sale or a regular thrift tag for one similar item. Check that the price applied on ' +
    dayName($('day').value) +
    '. Save the source and note differences in wear, features and discounts.</p>';
  if (sel.b) text += '<p>A general store category may miss what sets this brand or model apart.</p>';
  return (
    text +
    note(
      'No verified local price here. A posted tag shows what a shop asks. It cannot confirm what a buyer paid.',
    ) +
    help()
  );
}
function displayOnline() {
  const r = sel.b,
    candidates = related(sel);
  let text = '';
  if (candidates.length) {
    text =
      '<label>Choose a brand and product<select id="brand"><option value="">Select a summary</option>' +
      candidates
        .map(
          (c) =>
            '<option value="' +
            html(c.item_id) +
            '" ' +
            (c === r ? 'selected' : '') +
            '>' +
            html(branded(c)) +
            '</option>',
        )
        .join('') +
      '</select></label>';
  }
  if (!r) {
    if (candidates.length)
      return (
        text +
        note(
          'Check the label on your item. Select the specific brand only if it matches. There is no generic online price.',
        )
      );
    return (
      note(
        'No linked online summary for this item. Search the branded collection for the exact item, or check separate sold listings for your model.',
      ) +
      '<button id="browse" class="text">Browse all 286 summaries</button>' +
      help()
    );
  }
  const gate = blocker();
  if (gate) return text + note(gate);
  const gap = (Date.parse($('day').value) - Date.parse(r.date_checked)) / 86400000;
  if (gap < 0 || gap > 89)
    return (
      text +
      note(
        'This summary was checked ' +
          dayName(r.date_checked) +
          '. It falls outside the date rules for your gift. No figure shown.',
      ) +
      help()
    );
  const start = new Date(Date.parse(r.date_checked) - 90 * 86400000).toISOString().slice(0, 10);
  text +=
    '<h3>' +
    html(branded(r)) +
    ' · used on eBay</h3><div class="small">' +
    r.sales_count +
    ' reported sales · 90 days before ' +
    dayName(r.date_checked) +
    ' · from ' +
    dayName(start) +
    '</div>';
  text +=
    '<div class="figures"><div><small>Middle half of reported prices</small><strong class="money">' +
    money(r.low_cents) +
    ' – ' +
    money(r.high_cents) +
    '</strong></div><div><small>Reported median</small><strong class="money">' +
    money(r.median_cents) +
    '</strong></div></div>';
  return (
    text +
    '<p class="small">' +
    link(r.source, 'Mustgo') +
    ' · ' +
    link(r.license, 'CC BY 4.0') +
    ' · November 2026. Online background only. This summary cannot meet our verified sales test or establish your FMV. No local or exact condition match is established. Models, shipping, bundles, overlapping sales and returns are unverified. The middle half describes prices, not condition grades or donation values.</p>'
  );
}
function render() {
  $('exampleNote').hidden = !demo;
  $('context')
    .querySelectorAll('input,select')
    .forEach((e) => (e.disabled = demo));
  $('otherLine').hidden = $('market').selectedIndex !== 7;
  $('crumb').textContent = sel.category + '  /  ' + sel.id;
  $('name').textContent = sel.name;
  $('inspect').textContent = sel.group.record + ' ' + sel.group.inspect;
  $('tip').innerHTML = tip();
  for (const k of ['local', 'online']) $(k).setAttribute('aria-pressed', String(k === channel));
  $('coverage').hidden = channel !== 'online';
  $('panel').innerHTML = channel === 'local' ? displayLocal() : displayOnline();
  if (channel === 'online') {
    $('panel').insertAdjacentHTML(
      'beforeend',
      '<details class="research"><summary>Find a closer sale on eBay</summary><p>In ' +
        link('https://www.ebay.com/sch/ebayadvsearch', 'eBay Advanced Search') +
        ', select <b>Sold items</b>. Start with “' +
        html(sel.name) +
        '” and add the exact model, size or edition. Filter for the same condition. Exclude accessories, lots and sales after your gift.</p><p>Check shipping separately. A crossed-out asking price may hide an accepted offer. Recent search history is limited. Sellers with ' +
        link('https://www.ebay.com/help/selling/selling-tools/product-research?id=4853', 'Product Research') +
        ' can check older sales and accepted offers.</p><p>External links go to eBay without your entries. Record your own evidence and why it fits.</p></details>',
    );
  }
  if ($('brand'))
    $('brand').onchange = (e) => {
      if (e.target.value) selectItem(e.target.value, false, true);
      else if (sel.parent) {
        selectItem(sel.parent, false, true);
        channel = 'online';
        render();
      }
    };
  if ($('browse'))
    $('browse').onclick = () => {
      $('filter').value = 'brand';
      $('search').value = '';
      find();
      $('finder').scrollIntoView();
      $('search').focus({ preventScroll: true });
    };
  if (!demo && !eligible() && sel.b)
    $('panel').insertAdjacentHTML(
      'beforeend',
      '<button class="text" id="tryItem">Preview this brand on Dec 23 in Raleigh</button>',
    );
  if ($('tryItem')) $('tryItem').onclick = () => selectItem(sel.id, true);
  $('progress').textContent = demo
    ? 'Example • no entry will be saved.'
    : !eligible()
      ? 'Complete the three fields above.'
      : 'Your decision stays separate from the guide.';
  $('add').textContent = demo ? 'Start my own' : 'Record my estimate';
  $('add').disabled = !demo && !eligible();
}
for (const k of ['day', 'market', 'other', 'grade', 'special'])
  $(k).oninput = () => {
    if (k === 'market') $('other').value = '';
    render();
  };
for (const k of ['local', 'online'])
  $(k).onclick = () => {
    channel = k;
    render();
  };
function show(id, title) {
  $('modalTitle').textContent = title;
  for (const area of ['info', 'record', 'edit']) $(area).hidden = area !== id;
  if (!$('modal').open) $('modal').showModal();
  $('modal').scrollTop = 0;
}
const fields = ['wear', 'source', 'when', 'qty', 'price', 'reason'];
function resetForm() {
  $('edit').reset();
  for (const k of fields) $(k).setCustomValidity('');
  $('identity').textContent = '';
  draft = null;
  editAt = -1;
}
$('close').onclick = () => $('modal').close();
$('modal').addEventListener('close', () => {
  resetForm();
  $('rows').replaceChildren();
});
$('about').onclick = () => show('info', 'How to use the guide');
function entry(at = -1) {
  resetForm();
  editAt = at;
  draft =
    at < 0
      ? {
          name: sel.name,
          id: sel.id,
          place: market(),
          day: $('day').value,
          grade: $('grade').value,
          special: $('special').checked,
        }
      : entries[at];
  $('identity').textContent = [
    draft.name,
    draft.place,
    dayName(draft.day),
    draft.grade,
    draft.special ? 'Specialty item' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  $('when').max = draft.day;
  if (at >= 0) for (const k of fields) $(k).value = draft[k];
  show('edit', at < 0 ? 'Your estimate' : 'Edit your estimate');
  $('wear').focus();
}
$('add').onclick = () => {
  if (demo) {
    fresh();
    selectItem(sel.id);
    $('day').focus();
    return;
  }
  if (eligible()) entry();
};
function parseAmount(s) {
  if (!/^(?:\d{1,7}(?:\.\d{1,2})?|\.\d{1,2})$/.test(s)) return null;
  const [a, b = ''] = s.split('.');
  return Number(a) * 100 + Number(b.padEnd(2, '0'));
}
for (const k of fields) $(k).oninput = () => $(k).setCustomValidity('');
$('edit').onsubmit = (e) => {
  e.preventDefault();
  if (!draft || (demo && editAt < 0)) return;
  const input = Object.fromEntries(fields.map((k) => [k, $(k).value.trim()]));
  const c = parseAmount(input.price),
    q = Number(input.qty);
  for (const k of fields) {
    let error = '';
    if (!input[k]) error = 'Enter your own supporting details.';
    if (k === 'price' && c === null) error = 'Use dollars and up to two decimal places.';
    if (k === 'qty' && (!Number.isInteger(q) || q < 1 || q > 999)) error = 'Use 1 to 999 equivalent units.';
    if (k === 'when' && input.when > draft.day) error = 'Use evidence from or before the gift date.';
    if (error) {
      $(k).setCustomValidity(error);
      $(k).reportValidity();
      return;
    }
  }
  const record = { ...draft, ...input, cents: c, total: c * q };
  if (editAt < 0) entries.push(record);
  else entries[editAt] = record;
  resetForm();
  showList();
};
function recordHTML(print = false) {
  if (!entries.length)
    return '<p class="quiet">Your record is empty. Choose an item and enter your own evidence and amount to begin.</p>';
  let total = 0;
  const rows = entries
    .map((x, i) => {
      total += x.total;
      return (
        '<section class="saved"><div class="between"><h3>' +
        html(x.name) +
        '</h3><span class="money">' +
        money(x.total) +
        '</span></div>' +
        '<p>' +
        html(
          [dayName(x.day), x.place, x.grade, x.special ? 'Specialty item' : ''].filter(Boolean).join(' · '),
        ) +
        '</p>' +
        '<p>' +
        html(x.wear) +
        '</p><p><b>My evidence</b> · ' +
        html(dayName(x.when)) +
        ' · ' +
        html(x.source) +
        '</p>' +
        '<p><b>My reasoning</b> · ' +
        html(x.reason) +
        '</p><div class="small">' +
        html(x.id) +
        ' · ' +
        html(x.qty) +
        ' × ' +
        money(x.cents) +
        ' per unit</div>' +
        (print
          ? ''
          : '<button class="text" data-edit="' +
            i +
            '">Edit</button> &nbsp; <button class="text" data-remove="' +
            i +
            '">Remove</button>') +
        '</section>'
      );
    })
    .join('');
  return (
    rows +
    '<hr><h3>My estimated total · ' +
    money(total) +
    '</h3><p class="small">You are responsible for supporting your estimates. No deduction has been calculated.</p>'
  );
}
function showList() {
  $('size').textContent = entries.length;
  $('actions').hidden = !entries.length;
  $('rows').innerHTML = recordHTML();
  show('record', 'My record');
  $('rows')
    .querySelectorAll('[data-edit]')
    .forEach((b) => (b.onclick = () => entry(+b.dataset.edit)));
  $('rows')
    .querySelectorAll('[data-remove]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          if (confirm('Remove this entry?')) {
            entries.splice(+b.dataset.remove, 1);
            showList();
          }
        }),
    );
}
$('list').onclick = showList;
function prepare() {
  $('paper').innerHTML =
    '<h1>My donation estimates</h1><p>DonationValues.org · 2026 pre-release 03 · Personal record</p>' +
    recordHTML(true) +
    '<p>Charity ______________________ &nbsp; Receipt reference ______________________</p><p class="small">Keep receipts and supporting evidence separately. Only entries you saved appear here. Background comparisons have been excluded.</p>';
}
window.addEventListener('beforeprint', prepare);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});
window.addEventListener('afterprint', () => $('paper').replaceChildren());
$('print').onclick = () => {
  prepare();
  window.print();
};
$('clear').onclick = () => {
  if (!confirm('Permanently clear all entries and search details from this tab?')) return;
  entries = [];
  resetForm();
  $('paper').replaceChildren();
  $('rows').replaceChildren();
  $('size').textContent = '0';
  $('modal').close();
  fresh();
  $('search').value = '';
  $('filter').value = '';
  sel = byId.get('DV-01421');
  channel = 'local';
  find();
  render();
};
fresh();
find();
render();
