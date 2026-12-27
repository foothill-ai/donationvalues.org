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
  'DV-00743': 'round square character shaped',
  'DV-00745': 'mini cake',
  'DV-00752': 'cookie sheet',
  'DV-00756': 'french bread pan',
  'DV-00772': 'cheese grater',
  'DV-00778': 'manual hand crank',
  'DV-00881': 'plastic',
  'DV-00908': 'cappuccino machine',
  'DV-00911': 'electric',
  'DV-00933': 'electric popcorn popper',
  'DV-00934': 'electric',
  'DV-00936': 'bread machine',
  'DV-00956': 'countertop over the range',
  'DV-01293': 'hot pad',
  'DVX-00407': 'mellon baller',
  'DVX-00411': 'cooking timer',
  'DVX-00424': 'large small pint quart',
  'DVX-00455': 'oven',
  'DVX-00394': '34 oz 34oz 1 liter 1 litre 1L',
  'DV-01796': 'winter gloves mittens',
  'DV-00901': 'two slice toaster',
  'DV-00910': 'electric kitchenaid mixer',
  'DV-00921': 'instant pot duo',
  'DV-01421': 'denim pants',
};
// Match whole clothing names only, outside the prefix index and the brand search.
// Keep specialty, quantity and size words. A child’s size is not an infant size.
const clothingNames = new Map();
// A general search for jeans should never silently pick a maternity cut.
const specialtyClothes = new Set(items.filter(i => i.group_id.startsWith('XZ')).map(i => i.id));
const specialtyQuery = /\b(?:matern\w*|nursing|breastfeed\w*)\b/;
// For a pasted inventory such as “Maternity tops: tunic”, the heading and
// every alternative must agree with the same specialty garment.
const maternityHeadings = new Map([
  ['XZA', ['top', 'tops', 'shirt', 'shirts']], ['XZB', ['pants', 'trousers']],
  ['XZD', ['workwear', 'suit']], ['XZE', ['knitwear', 'sweater']],
  ['XZF', ['activewear']], ['XZG', ['swimwear']], ['XZH', ['sleepwear']],
  ['XZI', ['outerwear']],
]);
function inventoryGarment(input) {
  const [head, body, extra] = input.split(':');
  if (!body || extra !== undefined || !/^maternity [a-z]+$/.test(norm(head))) return;
  const family = norm(head).split(' ')[1];
  const styles = body.split('/').map(norm);
  if (styles.some(s => !s)) return;
  return items.find(item => {
    if (!maternityHeadings.get(item.group_id)?.includes(family)) return false;
    if (family === 'suit' && item.name === 'Maternity dress pants') return false;
    if (['pants', 'trousers'].includes(family) && /shorts|overalls/i.test(item.name)) return false;
    const forms = [item.name, ...item.aliases].map(norm);
    return styles.every(s => forms.includes('maternity ' + s));
  })?.id;
}
function indexClothing(item) {
  if (specialtyClothes.has(item.id)) return;
  if (sectionFor(item) !== 'clothing' && item.group_id !== 'CHA' && item.id !== 'DV-01881') return;
  const name = norm(item.name);
  const age = name.startsWith('kids ') ? 'kids'
    : /^(baby |infant |crib shoes$)/.test(name) ? 'baby'
    : name.startsWith('toddler ') ? 'toddler' : 'adult';
  const type = name.replace(/^(kids|baby|infant|toddler) /, '');
  const forms = [type];
  if (!type.endsWith('s')) forms.push(type.replace(/([^aeiou])y$/, '$1ie') + 's');
  if (type === 'dress') forms.push('dresses');
  if (type === 'tshirt') forms.push('tee', 'tees', 'tee shirt', 'tee shirts');
  if (type === 'sneakers') forms.push('athletic shoes');
  if (type === 'winter hat') forms.push('stocking hat');
  if (type === 'cowboy hat') forms.push('western hat');
  if (type === 'house slippers') forms.push('slippers');
  for (const form of forms) {
    clothingNames.set(age + ' ' + form, item.id);
    // A short list avoids swapping distinct items like shirt dresses and dress shirts.
    const reverse = form.match(/^(\w+) (boots|pants|shoes|shorts|sweater|shirt)$/);
    if (reverse && form !== 'dress shirt') clothingNames.set(age + ' ' + reverse[2] + ' ' + reverse[1], item.id);
  }
}
const ambiguousTee = /^baby tees?$/;
function clothingMatch(q) {
  if (ambiguousTee.test(q)) return;
  const words = q.split(' ');
  for (const [age, qualifier] of [
    ['kids', /^(kids?|childs?|childrens?|boys?|girls?|youth)$/],
    ['baby', /^(babys?|babies|infants?)$/],
    ['toddler', /^toddlers?$/],
    ['adult', /^(adults?|mens?|womens?|ladies)$/],
  ]) {
    if (qualifier.test(words[0])) return clothingNames.get(age + ' ' + words.slice(1).join(' '));
    if (qualifier.test(words.at(-1))) return clothingNames.get(age + ' ' + words.slice(0, -1).join(' '));
  }
}
for (const i of items) {
  indexClothing(i);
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
    aliases: i.aliases.map(norm),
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
// Camera summaries stay in a separate lookup. Only an ID and name travel to a donor's list.
const cameraReports = new Map();
const cameraNames = new Map();
const hasModelPicker = (id) => cameraReports.size && (id === 'DV-00021' || id === 'DV-00027');
if (typeof cameraIndex !== 'undefined') {
  for (const report of cameraIndex.models) {
    const { id, model } = report;
    const item = { id, name: model, group: groups.ELB, brands: [] };
    byId.set(id, item);
    cameraReports.set(id, report);
    cameraNames.set(norm(model), item);
  }
}
// Searches select only a reviewed configuration. Keep prices out of byId and donor records.
const gpuReports = new Map();
const gpuNames = new Map();
const gpuKey = (q) => q.replace(/^(?:nvidia |geforce |nvidia geforce )(?=rtx)/, '').replace(/ (graphics card|gpu)$/, '').replaceAll(' ', '');
if (typeof graphicsIndex !== 'undefined') {
  for (const report of graphicsIndex.models) {
    const { id, model, memory } = report;
    const item = { id, name: model + ' · ' + memory + ' GB', group: groups.ELA, brands: [] };
    byId.set(id, item);
    gpuReports.set(id, report);
    for (const label of [model, item.name]) gpuNames.set(gpuKey(norm(label)), item);
  }
}
const gpuItems = Array.from(gpuReports.keys(), (id) => byId.get(id));
if (gpuItems.length) $('category').append(new Option('Graphics cards', 'Graphics'));

function gpuDetail(i, report, date, grade) {
  const credit = graphicsIndex.attribution;
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const inWindow = inPeriod(i, date) && today >= credit.checked && date <= today;
  const eligible = inWindow && grade !== 'Other';
  const link = (url, text) => '<a href="' + esc(url) + '" target="_blank" rel="noreferrer">' + text + ' ↗</a>';
  $('detailContent').innerHTML = `
    <div class="detailTitle">${icon(i)}<h2 id="detailName" tabindex="-1">${esc(i.name)}</h2></div>
    <p>Match the model and video memory. Skip laptops, whole PCs and water-cooled cards.</p>
    ${eligible ? `<label class="gpuCheck"><input type="checkbox" id="gpuMatch" autocomplete="off" />
      <span>I donated this exact working desktop card separately ${date ? 'on ' + day(date) : 'Dec 26–31, 2026'}.</span></label>
      <div id="gpuResult" aria-live="polite"></div>` :
      `<p class="note">${!inWindow ? 'This report only covers donations made Dec 26–31, 2026, through today.' : 'This report is for working cards with ordinary wear. Check the condition before comparing.'}</p>`}
    <p class="caption">Keep a photo of the model label and a note of how the card worked. You choose and support your estimate.</p>
    ${salesOptions(i, null)}`;
  if (!eligible) return;
  const box = $('gpuMatch');
  box.checked = false;
  box.onchange = () => {
    const other = report.broader
      ? `<p class="caption">${link(report.broader, 'Get PC Parts')} blends earlier eBay sales for this model name.
        We couldn’t confirm memory or shipping. Both trackers use eBay.</p>` : '';
    $('gpuResult').innerHTML = !box.checked ? '' : `
      <div class="gpuPrice"><span>U.S. eBay median · shipping included</span>
        <strong>${short(report.median_cents)}</strong>
        <span>${report.reports} reported sales · 14 days ending Dec 25, 2026</span>
        ${report.diverges ? '<span class="gpuWarning">Large price difference. A broader weekly price was over 20% lower.</span>' : ''}
      </div>
      <p>We can’t verify wear, accepted offers or returns. Choose your own estimate.</p>
      <p class="caption">${link(report.source, 'GPU Sold')} via ${link(credit.url, 'GPU Rental Prices')} ·
        ${link(credit.license, 'CC BY 4.0')} · ${link('methodology.html#graphics', 'Sources and limits')}</p>
      ${other}`;
  };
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
  // One bookmark per catalog item. Keep only its public preset, never the query.
  booked = new Map(),
  perPage = 12;
let filter = '',
  priceLimit = perPage,
  noteLimit = 5,
  shown = null,
  shownExample = null,
  lastScroll = 0,
  backFocus = null;
const categories = Object.keys(tags);
const cameraModels = [...cameraNames.values()].sort((a, b) => a.name.localeCompare(b.name));
if (cameraModels.length) {
  if ($('cameraFilter')) $('cameraFilter').hidden = false;
  $('category').append(new Option('Cameras', 'Cameras'));
}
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
  // For a complete word like “bowl”, rank cereal bowls ahead of bowling gear.
  if ((' ' + a + ' ').includes(' ' + q + ' ')) return 1;
  if (flat.startsWith(target)) return 2;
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
// Offer both choices for word pairs such as “glass/ceramic canister”.
// Leave fractions, model numbers and mixed punctuation to the normal search.
function guideQueries(input, q) {
  const alternatives = input.match(/^([^/]*?)([a-z]+)\/([a-z]+)([^/]*)$/i);
  if (!alternatives || /[0-9]/.test(input)) return [q];
  const [, before, a, b, after] = alternatives;
  return [q, norm(before + a + after), norm(before + b + after)];
}
function guideRank(item, queries, exactId) {
  if (item.id === exactId) return [item, 0, 0];
  if (specialtyClothes.has(item.id) && queries[0]) {
    if (!specialtyQuery.test(queries[0])) return [item, 99, 99];
    // Test whole aliases separately. Combining words from two aliases can invent a match.
    const q = queries[0].replace(/^(?:womens?|ladies) /, '');
    const rank = Math.min(...[item.name, ...item.aliases].map(name => matchScore(name, q)));
    return [item, rank, 99];
  }
  const title = Math.min(...queries.map((q) =>
    q && item.aliases.includes(q) ? 0 : matchScore(item.name, q)));
  const terms = Math.min(...queries.map((q) => matchScore(item.words, q)));
  return [item, title, terms];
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
  if (!b) {
    key = cameraReports.has(i.id) && $('art-camera') ? 'camera' : 'tag';
    if (['DV-00975', 'DV-00976', 'DV-00978'].includes(i.id) && $('art-laundry')) key = 'laundry';
  }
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
  const sources = !b && storesById.get(i.id);
  const pricedModel = cameraReports.has(i.id) || gpuReports.has(i.id);
  const action = hasModelPicker(i.id) ? 'By model →' : pricedModel ? 'View sales →' :
    $('shopOnly').checked && sources ? 'Shop links →' :
    appliances.get(i.id)?.length > 1 || (!sources && comparisonChoices.get(i.id)?.label) ? 'By type →' :
    i.brands.length ? 'By brand →' : musicIds.has(i.id) ? 'Compare →' : !sources ? 'View →' :
    sources.some((s) => s.event) && sources.every((s) => s.event || s.historical) ? 'May sale →' : listPriority(i.id) === 1 ? '2025 list →' : 'Shop prices →';
  return (
    '<div class="product"><button class="openItem" data-open="' +
    esc(i.id) +
    '">' +
    icon(i) +
    '<span class="prodName">' +
    esc(i.name) +
    (pricedModel ? '' : '<small>' +
      (b ? b.sales_count + ' eBay sales' : esc(i.group.group || i.group.category || 'Your description')) +
      '</small>') +
    '</span><span class="priceText">' +
    (b ? priceRange(b) : action) +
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
$('shopOnly').onchange = () => {
  filter = section = '';
  search();
};
$('allPrices').onclick = () => {
  if (!$('shopOnly').checked) section = '';
  $('shopOnly').checked = false;
  filter = '';
  search();
  $('resultTitle').focus();
};
function render() {
  const shops = $('shopOnly').checked;
  $('selection').hidden = !section && !shops;
  $('scopeLabel').textContent = shops ? 'Only items with shop links' : 'Browsing by category';
  $('allPrices').textContent = shops ? 'Remove filter' : 'Exit category';
  $('priceFilters').hidden = !!section || shops;
  $('browse').querySelector('summary').textContent = shops ? 'Browse shop links' : section ? 'Change category' : 'Browse 22 categories';
  const scope = shops
    ? shopItems.size + ' item types with links to asking prices. We skip items with only a 2025 list or a May sale.'
    : 'Choose a category to browse all its items. “By brand” opens online comparisons. “Shop prices” shows asking prices.';
  if ($('scopeNote').textContent !== scope) $('scopeNote').textContent = scope;
  for (const button of $('departments').children) {
    const key = button.dataset.section;
    const count = shops ? shopCounts.get(key) : browseData.counts[key];
    button.hidden = !count;
    button.querySelector('span').textContent = count || 0;
  }

  const q = norm($('q').value),
    buttons = [...document.querySelectorAll('[data-filter]')];
  $('clearQuery').hidden = !$('q').value;
  for (const opt of buttons) opt.setAttribute('aria-pressed', String(!q && opt.dataset.filter === filter));
  const picked = buttons.some((b) => b.dataset.filter === filter && b.offsetWidth);
  $('category').value = picked ? '' : filter;
  $('category').classList.toggle('selected', !picked);
  const scores = shops ? [] : sorted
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
  const queries = guideQueries($('q').value, q);
  const clothingId = clothingMatch(q) || inventoryGarment($('q').value);
  const example = examplesByQuery.get(q);
  const generalMatch = broadQueries.get(q);
  const showCameras = filter === 'Cameras';
  const showGPUs = gpuItems.length && (filter === 'Graphics' || (!filter && !section && !shops &&
    /^(?:(?:nvidia|geforce|rtx) )?(?:graphics cards?|video cards?|gpus?|rtx|geforce|nvidia)$/.test(q)));
  const gpu = !section && !filter && !shops && gpuNames.get(gpuKey(q));
  const notes = showGPUs ? gpuItems.slice() : showCameras
    ? cameraModels
    : (q || section || shops) && !filter
      ? items
          .filter((x) => (!section || sectionFor(x) === section) && (!shops || shopItems.has(x.id)))
          .filter((x) => !shops || !example?.appliance || example.id !== x.id || matchingStores(x.id, example).length)
          .map((x) => byId.get(x.id))
          .map((x) => guideRank(x, queries, example?.id || generalMatch || clothingId))
          .filter((x) => x[1] < 99 || x[2] < 99)
          .sort(
            (a, b) =>
              a[1] - b[1] ||
              a[2] - b[2] ||
              listPriority(b[0].id) - listPriority(a[0].id) ||
              (q && (storesById.get(b[0].id)?.length || 0) - (storesById.get(a[0].id)?.length || 0)) ||
              (section ? a[0].name.localeCompare(b[0].name) : a[0].name.length - b[0].name.length),
          )
          .map((x) => x[0])
      : [];
  const camera = !section && !filter && !shops && cameraNames.get(q);
  if (camera) notes.unshift(camera);
  if (gpu) notes.unshift(gpu);
  const n = prices.length;
  $('resultTitle').textContent = showGPUs ? 'Desktop graphics cards' : showCameras
    ? 'Digital cameras'
    : section || shops
    ? browseData.sections[section] || 'Shop links'
    : n
      ? filter
        ? tags[filter][0]
        : 'Used eBay prices'
      : notes.length
        ? 'Item guide'
        : filter
          ? 'No matches here'
          : 'No resale prices found';
  $('resultCount').textContent = showCameras || showGPUs
    ? notes.length + ' models'
    : shops || section
    ? notes.length + (shops ? (notes.length === 1 ? ' item with shop links' : ' items with shop links')
      : ' item types' + (n ? ' · ' + n + ' eBay comparisons' : ''))
    : n
      ? n + ' ' + (n === 1 ? 'item' : 'items')
      : '';
  $('introNote').hidden = !n;
  $('results').innerHTML = prices.slice(0, priceLimit).map(card).join('');
  $('load').hidden = n <= priceLimit;
  $('load').textContent = 'Show ' + Math.min(perPage, n - priceLimit) + ' more';
  $('resetBrowse').hidden = !filter && !q && !section;
  $('topLink').hidden = n < 10 && notes.length < 9;
  const guidance = showGPUs || gpu
    ? 'Match the model and memory exactly. For one working card donated on its own Dec 26–31, 2026.'
    : showCameras
    ? 'Match the exact model on your working camera. Reports cover eBay sales from July to October 2026. Use them only if you donated yours Oct 14–Dec 31, 2026.'
    : camera
    ? 'Check the model printed on your camera before comparing used prices.'
    : shops
    ? 'Open an item for regional asking prices. Stock changes. You choose your own estimate.'
    : example && notes.some((item) => item.id === example.id)
    ? 'Open the item to check sold listings for ' + esc(example.terms) + '.'
    : notes.some(item => specialtyClothes.has(item.id)) && specialtyQuery.test(q)
    ? 'Match the cut and size on the tag. Compare the same number of pieces in similar condition.'
    : clothingId
    ? 'Match the size, cut and wear. Check how many pieces the price covers.'
    : 'Choose an item for sales searches and comparison tips. Store lists show asking prices.';
  // Offer the whole directory for a partial model number, never a guessed match.
  const partialCamera = cameraModels.length && !camera && !section && !shops && !filter &&
    (q === 'camera' || q === 'digital camera' || (q.length >= 3 && (/\d/.test(q) || q.length >= 5) &&
      cameraModels.some((item) => norm(item.name).replaceAll(' ', '').includes(q.replaceAll(' ', '')))));
  const noMatch = partialCamera
    ? 'No exact camera model matched. <button class="back" id="browseCameras">Browse all camera models →</button>'
    : shops
    ? 'No shop links found. Remove the filter to search the full guide.'
    : specialtyQuery.test(q)
    ? 'No close match. Keep the fit and size in mind. <button type="button" class="back" id="browseFit">Browse ' +
      (/\bmatern/.test(q) ? 'maternity' : 'nursing') + ' styles →</button>'
    : ambiguousTee.test(q)
    ? 'For an adult cut, try “adult T-shirt.” For a baby size, try “infant T-shirt.”'
    : 'Try the item name alone, like jeans or a toaster. For clothing, try “girls’ cargo pants” without a size or brand.';
  $('notes').innerHTML =
    filter && !n && !showCameras && !showGPUs
      ? '<p>Try searching across all categories.</p>'
      : notes.length
        ? (n ? '<h3>Item guide</h3>' : '') +
          '<p class="context">' + guidance + '</p>' +
          '<div class="unpriced">' +
          notes.slice(0, noteLimit).map(card).join('') +
          '</div>' +
          (notes.length > noteLimit ? '<button class="back" id="moreNotes">Show more items</button>' : '')
        : !n
          ? '<p>' + noMatch + '</p>'
          : '';
  if ($('browseFit')) $('browseFit').onclick = () => {
    $('q').value = /\bmatern/.test(q) ? 'maternity' : 'nursing';
    $('q').dispatchEvent(new Event('input'));
    $('resultTitle').focus();
  };
  if (partialCamera) {
    if (n || notes.length) $('notes').insertAdjacentHTML('afterbegin', '<p>' + noMatch + '</p>');
    $('browseCameras').onclick = () => {
      selectCategory('Cameras');
      $('resultTitle').focus();
    };
  }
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
  noteLimit = filter === 'Graphics' ? gpuItems.length : filter === 'Cameras' ? cameraModels.length : section || $('shopOnly').checked ? 18 : 5;
  render();
}
function selectCategory(key) {
  section = '';
  $('shopOnly').checked = false;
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
    clearSearch();
  }
};
function clearSearch() {
  $('q').value = '';
  section = filter = '';
  $('browse').open = false;
  search();
  $('q').focus();
}
$('clearQuery').onclick = clearSearch;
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
function toggle(id, example = null) {
  if (booked.has(id)) {
    if (drafts.has(id) && !confirm('Remove this bookmark and its saved notes?')) return;
    drafts.delete(id);
    booked.delete(id);
  } else booked.set(id, example);
  refreshMarks();
  if (!$('record').hidden) list();
}
const catalogId = (key) => typeof key === 'number' ? 'DV-' + String(key).padStart(5, '0') : key;
// Only an entire preset can match. Never append text from the search box to a URL.
const examplesByQuery = new Map();
const modelsByItem = new Map();
function indexExample(example, aliases) {
  for (const phrase of [example.terms, ...aliases]) examplesByQuery.set(norm(phrase), example);
}
// A cached copy of an earlier guide page can omit the new data file.
const musicModels = typeof instrumentModels === 'undefined' ? [] : instrumentModels;
for (const [key, terms, check, aliases] of [...modelExamples, ...musicModels]) {
  const id = catalogId(key);
  const example = { id, terms, check };
  indexExample(example, aliases);
  if (!modelsByItem.has(id)) modelsByItem.set(id, []);
  modelsByItem.get(id).push(example);
}
for (const [key, type, check, variants = []] of beddingExamples) {
  for (const [size, ...synonyms] of bedSizes) {
    // Combined sizes suit covers, not pieces that must fit a specific mattress.
    if (size === 'Full/Queen' && ![1207, 1208, 1209, 1210, 1211, 1212].includes(key)) continue;
    const aliases = [type, ...variants].flatMap((name) =>
      [size, ...synonyms].flatMap((s) => [s + ' ' + name, s + ' size ' + name, name + ' ' + s]),
    );
    indexExample({ id: catalogId(key), terms: size + ' ' + type, check }, aliases);
  }
}
// Expand only known garments for explicitly named audiences. Don't strip extra
// words such as "maternity", a size, or the number of pieces to force a result.
const audiences = {
  kids: [['kids', 'kid', 'child', 'children', 'childrens', 'youth'], ['boys', 'boy'], ['girls', 'girl']],
  baby: [['baby', 'infant', 'infants']],
  women: [['women’s', 'women', 'ladies']],
};
audiences.adult = [['men’s', 'men'], ...audiences.women];
// The previous guide HTML can remain cached during a release.
const garments = typeof clothingExamples === 'undefined' ? [] : clothingExamples;
const otherNames = new Map([['chinos', 'khakis'], ['khakis', 'chinos'],
  ['chino shorts', 'khaki shorts'], ['khaki shorts', 'chino shorts']]);
const styles = typeof childStyles === 'undefined' ? [] : childStyles;
for (const [group, key, name, check, variants] of [...garments, ...styles]) {
  for (const [label, ...aliases] of audiences[group]) {
    const terms = label + ' ' + name;
    const forms = [label, ...aliases].flatMap((who) =>
      [name, ...variants].map((style) => who + ' ' + style));
    const other = otherNames.get(name);
    indexExample({ id: catalogId(key), terms, check, alternate: other && label + ' ' + other }, forms);
  }
}
const gearByItem = new Map();
for (const [key, terms, check, aliases] of typeof childGear === 'undefined' ? [] : childGear) {
  const id = catalogId(key);
  const example = { id, terms, check };
  indexExample(example, aliases);
  if (!gearByItem.has(id)) gearByItem.set(id, []);
  gearByItem.get(id).push(example);
}
// Wheel sizes are not frame sizes. Don't drop model, gear or accessory words.
const childBike = 'DVX-00221';
const bikeNames = ['kids bike', 'kids bicycle', 'child bike', 'child bicycle', 'childrens bike', 'childrens bicycle', 'youth bike', 'youth bicycle', 'bike youth', 'bicycle youth'];
const bikeTip = 'Match wheel size, brake type and training wheels. Check tire and chain wear. Favor a bike with similar service history.';
indexExample({ id: childBike, terms: 'kids bicycle', check: bikeTip }, bikeNames);
for (const size of [12, 14, 16, 18, 20, 24]) {
  const terms = size + ' inch kids bicycle';
  const forms = bikeNames.flatMap((name) =>
    [size + ' inch', size + 'in', size + ' in', String(size)].flatMap((s) => [s + ' ' + name, name + ' ' + s]));
  indexExample({ id: childBike, terms, check: bikeTip }, forms);
}
const itemTips = new Map();
for (const [ids, prompt] of matchingTips) {
  for (const key of ids) itemTips.set(catalogId(key), prompt);
}
itemTips.set(childBike, bikeTip);
for (const [id, prompt] of [
  ['DVX-00469', 'Check the fabric and gathered side seams. A nursing top may have extra openings or clips.'],
  ['DVX-00470', 'Match the sleeve length and fabric. Look for stains or stretching along the side seams.'],
  ['DVX-00474', 'Compare the length and fabric. Check the hem and side slits for wear.'],
  ['DVX-00477', 'Compare the leg cut and waistband. Check whether the belly panel still springs back.'],
  ['DVX-00479', 'Match the panel height and fabric weight. Check for thinning at the knees and inner thighs.'],
  ['DVX-00486', 'Compare the length, fabric and occasion. Look for snags at the hem and wear around the waist ties.'],
  ['DVX-00488', 'Compare full-length dresses in a similar fabric. Check for alterations and wear along the hem.'],
  ['DVX-00497', 'Match the waistband and lining. Check the cuffs, drawstring and inside seams for wear.'],
]) {
  if (specialtyClothes.has(id)) itemTips.set(id, prompt);
}
// Prefer the usable quantity over the amount printed on the original package.
for (const [ids, prompt] of [
  [[308, 310], 'Match the thread type and how much is left on the spool. Skip assortments and large machine cones.'],
  [[309], 'Check the fiber and number of strands. Compare a full skein with another full skein, or match the length left.'],
  [[313], 'Match the blade length and brand. Check for nicks, rust and whether the scissors cut fabric cleanly.'],
  [[321], 'Look for a pair of straight needles of the same size, length and material. Check for bends or rough tips.'],
  [[322], 'Check the cord and both joints for cracks. Keep fixed needles separate from interchangeable sets.'],
  [[323], 'A plain hook and a cushioned grip can sell for different amounts. Look for a similar handle and material.'],
  [[326], 'Match the fiber and yarn thickness. Compare the amount left in a single skein. Skip mixed bundles.'],
  [[327], 'Check that the hoop holds fabric taut and the fastener works. Skip kits with thread or patterns.'],
  [[328], 'Allow for any areas already stitched or stained. A whole sheet can be worth more than several small scraps.'],
  [[329], 'Match the mesh count, dimensions and design. Check whether the listing includes thread.'],
  [[334], 'Measure the usable width and length of one piece. A price per yard may only apply to full-width fabric.'],
  [[348], 'Check for cracks, dried paint and damage to the finish. A disposable pad is a different product.'],
]) {
  for (const key of ids) itemTips.set(catalogId(key), prompt);
}
const appliances = new Map();
for (const [key, terms, check, aliases, shop] of typeof applianceStyles === 'undefined' ? [] : applianceStyles) {
  const id = catalogId(key);
  const preset = { id, terms, check, shop, appliance: true, scoped: true };
  indexExample(preset, aliases);
  if (!appliances.has(id)) appliances.set(id, []);
  appliances.get(id).push(preset);
}
for (const [id, styles] of appliances) {
  if (styles.length === 1) itemTips.set(id, styles[0].check);
  else itemTips.set(id, 'Match the model, age, capacity and working condition. Compare one unit at a time and check whether delivery was included.');
}
function applianceChoice(item, example) {
  const styles = appliances.get(item.id);
  if (!styles || styles.length < 2) return '';
  return '<div class="applianceTypes" role="group" aria-label="Compare by type">' +
    styles.map((style, index) => '<button type="button" data-style="' + index +
      '" aria-pressed="' + (example === style) + '">' + esc(style.terms.replace(/ (clothes dryer|washing machine|refrigerator)$/, '')) +
      (example === style ? ' ✓' : '') + '</button>').join('') + '</div>';
}
// A title alone identifies the category. Let the donor choose the edition.
const broadQueries = new Map();
const comparisonChoices = new Map();
for (const [key, label, tip, searches] of typeof gamesAndSports === 'undefined' ? [] : gamesAndSports) {
  const id = catalogId(key);
  const options = searches.map(([terms, check, ...aliases]) => {
    const preset = { id, terms, check, scoped: true };
    indexExample(preset, aliases);
    return preset;
  });
  itemTips.set(id, tip);
  comparisonChoices.set(id, { label, options });
}
if (comparisonChoices.size) {
  for (const name of ['Ticket to Ride', 'Catan', 'Scrabble', 'Clue', 'Monopoly', 'Pandemic', 'Carcassonne', 'Azul']) {
    broadQueries.set(norm(name), catalogId(1917));
    broadQueries.set(norm(name + ' board game'), catalogId(1917));
  }
  for (const name of ['lego', 'legos', 'lego blocks', 'lego bricks']) broadQueries.set(name, catalogId(1956));
}
// The report belongs only to the full preset, never to a model family or accessory.
const hardwareIds = new Set();
if (typeof consoleSearches !== 'undefined') {
  for (const [key, names] of consoleFamilies) {
    for (const name of names) broadQueries.set(norm(name), catalogId(key));
  }
  for (const [key, label, tip, searches] of consoleSearches) {
    const id = catalogId(key);
    hardwareIds.add(id);
    const options = [...(modelsByItem.get(id) || [])];
    for (const [terms, check, ...aliases] of searches) {
      const preset = { id, terms, check };
      indexExample(preset, aliases);
      options.push(preset);
    }
    for (const preset of options) {
      preset.scoped = true;
      preset.report = consoleReports[preset.terms];
    }
    options.sort((a, b) => a.terms.localeCompare(b.terms, 'en-US', { numeric: true }));
    itemTips.set(id, tip);
    comparisonChoices.set(id, { label, options });
  }
}
function systemLinks(example) {
  return '<p class="caption">Check the version and sale dates. Recent sales may be later than your gift. Skip ads and bundles.</p>' +
    '<div class="systemLinks"><a href="' + esc(example.report) + '" target="_blank" rel="noopener noreferrer">' +
    'US used prices on Price Atlas ↗</a><a href="' + soldUrl(example.terms) + '" target="_blank" rel="noopener noreferrer">' +
    'Sold listings on eBay ↗</a></div>' +
    '<p class="caption">Price Atlas is independent. Its 90-day figures exclude shipping and may include dealer warranties. Check for imports. Link checked Dec 26, 2026.</p>';
}
function comparisonPicker(id, example) {
  const group = comparisonChoices.get(id);
  if (!group?.label) return '';
  return '<label class="matchPicker">' + esc(group.label) + ' <span>· optional</span>' +
    '<select id="matchType"><option value="">Any or unsure</option>' +
    group.options.map((o, k) => '<option value="' + k + '"' + (o === example ? ' selected' : '') + '>' +
      esc(o.terms) + '</option>').join('') + '</select></label>';
}
function comparisonAdvice(id) {
  const game = id === 'DV-01917';
  const blocks = id === 'DV-01956';
  return '<details><summary>How do I choose between prices?</summary><p>' +
    (game ? 'Missing two player tokens? Look for the same edition sold with a few pieces missing. Skip complete copies and replacement tokens sold alone.' :
      blocks ? 'If yours was a loose mix, use a similar weight of loose pieces. A complete set with figures and instructions may sell for more.' :
        'Compare one item with another in similar condition. A bundle can include extras you didn’t donate.') +
    ' Give the closest match more weight. If several match equally well, start in the middle.</p></details>';
}
const musicIds = new Set();
if (typeof instrumentTips !== 'undefined') {
  for (const [key, check] of instrumentTips) {
    const id = catalogId(key);
    musicIds.add(id);
    itemTips.set(id, check);
  }
  for (const [key, terms, aliases] of instrumentStyles) {
    const id = catalogId(key);
    indexExample({ id, terms, check: itemTips.get(id) }, aliases);
  }
  for (const key of [385, 386, 387, 389, 390, 391, 392, 393, 394]) {
    const id = catalogId(key);
    const name = byId.get(id).name.toLowerCase();
    const terms = 'student ' + name;
    indexExample({ id, terms, check: itemTips.get(id) },
      ['beginner ' + name, name + ' student', name + ' beginner']);
  }
}
function tip(i) {
  return itemTips.get(i.b?.related || i.id) || i.group.record + ' ' + i.group.inspect;
}
// Public links only. These regional schedules contain asking prices and may change.
// Image or PDF schedules have no reliable text anchors. Keep the date visible.
const echoBoutique = 'https://www.safemonroe.org/how-you-can-help/echo/';
const campusSale = 'https://www.coastal.edu/sustain/programsevents/campussalvage/';
const buffaloSale = 'https://aauwbuffalo.org/wp-content/uploads/2026/04/2026-pricelist.pdf';
const priceLists = [
  ['Coastal Carolina University · May 16, 2026', campusSale, [901, 906, 956, 979], 'Small appliances'],
  ['Coastal Carolina University · May 16, 2026', campusSale, [941], 'Mini fridges'],
  // The first T-shirt mention on this schedule is in the children's section.
  // Start adults at the list heading so the browser doesn't highlight the child's rate.
  ['Missions Thrift, North Carolina', 'https://missionsthriftnc.com/shop', [1401], 'Missions Thrift Price List'],
  ['Missions Thrift, North Carolina', 'https://missionsthriftnc.com/shop', [1821], 'All Children T-Shirts'],
  ['Missions Thrift, NC · Undated', 'https://missionsthriftnc.com/shop',
    ['DVX-00469', 'DVX-00477'].filter(id => specialtyClothes.has(id)), 'Maternity Tops and Pants'],
  // Lead with schedules that distinguish paperback sizes before event flyers.
  [
    'Saline County Library, Arkansas',
    'https://www.salinecountylibrary.org/about/get-involved/used-bookstore/',
    ['DVX-00286'],
    'Trade Paperbacks (Larger)',
  ],
  [
    'Saline County Library, Arkansas',
    'https://www.salinecountylibrary.org/about/get-involved/used-bookstore/',
    [103],
    'Mass-Market Paperbacks',
  ],
  ['Champaign Public Library, Illinois', 'https://champaign.org/friendshop', ['DVX-00286'], 'Large (Trade) Paperbacks'],
  ['Champaign Public Library, Illinois', 'https://champaign.org/friendshop', [103], 'Small (Mass Market) Paperbacks'],
  [
    'Thrift Out, Arkansas · December 2026 · Check size',
    'https://thriftout.org/pricing/',
    [
      1454, 1455, 1501, 1503, 1504, 1505, 1506, 1507, 1509, 1510, 1513, 1514, 1515, 1516, 1517, 1520, 1545,
      1546, 1601, 1602, 1603, 1604, 1605, 1606, 1607, 1608, 1609, 1610, 1611, 1612, 1613, 1614, 1615, 1616,
      1617, 1618, 1619, 1620, 1621, 1622, 1623, 1624, 1625, 1626, 1627, 1628, 1629, 1630, 1631, 1632, 1634,
      1639, 1682, 1683, 1684, 1685, 1691, 1692, 1693, 1699, 1700, 1801, 1802, 1803, 1804, 1806, 1807, 1808,
      1809, 1810, 1811, 1812, 1813, 1814, 1815, 1816, 1817, 1821, 1822, 1823, 1824, 1825, 1826, 1827, 1828,
      1829, 1830, 1831, 1832, 1833, 1835, 1836, 1837, 1839,
    ],
  ],
  [
    'AAUW Buffalo, New York · May 2026 sale · PDF',
    buffaloSale,
    [
      'DVX-00286', 'DVX-00287', 101, 102, 103, 104, 119, 120, 161, 162, 163, 164, 165, 166, 171, 175, 176,
      177, 178, 179, 180, 181, 188, 1901, 1902, 1903, 1904, 1905, 1906, 1907, 1908, 1909, 1910, 1911, 1912,
      1913, 1914, 1915, 1916, 1917, 1918, 1919, 1920, 1921, 1922, 1923, 1924, 1925, 1926, 1927, 1928, 1929,
      1930, 1931, 1932, 1933, 1937, 1938, 1939, 1940,
    ],
  ],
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
      'DVX-00287',
      101,
      102,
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
      1402, 1405, 1409, 1421, 1441, 1442, 1443, 1444, 1445, 1446, 1447, 1448, 1449, 1450, 1481, 1482,
      1483, 1484, 1485, 1486, 1490, 1491, 1492,
    ],
  ],
];
// Static section names only. A browser without text fragments opens the full list.
const storeSections = [
  // Only women's items covered by the undated schedule. Link to the applicable line
  // so donors can check distinctions such as garment length, material and set size.
  [
    'Echo Boutique, PA · Women’s items · Undated',
    echoBoutique,
    {
      'Camisole/bra': [1408],
      Jeans: [1421],
      'Pants /leather': [1430],
      Leggings: [1434],
      'Dress (short/long)': [1441, 1444, 1446],
      'Party dress': [1453],
      'Skirt (short or long/leather)': [1458, 1459, 1460],
      "pj's-2 piece": [1475],
      nightgown: [1478],
      Robe: [1479],
      'Sweaters/long': [1481, 1500],
      cashmere: [1487],
      'Vests (outerwear/other)': [1494],
      'Ponchos/Shawls': [1498, 1792],
      Coats: [1501, 1503],
      'Blazer/jacket': [1525],
      'Boots (non-leather/leather)': [1653],
      Slippers: [1674],
      'Bags/Purse': [1701, 1702, 1707],
      'Hat (fancy/knit)': [1743],
      Headband: [1755],
      'Belts (leather/other)': [1781],
      'Scarf (knit/other)': [1787, 1788],
    },
  ],
  [
    'Somerset Public Library, Massachusetts',
    'https://www.somersetpubliclibrary.org/friends-of-spl',
    {
      'Adult & Teen Books': [101, 102, 119, 'DVX-00287'],
      'Sm. Paperbacks': [103],
      'Lg. Paperbacks': ['DVX-00286'],
      'DVD Boxed sets': [193],
      'Blu-Rays': [183],
      'Audio Books': [175],
      DVDs: [171, 181, 188],
      Puzzles: [1921, 1922, 1923],
    },
  ],
  [
    'West Caldwell Public Library, New Jersey',
    'https://wcplnj.org/book-sale-donations/',
    {
      Hardcover: [101, 'DVX-00287'],
      Softcover: [102],
      'Media (CDs/DVDs)': [164, 165, 166, 171, 181, 188],
      Puzzles: [1921, 1922, 1923],
    },
  ],
  [
    'Bahlow Bookstore, Illinois',
    'https://www.chathamlib.org/cafe-bookstore',
    {
      'Adult Fiction': [101, 102],
      'Comics/Graphic Novels': [117],
      Cookbooks: [134],
      'Board Games': [1906, 1907, 1908, 1909, 1910, 1912, 1913, 1915, 1916, 1917, 1918, 1919, 1920],
      Puzzles: [1921, 1922, 1923],
      'Music CDs': [164, 165, 166],
      'DVDs & Blurays': [171, 181, 183, 188],
      'Audiobook CDs': [175],
    },
  ],
  [
    'Friends of Joliet Public Library, Illinois',
    'https://jolietlibrary.org/friends/',
    {
      '2026 Friends price list': ['DVX-00287', 101, 119, 120, 164, 165, 166, 171, 175, 181, 183, 188],
    },
  ],
  [
    'Friends of Lebanon Public Library, Oregon',
    'https://www.lebanonlibraryfriends.org/bookstore',
    {
      'Adult Hardcover Books': ['DVX-00287', 101],
      'Adult Trade Paperbacks': ['DVX-00286'],
      'Young Adult Books': [119],
      'Junior Chapter Books': [120],
      Audiobooks: [175],
      'Blu-ray': [183],
      // Lebanon lists movies and music per disc. Keep series and boxed sets out.
      DVDs: [171, 181, 188],
      CDs: [164, 165, 166],
    },
  ],
  [
    'St. Augustine’s, Hawaiʻi',
    'https://www.staugustineskohala.com/household-items.html',
    {
      'Laptop computers': [1],
      Printers: [19],
      Radios: [48],
      'Extension cords': [698],
      Irons: [974],
      Clocks: [1173],
      Lamps: [1101, 1102, 1103, 1112],
      Fans: [984, 985, 986, 987],
      'Space heaters': [990],
      'DVD players': ['DVX-00165'],
      'Tennis rackets': [421],
      'Golf clubs': [436, 437, 438],
      'Baseball bats': [427],
      'Swim fins': [473],
      Bicycles: [581, 'DVX-00221'],
      'Picture frame': [1176],
      Wheelchair: ['DVX-00124'],
      'Blood pressure': ['DVX-00116'],
      'Knitting yarn': [326],
      'Embroidery hoops': [327],
      'Embroidery thread': [309],
      Thread: [308, 310],
      'Walker with wheels': ['DVX-00122'],
      'Walker without wheels': ['DVX-00121'],
    },
  ],
  [
    'CROSS Ministries, Iowa',
    'https://crossministriesosceola.com/cross-thrift-store',
    {
      Bedding: [1201, 1202, 1203, 1204, 1217],
      'Cloth Napkins': [1283],
      'Kitchen & Tea Towels': [1236, 1237, 1238],
      'Hot Pads': [1293],
      'Hand Towels': [1222],
      'Wash cloth': [1223],
      'Beach Towel': [1225],
      'Shower Curtain': [1229],
      'Standard Curtains': [1261],
      Sheer: [1263],
      'Black Out': [1264],
      Valence: [1267],
      'Tie Backs': [1277],
      'Golf Clubs': [436, 437, 438],
      'Golf Bags': ['DVX-00243'],
      'Bag Chairs': [518],
      Grill: ['DVX-00320', 'DVX-00321'],
      Earrings: [1778, 1779, 1780],
      Necklaces: [1761],
      Bracelets: [1770],
      'Pins and Brooches': [1768, 1769],
      Watches: [2006],
      'Hair Clips': [1759],
      Placemats: [898, 1285],
      'Shower Curtain Liner': [1230],
      'Pillow Case': [1205, 1206],
      Backpack: [1721, 1724, 1725, 1729],
      Purse: [1701, 1702, 1707],
    },
  ],
  [
    'Goodwill, Southern Piedmont',
    'https://goodwillsp.org/shop/price-list/',
    {
      Shoes: [
        1620, 1621, 1622, 1623, 1624, 1625, 1626, 1627, 1628, 1629, 1630, 1631, 1632, 1634, 1639, 1685, 1689,
        1691, 1699, 1700,
      ],
      Activewear: [1561, 1562, 1563, 1571, 1573, 1575, 1578, 1437],
      Belts: [1781, 1782, 1783, 1784],
      Gloves: [1795, 1796],
      Handbags: [1701, 1702, 1704, 1705, 1706, 1707, 1709, 1717, 1718, 1719],
      Hats: [1741, 1742, 1743, 1744, 1745],
      Blazers: [1525],
      Jeans: [1422, 1423, 1424, 1425, 1426, 1427],
      Shorts: [1438, 1439, 1440],
      Skirts: [1458, 1459, 1460],
      'Formal Dresses': [1454, 1455],
      Coats: [1501, 1503, 1504, 1505, 1506, 1507, 1509, 1510, 1512, 1513, 1514, 1515, 1516, 1517, 1520],
      Sleepwear: [1475, 1476, 1477, 1478, 1479, 1231],
      Infants: [
        1801, 1802, 1803, 1804, 1805, 1806, 1807, 1808, 1809, 1810, 1811, 1812, 1813, 1814, 1815, 1816, 1817,
      ],
      Children: [
        1821, 1822, 1823, 1824, 1825, 1826, 1827, 1828, 1829, 1830, 1831, 1832, 1833, 1834, 1835, 1836,
      ],
      Bedding: [1205, 1207, 1211, 1212, 1209],
      'Bath Towel': [1221],
      Apron: [1291],
      Napkin: [1283],
      Cups: [846, 858, 859, 860],
      Plates: [801, 802, 803, 804, 812, 813, 814, 815, 816, 818, 819],
      Stemware: [848, 849, 850, 851, 852, 853, 854, 855],
      Utensils: [
        821, 822, 823, 824, 825, 826, 827, 828, 829, 830, 831, 832, 833, 834, 835, 836, 837, 838, 839,
      ],
      Cassette: [168, 169],
      'Couch Cover': [1288],
      Valance: [1267],
      Swimwear: [2003],
      Ties: [2002],
      Scarves: [1787, 1788, 1789],
      Shirts: [1403, 1404, 1406, 1410, 1411, 1412, 1413, 1414, 1415, 1416, 1417, 1418, 1419, 1420],
      Pants: [1428, 1429, 1430, 1431, 1432, 1433, 1435, 1436],
      Dresses: [1451, 1452, 1453, 1480],
      Jackets: [1502, 1508, 1521, 1524],
      Sweaters: [1487, 1488, 1489, 1495, 1500],
      Bra: [1461],
      Slips: [1468, 1469],
      'Sleeping Bags': [507],
      'Hand Towel': [1222, 1223],
      'Bath Mat': [1227],
      'Shower Curtains': [1229],
      Placemat: [898, 1285],
      Tablecloth: [1281],
      Bowls: [805, 806, 807, 808, 809],
      Record: [161, 162],
      VHS: [187],
      CD: [164, 165, 166],
      DVD: [171, 181, 188],
      Media: [
        101, 102, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 119, 120, 121,
        122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141,
        142, 145, 146, 147, 148, 149, 159,
      ],
      Sheets: [1201, 1202, 1203],
    },
  ],
  [
    'Hope Village, Mississippi',
    'https://www.hopevillagems.org/how-can-you-help/thrift-store-2/',
    {
      Suspenders: [1800],
      'Sports Bras': [1462],
      Ties: [2002],
      Hoodies: [1491],
      Suits: [2001],
      Coats: [1520],
      Skirts: [1458, 1459, 1460],
    },
  ],
  [
    'St. Augustine’s, Hawaiʻi',
    'https://www.staugustineskohala.com/adult-clothing--shoes.html',
    {
      'Aloha shirts': [1413],
      'Rubber slippers': [1661],
      'Work boots': [1646],
    },
  ],
  [
    'Missions Thrift, North Carolina',
    'https://missionsthriftnc.com/shop',
    {
      Backpacks: [1721, 1724, 1725, 1729, 1886],
      Handbags: [1701, 1702, 1707],
      'Ankle Boots': [1641],
      'Flip Flops': [1661],
      Totes: [1703],
      Ties: [2002],
      'Flat Open Toed Sandals': [1667],
      'Sandals w/ Heels': [1668],
    },
  ],
  [
    'St. Augustine’s, Hawaiʻi',
    'https://www.staugustineskohala.com/childrens-clothing.html',
    {
      'Stuffed animals': [1947],
    },
  ],
  [
    'Goodwill, Eastern North Carolina',
    'https://www.gienc.org/price-list',
    {
      Vests: [1494],
      Bedspread: [1211],
      Records: [161, 162],
      Slacks: [1430, 1433],
      Belts: [1781, 1782, 1783, 1784],
    },
  ],
];
for (const [name, url, sections] of storeSections) {
  for (const [term, ids] of Object.entries(sections)) priceLists.push([name, url, ids, term]);
}
// Changing stock is a lookup aid. No listing price or inferred sale is stored here.
const craftShop = 'https://helloarthatchery.com/products/';
const maternityShop = 'https://mommystradingpost.com/collections/maternity-clothing';
const inventories = [
  [
    'Mommy’s Trading Post · CA',
    maternityShop,
    ['DVX-00469', 'DVX-00470', 'DVX-00474', 'DVX-00479', 'DVX-00486', 'DVX-00488', 'DVX-00497']
      .filter(id => specialtyClothes.has(id)),
    'Look for the same garment in the maternity section. Skip bundles and new stock.',
  ],
  [
    'Hello Art Hatchery · Circular knitting needles',
    craftShop + 'boye-aluminum-circular-knitting-needles-1',
    [322], 'Compare one connected pair. Match the needle size and total length, including the cord.',
  ],
  [
    'Hello Art Hatchery · Aluminum crochet hook',
    craftShop + 'boye-aluminum-crochet-hook-c-4-25-mm',
    [323], 'Compare one hook. Match the size in millimeters and check the tip for snags.',
  ],
  [
    'Hello Art Hatchery · Embroidery hoop',
    craftShop + '5-5-red-embroidery-hoop',
    [327], 'Match the diameter and material. Check that both rings fit snugly together.',
  ],
  [
    'Hello Art Hatchery · Aida cloth',
    craftShop + '22-ct-charles-craft-aida-pack-12x18',
    [328], 'Match the stitch count per inch and the dimensions of one usable piece. Skip opened packs with unknown yardage.',
  ],
  [
    'Hello Art Hatchery · Wood palette',
    craftShop + 'wood-artist-palette',
    [348], 'Compare one palette of similar size and wear. Skip sets that include paints or brushes.',
  ],
  [
    'GoodSpeed Cycles, Illinois',
    'https://www.goodspeedcycles.com/product-list/bikes-1000/pre-owned-bikes-1938/',
    [581, 583, 'DVX-00221'], 'Look for the model year. Some prices include future tune-ups.',
  ],
  [
    'Shenandoah Bicycle Company',
    'https://www.shenandoahbicycle.com/bikes/used-and-consignment-bikes',
    [581, 583, 585, 'DVX-00221'], 'Check for a shop warranty and included parts. The listing may omit the year.',
  ],
  [
    'Wheel & Sprocket',
    'https://www.wheelandsprocket.com/product-list/bikes-1907/used-bikes-2170/',
    [581, 582, 583], 'Check frame size and mechanic notes. A new chain or tires can affect the price.',
  ],
  [
    'eRecycler · Dell P2419H',
    'https://erecycleronline.com/product/dell-p2419h-24-ips-lcd-ultra-thin-monitor-1920x1080-hdmi-displayport-vga/',
    [7], 'This tested model includes a stand and cables. Check shipping separately.',
  ],
  [
    'UC San Diego · Dell P2417H',
    'https://surplus.ucsd.edu/Listing/Details/5769740/ComputerData-Processing-Equip',
    [7], 'The seller reports a working screen with HDMI, DisplayPort and VGA. Check whether a stand is included.',
  ],
  [
    'UC San Diego · 34-inch ultrawide',
    'https://surplus.ucsd.edu/Listing/Details/5766240/MONITOR-34-LCD-WQHD-ULTRASHARP-3440x1440-WITH-BUILT-IN-SOUNDBAR',
    [8], 'Tested working with a built-in soundbar. Compare only with a similar 3440 × 1440 display.',
  ],
  [
    'UC San Diego · Bluetooth keyboard',
    'https://surplus.ucsd.edu/Listing/Details/5766297/KEYBOARD-BLUETOOTH-WIRELESS',
    [13], 'Tested working. Check the layout and device compatibility.',
  ],
  [
    'UC San Diego · USB webcam',
    'https://surplus.ucsd.edu/Listing/Details/5757347/WEBCAM-USB-POWERED',
    [17], 'Tested working. Check the resolution before comparing.',
  ],
  [
    'UC San Diego · Wireless headphones',
    'https://surplus.ucsd.edu/Listing/Details/5772073/HEADPHONES-WIRELESS-OVER',
    [54], 'Tested working. Battery life and ear pad wear can change the comparison.',
  ],
  [
    'UC San Diego · Wireless mouse for Apple',
    'https://surplus.ucsd.edu/Listing/Details/5766353/MOUSE-WIRELESS-FOR-APPLE',
    [100], 'Tested working. This model uses two AA batteries.',
  ],
  [
    'UC San Diego · Rotating desk organizer',
    'https://surplus.ucsd.edu/Listing/Details/5711524/DESK-ORGANIZER-ROTATING-BLACK-PLASTIC',
    [256], 'Compare this plastic organizer with one of similar size and wear.',
  ],
  [
    'UC San Diego · Computer speaker set',
    'https://surplus.ucsd.edu/Listing/Details/5749906/SPEAKER-SET-USB-POWERED-FOR-PC',
    ['DVX-00191'], 'The seller checked for sound. The price covers a USB-powered set with an auxiliary input.',
  ],
  [
    'VINE, Minnesota',
    'https://vinevolunteers.org/thrift-store/store-items/',
    [
      134, 161, 164, 168, 170, 959, 1001, 1002, 1005, 1006, 1007, 1010, 1019, 1021, 1022,
      1027, 1036, 1040, 1051, 1053, 1054, 1061, 1064, 1066, 1078, 1161, 'DVX-00047',
    ],
  ],
  ['Habitat Long Island ReStore, New York', 'https://linyrestoreonline.com/collections/lighting', [1101]],
  [
    'Reuse Planet, Florida · one wood chair',
    'https://shopreuseplanet.org/showitem-54118-mission-style-wood-dining-chairs-each',
    [1083], 'Check joint stability and wear. Look for the price per chair, even if several are shown.',
  ],
];
const storesById = new Map();
for (const [id, styles] of appliances) {
  for (const preset of styles) {
    if (!preset.shop) continue;
    const [label, path] = applianceShops[preset.shop];
    if (!storesById.has(id)) storesById.set(id, []);
    storesById.get(id).push({
      name: (path ? 'Discount Appliances, Virginia' : 'The Appliance Patch, Michigan') + ' · ' + label,
      url: path ? 'https://megadiscountappliances.com/site/' + path : 'https://www.theappliancepatch.com/inventory',
      note: (path ? 'Look for used units. ' : 'Choose the matching category and look for used units. ') +
        'Skip new stock and sets. A dealer’s price may include repairs or a warranty. Check delivery separately.',
      inventory: true, shop: preset.shop,
    });
  }
}
for (const [name, url, ids, term] of priceLists) {
  for (const key of ids) {
    const id = catalogId(key);
    if (!storesById.has(id)) storesById.set(id, []);
    const perDisc =
      url === 'https://www.lebanonlibraryfriends.org/bookstore' && ['Blu-ray', 'DVDs', 'CDs'].includes(term);
    storesById.get(id).push({
      name: perDisc ? name + ' · per disc' : name,
      term,
      event: url === campusSale,
      historical: url.startsWith('https://www.staugustineskohala.com/'),
      url: term ? url + '#:~:text=' + encodeURIComponent(term) : url,
    });
  }
}
for (const [name, url, ids, note] of inventories) {
  for (const key of ids) {
    const id = catalogId(key);
    if (!storesById.has(id)) storesById.set(id, []);
    const surplus = url.startsWith('https://surplus.ucsd.edu/');
    const listing = {
      name: note ? name : name + ' · inventory', url, historical: false, inventory: true, note,
      surplus, online: surplus || url === maternityShop || url.startsWith('https://erecycleronline.com/') || url.startsWith(craftShop),
    };
    if (note) storesById.get(id).unshift(listing);
    else storesById.get(id).push(listing);
  }
}
const shopItems = new Set();
const shopCounts = new Map();
for (const [id, links] of storesById) {
  if (!links.some((s) => !s.historical && !s.event && s.url !== buffaloSale)) continue;
  const key = byId.get(id).section;
  shopItems.add(id);
  shopCounts.set(key, (shopCounts.get(key) || 0) + 1);
}
function listPriority(id) {
  const sources = storesById.get(id);
  return !sources ? 0 : sources.some((s) => !s.historical) ? 2 : 1;
}
function listLink(list) {
  return '<a href="' + esc(list.url) + '" target="_blank" rel="noreferrer">' +
    esc(list.name) + (list.historical ? ' · January 2025 list' : '') +
    (list.term && !list.url.startsWith(echoBoutique) ? ' · ' + esc(list.term) : '') + '&nbsp;↗</a>';
}
function matchingStores(id, example) {
  const styles = appliances.get(id);
  const selected = styles?.length === 1 ? styles[0] : example;
  return (storesById.get(id) || []).filter((s) => !s.shop || s.shop === selected?.shop);
}
function storeLinks(i, example) {
  const all = matchingStores(i.id, example);
  if (!example && appliances.get(i.id)?.length > 1 && storesById.has(i.id))
    return '<p>Choose a type above to check for shop asking prices. Stock changes.</p>';
  const event = all.find((s) => s.event);
  const sources = all.filter((s) => !s.event);
  let background = '';
  if (event) {
    background = '<div class="storeLinks"><strong>One-day sale · asking price</strong><br>' + listLink(event) +
      '<p>This South Carolina sale charged admission and offered items as-is. ' +
      (event.term === 'Small appliances' ? 'Several appliances shared one price. ' : '') +
      'If yours worked, favor a sale of a similar appliance that was tested.</p></div>';
    if (sources.every((s) => s.historical))
      return background + (sources.length
        ? '<details><summary>Older background</summary>' + sources.map(listLink).join('<br>') + '</details>'
        : '');
  }
  const listings = sources.filter((s) => s.note);
  const priority = (s) => s.historical ? 2 : s.url === buffaloSale ? 1 : 0;
  const links = sources.filter((s) => !s.note).sort((a, b) => priority(a) - priority(b)).map(listLink);
  if (!sources.length) return '';
  const shopGroup = listings.length > 1 && listings.every((s) => !s.online);
  const examples = listings.map((s) => {
    const label = s.surplus ? 'As-is asking price · local pickup' : s.online ? 'Online asking price' : 'Shop asking price';
    return (shopGroup ? '' : '<strong>' + label + '</strong><br>') + listLink(s) + '<p>' + esc(s.note) + '</p>';
  });
  return (
    '<div class="storeLinks">' + (shopGroup ? '<strong>Shop asking prices</strong><br>' : '') + examples.join('') +
    (links.length ? '<strong>What shops ask</strong><br>' + links.slice(0, 2).join('<br>') : '') +
    (sources.some(s => s.term === 'Maternity Tops and Pants')
      ? '<p>Use the shared row for plain maternity tops and pants. Jeans and sweaters have separate rows.</p>' : '') +
    (links.length > 2
      ? '<details><summary>More sources (' + (links.length - 2) + ')</summary>' +
        links.slice(2).join('<br>') + '</details>'
      : '') +
    (sources.some((s) => s.historical)
      ? '<p>The Hawaiʻi shop links a January 2025 schedule. Use it as older background only.</p>'
      : '') +
    (sources.some((s) => s.inventory)
      ? '<p>Stock changes. ' + (listings.length ? 'Checked Dec 26, 2026. ' : '') +
        (['DV-00161', 'DV-00164', 'DV-00168', 'DV-00170'].includes(i.id)
          ? 'VINE lists several formats together. Check the price for your format. '
          : '') +
        (listings.length ? 'Listing gone? Try the sold listings.' : 'A shop’s asking price can differ from what a buyer paid.') + '</p>'
      : '<p>Check the date, size and number of pieces. These are regional asking prices. Actual sales may differ.</p>') +
    '</div>' + background
  );
}
function brandOptions(i) {
  if (!i.brands.length) return '';
  const rows = i.brands.map((b) => '<button type="button" data-brand="' + esc(b.item_id) +
    '"><span>' + esc(b.name) + '</span><b>' + priceRange(b) + ' →</b></button>');
  return '<details class="brandOptions"><summary>Compare by brand (' + rows.length + ')</summary>' +
    '<p>Choose only a matching brand and item. Condition is unverified. These ranges may differ from local prices.</p>' +
    '<p class="caption">Middle half of reported used eBay sales · 90 days before each November 2026 check by ' +
    '<a href="https://getmustgo.com/data" target="_blank" rel="noreferrer">Mustgo ↗</a></p>' +
    rows.join('') + '</details>';
}
function cameraOptions() {
  const buttons = cameraModels
    .map((r) => '<button type="button" data-camera="' + esc(r.id) + '">' + esc(r.name) + ' →</button>');
  return '<details class="brandOptions"><summary>Compare by model (' + buttons.length + ')</summary>' +
    '<p>Match every letter and number on the camera. Use these comparisons only for a working camera.</p>' +
    buttons.join('') + '</details>';
}
function cameraSummary(report) {
  const credit = cameraIndex.attribution;
  return `<p>Listed as working · Online comparison only</p>
    <div class="priceBand"><div><small>Middle half of prices</small><b>${priceRange(report)}</b></div>
    <div><small>eBay median</small><b>${short(report.median_cents)}</b></div></div>
    <p class="caption">${report.sales_count} reported sales · ${day(report.first)} – ${day(report.last)}.
    Shipping and tax excluded.</p>
    <p class="caption">Skip this comparison for gifts before Oct 14 or after Dec 31, 2026. We can’t verify wear, returns or final payments. Local prices may differ.</p>
    <p class="caption"><a href="${esc(credit.source)}" target="_blank" rel="noreferrer">Tech Afterlife ↗</a> ·
    <a href="${esc(credit.license)}" target="_blank" rel="noreferrer">CC BY 4.0 ↗</a> ·
    <a href="methodology.html#cameras" target="_blank" rel="noreferrer">How we used the data ↗</a></p>`;
}
function exampleLink(example) {
  return '<a href="' + soldUrl(example.terms) + '" rel="noopener noreferrer" target="_blank">' +
    esc(example.terms) + ' ↗</a>';
}
function instrumentGuide(example) {
  const knownModel = example && modelsByItem.get(example.id)?.includes(example);
  const hint = knownModel ? 'Look up ' + esc(example.terms) : 'Enter the brand and model';
  return '<div class="storeLinks"><strong>Compare by condition</strong><br>' +
    '<a href="https://reverb.com/price-guide/" target="_blank" rel="noopener noreferrer">Reverb Price Guide ↗</a>' +
    '<p>' + hint + ' and choose similar wear. The range is an estimate. Look for individual sales when available.</p></div>';
}
function salesOptions(item, example) {
  if (example?.appliance)
    return '<p><a href="' + soldUrl(example.terms) + '" target="_blank" rel="noopener noreferrer">' +
      'See sold listings on eBay ↗</a></p>';
  if (example) {
    const alternate = example.alternate
      ? ' Also try ' + exampleLink({ terms: example.alternate }) + ' if the cut and fabric match.'
      : '';
    return '<p>' + (musicIds.has(item.id) ? 'eBay sold listings for ' : 'Check sold listings for ') + exampleLink(example) + alternate + '</p>';
  }
  const general = '<p><a href="' + soldSearch(item) + '" rel="noopener noreferrer" target="_blank">' +
    (musicIds.has(item.id) ? 'eBay sold listings for ' : 'Check sold listings for ') + esc(item.name) + ' ↗</a></p>';
  if (hardwareIds.has(item.id)) return general;
  const gear = gearByItem.get(item.id);
  if (gear) {
    const choices = gear.filter((g) => norm(g.terms) !== norm(item.name));
    if (choices.length) return general + '<details><summary>Find a closer match</summary>' +
      choices.map((g) => '<p>' + exampleLink(g) + '<br>' + esc(g.check) + '</p>').join('') + '</details>';
  }
  const models = modelsByItem.get(item.id);
  if (models) {
    const label = musicIds.has(item.id) ? 'Example models on eBay' : 'Check sales by model';
    return general + '<details><summary>' + label + '</summary>' +
      models.map((m) => '<p>' + exampleLink(m) + '<br>' + esc(m.check) + '</p>').join('') + '</details>';
  }
  return general + (narrowerSearch.has(item.id)
    ? '<p>Closer to yours? <a href="' + soldSearch(item, true) + '" rel="noopener noreferrer" target="_blank">' +
      esc(narrowerSearch.get(item.id)) + ' ↗</a></p>'
    : '');
}
function recallCheck(id) {
  if (gearByItem.has(id))
    return '<p class="bikeCheck"><a rel="noreferrer" target="_blank" href="https://www.cpsc.gov/Recalls">Check recalls ↗</a>' +
      ' by brand and model. We haven’t checked your item. Ask the charity what it accepts.</p>';
  const child = id === 'DVX-00221';
  if (!child && !['DV-00581', 'DV-00582', 'DV-00583', 'DV-00584', 'DV-00585', 'DV-00586'].includes(id))
    return '';
  const notices = child || id === 'DV-00581'
    ? ' See the notices for certain ' +
      '<a rel="noreferrer" target="_blank" href="https://www.cpsc.gov/Recalls/2026/Trek-Recalls-Bicycles-with-Coaster-Brakes-and-Replacement-Rear-Wheels-Due-to-Crash-Hazard">Trek and Electra coaster brakes ↗</a> and ' +
      '<a rel="noreferrer" target="_blank" href="https://www.cpsc.gov/Recalls/2024/REI-Recalls-Co-op-Cycles-REV-Childrens-Bicycles-with-Training-Wheels-Due-to-Fall-and-Injury-Hazards">REI REV training wheels ↗</a>.'
    : '';
  return '<p class="bikeCheck"><a rel="noreferrer" target="_blank" href="https://www.cpsc.gov/Recalls">Check recalls ↗</a>' +
    ' by model, year and parts. Follow any applicable repair instructions before donating.' + notices + '</p>';
}
function differentSearch(id, example) {
  const saved = booked.get(id);
  return booked.has(id) && (example?.scoped || saved?.scoped) && saved !== example;
}
function separateDraft(id, example) {
  return drafts.has(id) && differentSearch(id, example);
}
function inPeriod(item, date) {
  if (!date) return true;
  if (gpuReports.has(item.id)) return date >= graphicsIndex.attribution.checked && date <= graphicsIndex.attribution.through;
  if (cameraReports.has(item.id)) return date >= cameraIndex.attribution.updated && date <= '2026-12-31';
  if (!item.b) return true;
  const age = (Date.parse(date) - Date.parse(item.b.date_checked)) / 86400000;
  return age >= 0 && age < 90 && date <= '2026-12-31';
}
function openDetail(i, parent = null, example = null, reviewing = false) {
  const choices = comparisonChoices.get(i.id);
  const styles = appliances.get(i.id);
  if (!example && styles?.length === 1) example = styles[0];
  shown = i;
  shownExample = example;
  const b = i.b;
  const camera = cameraReports.get(i.id);
  $('kind').textContent = camera ? 'Camera · October 2026' : b ? tags[b.type][0] + ' · Used' : 'Item guide';
  const pair = b?.type === 'Jeans' || i.id === 'DV-01421';
  $('estimate').hidden = reviewing;
  $('returnEstimate').hidden = !reviewing;
  $('keep').hidden = reviewing || differentSearch(i.id, example);
  const eligible = !reviewing || inPeriod(i, $('day').value);
  $('keep').textContent = booked.has(i.id) ? 'Remove bookmark' : 'Save for later';
  $('estimate').textContent = drafts.has(i.id) && !separateDraft(i.id, example) ? 'Continue estimate →' : 'Set my estimate →';
  const stores = reviewing && !example && styles?.length > 1 ? '' : storeLinks(i, example);
  const gpu = gpuReports.get(i.id);
  if (gpu) {
    $('kind').textContent = 'GPU · Dec 2026';
    const draft = drafts.get(i.id);
    gpuDetail(i, gpu, reviewing ? $('day').value : draft?.date || '', reviewing ? $('condition').value : draft?.grade);
  } else $('detailContent').innerHTML = `
    ${parent ? '<button class="back" id="returnToType">← Back to ' + esc(parent.name) + '</button>' : ''}
    <div class="detailTitle">${icon(i)}<h2 id="detailName" tabindex="-1">${esc(i.name)}</h2></div>
    ${recallCheck(i.id)}
    ${reviewing ? '' : brandOptions(i) + applianceChoice(i, example) + comparisonPicker(i.id, example)}
    ${reviewing && example ? '<strong>' + esc(example.terms) + '</strong>' : ''}
    ${!reviewing && hasModelPicker(i.id) ? cameraOptions() : ''}
    ${camera && eligible ? cameraSummary(camera) : ''}
    ${!eligible ? '<p class="note">This comparison doesn’t cover your donation date. Look for a sale closer to it.</p>' :
      b
        ? `<div class="priceBand"><div><small>Middle half of sales</small><b>${priceRange(b)}</b></div><div><small>eBay median</small><b>${short(b.median_cents)}</b></div></div>
    <p class="caption">${b.sales_count} reported eBay sales · 90 days before ${day(b.date_checked)} · <a href="https://getmustgo.com/data" target="_blank" rel="noreferrer">Mustgo ↗</a></p>
    <p class="caption">Condition and shipping are unverified. Use this range for comparison only.</p>`
        : choices || stores || i.brands.length || example || musicIds.has(i.id) || camera || hasModelPicker(i.id)
          ? ''
          : '<p class="note">No resale prices here yet. You can save this item and come back to it.</p>'
    }
    ${musicIds.has(i.id) ? instrumentGuide(example) : ''}
    ${example ? '' : stores}
    <h3>What to compare</h3>
    <p>${camera ? 'Check the lens, zoom, flash and screen. Match wear and included batteries, charger and accessories. Skip bundles or cameras sold for parts.' : esc(example?.check || tip(i))}</p>
    ${i.id === 'DV-01956' && example ? '<p><a href="https://www.lego.com/en-us/service/building-instructions" target="_blank" rel="noopener noreferrer">Check the LEGO instructions ↗</a></p>' : ''}
    ${['Sony PSP 1000', 'Sony PSP 2000'].includes(example?.terms)
      ? '<p class="caption">We removed a report with possible imports. Check the region and working condition of each sale.</p>' : ''}
    ${example?.report ? systemLinks(example) : salesOptions(i, example)}
    ${specialtyClothes.has(i.id) ? '<p class="caption">Check that Used and Sold are selected. Skip new pieces and mixed lots.</p>' : ''}
    ${choices && !example?.report ? '<p class="caption">On eBay, check that Used and Sold are still selected. Match the date of your gift. Shipping may be extra and accepted offers can be lower.</p>' : ''}
    ${modelsByItem.has(i.id) && !hardwareIds.has(i.id) && !musicIds.has(i.id) ? '<p class="caption">Compare buyer payments. Trade-in offers can change after inspection.</p>' : ''}
    ${choices ? '' : styles ? '<p>Favor a similar local sale near your donation date. Check what the buyer paid.</p>' :
      '<p>Match the quantity and wear near your donation date. Check shipping separately. A seller may have accepted a lower offer.</p>'}
    ${choices && example && stores ? '<p class="caption">These shops list the general category. Check whether the same model or edition is included.</p>' : ''}
    ${example ? stores : ''}
    ${b && eligible ? `<details><summary>Can I use the eBay median?</summary><p>Use it as a cross-check. We don’t apply a flat discount. We can’t verify condition, shipping or location for each sale. Give more weight to a closer match in model and wear, even outside this range.</p></details>` : ''}
    <details><summary>What if I have no other prices?</summary><p>Start with what you remember similar items costing at a local thrift shop. Would a buyer pay more or less for yours because of its condition or what’s included? Jot down what you remember and why you chose your amount. If you’re unsure, leave the value blank and save a draft in this tab.</p></details>
    ${choices ? comparisonAdvice(i.id) : styles
      ? '<details><summary>How do I choose between prices?</summary><p>A local buyer picked up a used machine like yours. A dealer offers the same model with delivery and a warranty. If you donated just the machine, give the local sale more weight.</p></details>'
      : `<details><summary>How do I choose between prices?</summary><p>One close sale can be a starting point. With several equally good matches, start in the middle. Favor a closer match whether it’s higher or lower.</p><p><b>Fictional example</b> · ${pair ? 'A pair like yours sold for $14. A more worn pair has a $9 shop tag. We’d start at $14 because the wear matches and a buyer paid that price.' : 'A buyer paid $8 for a toaster matching the donated one. A newer toaster has a $12 tag. We’d start at $8 because the model and wear match and someone paid that price.'}</p></details>`}`;
  $('detailContent').append($('feedbackTemplate').content.cloneNode(true));
  $('feedbackId').textContent = i.id;
  if ($('matchType')) $('matchType').onchange = (event) => {
    openDetail(i, parent, choices.options[event.target.value] || null);
    $('matchType').focus({ preventScroll: true });
  };
  for (const button of $('detailContent').querySelectorAll('[data-style]')) {
    button.onclick = () => {
      openDetail(i, parent, styles[button.dataset.style]);
      $('detailContent').querySelector('[data-style][aria-pressed="true"]').focus({ preventScroll: true });
    };
  }
  for (const button of $('detailContent').querySelectorAll('[data-brand]')) {
    button.onclick = () => openDetail(byId.get(button.dataset.brand), i);
  }
  for (const button of $('detailContent').querySelectorAll('[data-camera]')) {
    button.onclick = () => openDetail(byId.get(button.dataset.camera), i);
  }
  if (parent) $('returnToType').onclick = () => {
    openDetail(parent);
    $('detailContent').querySelector('.brandOptions').open = true;
    const buttons = $('detailContent').querySelectorAll('[data-brand], [data-camera]');
    [...buttons].find((el) => (el.dataset.brand || el.dataset.camera) === i.id).focus();
  };
  if (!$('detail').open) $('detail').showModal();
  else $('detailName').focus({ preventScroll: true });
  $('detail').scrollTop = $('detailContent').scrollTop = 0;
}
// Optional examples are fixed search terms. Never send the donor’s query or form fields.
const narrowerSearch = new Map([
  ['DVX-00394', '34 oz glass French press'],
  ['DVX-00395', '2 quart stainless whistling kettle'],
  ['DVX-00399', '6 cup aluminum moka pot'],
  ['DVX-00409', '5 quart salad spinner with basket'],
  ['DVX-00410', '2 cup glass measuring cup'],
  ['DVX-00412', '6 piece kitchen knife set with block'],
  ['DVX-00424', 'single quart wide mouth canning jar'],
  ['DVX-00437', 'ceramic salt and pepper shaker pair'],
  ['DVX-00438', '16 piece stoneware dinnerware set service for 4'],
  ['DVX-00444', '12 inch electric skillet with lid and probe'],
  [7, 'Dell P2417H 24 inch monitor'],
  [8, '34 inch 3440x1440 ultrawide monitor'],
  [13, 'Bluetooth keyboard'],
  [17, 'USB webcam'],
  [54, 'wireless over ear headphones'],
  [100, 'Apple wireless mouse AA'],
  [256, 'rotating plastic desk organizer'],
  ['DVX-00191', 'USB powered computer speaker set'],
  [901, '2 slice toaster'],
  [906, 'single serve pod coffee maker'],
  [941, '3.2 cu ft mini fridge'],
  [956, '700 watt countertop microwave'],
  [979, 'bagless upright vacuum cleaner'],
  [907, '12 cup drip coffee maker glass carafe'],
  [913, '500 watt countertop blender with pitcher'],
  [917, '4 quart manual slow cooker'],
  [721, '2 quart stainless saucepan with lid'],
  [704, '10 inch cast iron skillet'],
  [792, '3 quart stainless mixing bowl'],
  [1208, 'queen polyester comforter'],
  [1101, 'table lamp with shade'],
  [1083, 'single wood dining chair'],
].map(([key, terms]) => [catalogId(key), terms]));
function soldSearch(item, narrow = false) {
  return soldUrl((narrow && narrowerSearch.get(item.id)) || item.name);
}
function soldUrl(terms) {
  const link = new URL('https://www.ebay.com/sch/i.html');
  link.searchParams.set('_nkw', terms);
  for (const flag of ['LH_Sold', 'LH_Complete']) link.searchParams.set(flag, '1');
  link.searchParams.set('LH_ItemCondition', '3000');
  return esc(link.href);
}
$('dismiss').onclick = $('returnEstimate').onclick = () => $('detail').close();
$('reviewPrices').onclick = () => {
  if (!current || demo) return;
  $('reviewPrices').focus({ preventScroll: true });
  openDetail(current, null, currentExample, true);
};
$('keep').onclick = () => {
  toggle(shown.id, shownExample);
  $('detail').close();
};
$('estimate').onclick = () => {
  $('detail').close();
  start(shown, false, -1, shownExample);
};
for (const container of ['start', 'saved'])
  $(container).addEventListener('click', (e) => {
    const mark = e.target.closest('[data-mark]'),
      op = e.target.closest('[data-open]');
    if (!mark && !op) return;
    const id = mark ? mark.dataset.mark : op.dataset.open;
    const preset = container === 'start' ? examplesByQuery.get(norm($('q').value)) : booked.get(id);
    const example = preset?.id === id ? preset : null;
    if (mark) toggle(id, example);
    else {
      backFocus = op;
      openDetail(byId.get(id), null, example);
    }
  });
let current = null,
  currentExample = null,
  demo = false,
  edit = -1,
  entries = [],
  dirty = false,
  unsaved = false,
  brand = null;
const sources = ['I bought it used', 'Similar item sold', 'Shop price tag', 'Online asking price'];
function show(id) {
  if ($('sharedNotice')) $('sharedNotice').hidden = true;
  for (const k of ['start', 'item', 'record']) $(k).hidden = k !== id;
  window.scrollTo(0, 0);
}
function reset() {
  if (dirty && !demo && !confirm('Discard this unfinished item? Your list will stay here.')) return false;
  dirty = false;
  current = null;
  currentExample = null;
  demo = false;
  edit = -1;
  $('form').reset();
  $('guidance').textContent = $('middle').textContent = $('inspect').textContent = '';
  $('goToAmount').hidden = $('saleMath').hidden = true;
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
  $('savedSearch').textContent = '';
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
function start(item, practice = false, idx = -1, example = null) {
  if (!$('start').hidden) lastScroll = scrollY;
  if (!reset()) return;
  const old = idx >= 0 ? entries[idx] : practice || separateDraft(item.id, example) ? null : drafts.get(item.id);
  current = item;
  currentExample = practice ? null : idx >= 0 ? old.searchPreset :
    example?.scoped || booked.get(item.id)?.scoped ? example : booked.get(item.id) || example;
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
  $('savedSearch').textContent = currentExample ? 'Comparison search · ' + currentExample.terms : '';
  $('savedSearch').hidden = !currentExample;
  $('demoLabel').hidden = !demo;
  $('reviewPrices').hidden = demo;
  $('back').textContent = '← Find another item';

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
  $('sameMatch').checked = false;
  const box = document.createElement('div');
  box.className = 'entry';
  box.innerHTML =
    '<label>Price<div class="cash"><input class="price" inputmode="decimal" maxlength="10" placeholder="Price" required></div></label><label>Source<select class="kind" required><option value="">Choose</option>' +
    sources.map((s, k) => '<option value="' + k + '">' + s + '</option>').join('') +
    '</select></label><label class="date">Price date<input type="date" class="when" required></label><label class="ref">Where and what matched<input class="reftext" maxlength="250" placeholder="Shop or receipt, condition" required></label><button type="button" class="back remove">Remove example</button>';
  // Offer only fixed links for this item. Exclude older lists and the as-is campus sale.
  const lists = matchingStores(current.id, currentExample).filter((s) => !s.historical && !s.event);
  const kind = box.querySelector('.kind');
  if (lists.length) {
    const group = document.createElement('optgroup');
    group.label = 'Shop asking prices';
    for (const list of lists) group.append(new Option(list.name, list.url));
    kind.append(group);
    const citation = document.createElement('div');
    citation.className = 'ref hint citation';
    box.querySelector('.ref').before(citation);
    const refreshList = (added) => {
      const list = lists.find((s) => s.url === kind.value);
      citation.hidden = !list;
      citation.innerHTML = list
        ? listLink(list) + (list.inventory
          ? '<br>Stock changes. Save a dated copy and describe the exact listing below.'
          : '<br>Enter the date the price applied. Keep a dated copy of the list.')
        : '';
      // Selecting a link does not establish when its prices applied or whether it was viewed.
      if (list) {
        const now = new Date();
        const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
        box.citation = { ...list, added: added || local.toISOString().slice(0, 10) };
      } else delete box.citation;
    };
    kind.oninput = () => refreshList();
    kind.value = v.citation?.url || v.source || '';
    refreshList(v.citation?.added);
  } else kind.value = v.source || '';
  for (const [cl, key] of [
    ['price', 'price'],
    ['when', 'date'],
    ['reftext', 'note'],
  ])
    box.querySelector('.' + cl).value = v[key] ?? '';
  box.querySelector('.remove').onclick = () => {
    box.remove();
    $('sameMatch').checked = false;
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
    const citation = row.citation;
    const source = citation ? (citation.online ? '3' : '2') : val('kind');
    return { price: val('price'), source, date: val('when'), note: val('reftext'), citation };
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
  $('sameMatch').checked = false;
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
// Arithmetic on the donor's own examples only. Never infer an amount or mix in a receipt.
function saleCheck(sales, date, today) {
  if (!date) return 'Add your donation date to compare these sales.';
  if (date < '2026-01-01' || date > '2026-12-31' || date > today)
    return 'Check your donation date. Use a 2026 date through today.';
  const seenNotes = new Set(), seenPrices = new Set();
  for (const s of sales) {
    if (!cents(s.price) || !s.date || !s.note)
      return 'Finish the price, date and source note for each sale to compare them.';
    const age = (Date.parse(date) - Date.parse(s.date)) / 86400000;
    if (!Number.isFinite(age) || age < 0 || age >= 90)
      return 'For this calculation, each sale must be in the 90 days ending on your donation date.';
    const note = s.note.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const price = s.date + '/' + cents(s.price);
    if (!note || seenNotes.has(note) || seenPrices.has(price))
      return 'These sales may overlap. Count each sale once. You can still enter your own estimate.';
    seenNotes.add(note);
    seenPrices.add(price);
  }
  return '';
}
function updateSaleMath(all, date) {
  const sales = all.filter((s) => s.source === '1');
  const check = $('sameMatch');
  $('middle').textContent = '';
  $('saleMath').hidden = true;
  $('goToAmount').hidden = true;
  if (demo || sales.length < 2) {
    check.checked = false;
    return;
  }
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const warning = saleCheck(sales, date, today);
  $('guidance').hidden = false;
  const question = sales.length === 2 ? 'Show the midpoint of your two sales?' : 'Show the median of your three sales?';
  $('guidance').textContent = warning || question + (sales.length < all.length ? ' Only similar sales count.' : '');
  if (warning) {
    check.checked = false;
    return;
  }
  $('saleMath').hidden = false;
  if (!check.checked) return;
  $('goToAmount').hidden = false;
  const amounts = sales.map((s) => cents(s.price)).sort((a, b) => a - b);
  const [a, b] = amounts;
  $('middle').textContent = amounts.length === 2
    ? 'Midpoint of your two sales · (' + short(a) + ' + ' + short(b) + ') ÷ 2 = ' +
      short(Math.round((a + b) / 2)) + ((a + b) % 2 ? ' (rounded to the nearest cent)' : '')
    : 'Median of your three sales · ' + amounts.map(short).join(', ') + '. The middle price is ' + short(b) + '.';
}
function update() {
  const d = $('day').value;
  $('inspect').textContent = demo
    ? 'Two slices · Works well · Light wear'
    : gpuReports.has(current?.id)
      ? inPeriod(current, d) && $('condition').value !== 'Other'
        ? 'Review prices for a working card donated on its own Dec 26–31, 2026. Choose your own estimate.'
        : 'Skip the graphics card report for this date or condition.'
    : cameraReports.has(current?.id)
      ? !inPeriod(current, d)
        ? 'Skip the camera comparison for this date. Look for sales closer to your donation.'
        : 'Choose your own estimate. Compare only working cameras donated Oct 14–Dec 31, 2026.'
    : !brand
      ? currentExample?.report ? 'Check the version and dates before choosing a value.' : 'Enter your own estimate or save a draft.'
      : !inPeriod(current, d)
        ? 'No resale comparison for this donation date.'
        : 'eBay · ' +
          priceRange(brand) +
          ' · median ' +
          short(brand.median_cents) +
          ' · Middle half of sales reported ' +
          day(brand.date_checked) +
          '. Use this as background only.';
  const all = data();
  $('draft').hidden = demo || edit >= 0 || differentSearch(current?.id, currentExample) || !!$('amount').value.trim();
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
  updateSaleMath(all, d);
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
          label: v.citation && !v.citation.inventory ? 'Price list' : ['Purchase', 'Sale', 'Shop tag', 'Listing'][v.source],
        }));
  compare(refs, val);
  $('sum').textContent = val && qty > 0 && qty < 1000 && Number.isInteger(qty) ? usd(val * qty) : '—';
}
$('form').oninput = (e) => {
  if (e.target === $('slider')) return;
  if (e.target !== $('sameMatch')) $('sameMatch').checked = false;
  e.target.setCustomValidity('');
  dirty = true;
  update();
};
$('goToAmount').onclick = () => {
  $('amount').focus();
  $('amount').scrollIntoView({ block: 'center' });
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
  if (!current || demo || edit >= 0 || differentSearch(current.id, currentExample) || $('amount').value.trim()) return;
  if (!$('qty').reportValidity()) return;
  drafts.set(current.id, {
    grade: $('condition').value,
    date: $('day').value,
    qty: $('qty').value,
    why: $('why').value.trim(),
    examples: data(),
  });
  booked.set(current.id, currentExample);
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
    searchPreset: currentExample?.scoped ? currentExample : null,
    brand,
    date: $('day').value,
    examples: data(),
    amount: $('amount').value,
    qty: Number($('qty').value),
    why: $('why').value.trim(),
  };
  if (edit < 0 && !demo && !differentSearch(current.id, currentExample)) {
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
    (x.searchPreset ? '<p class="hint">Search only · ' + esc(x.searchPreset.terms) + '</p>' : '') +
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
          (v.citation?.surplus ? 'As-is asking price · local pickup' : v.citation && !v.citation.online ? 'Listed asking price' : sources[v.source]) +
          ' · ' +
          day(v.date) +
          '<br>' +
          esc(v.note) +
          (v.citation
            ? '<br>' + listLink(v.citation) + ' · Link added ' + day(v.citation.added) +
              (print ? '<br>' + esc(v.citation.url.split('#')[0]) : '')
            : '') +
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
      [...booked.keys()]
        .map(
          (id) =>
            card(byId.get(id)) +
            (booked.get(id) ? '<p class="draftNote">Saved search · ' + esc(booked.get(id).terms) + '</p>' : '') +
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
    '<h2>My donation estimates</h2><p>DonationValues.org · ' +
    esc($('edition').textContent) +
    ' · Your values in USD</p><p>Charity ____________________ &nbsp; Receipt ____________________</p>' +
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

$('shopOnly').checked = location.hash === '#shops';
search();
if (location.hash === '#browse' || $('shopOnly').checked) {
  $('browse').open = true;
  $('browse').scrollIntoView();
}
if (location.hash === '#practice') start(byId.get('DV-00901'), true);
// Open public links only while browsing. Searches and edits never update the URL.
function openSharedItem() {
  const directory = location.hash === '#graphics' && gpuItems.length ? 'Graphics' :
    location.hash === '#cameras' && cameraModels.length ? 'Cameras' : '';
  const linked = location.hash.startsWith('#item=') && byId.get(location.hash.slice(6));
  if ($('sharedNotice')) $('sharedNotice').hidden = true;
  if (!directory && !linked) return;
  if ($('start').hidden) {
    if ($('sharedNotice')) {
      $('sharedLink').href = 'guide.html#' + (directory ? directory.toLowerCase() : 'item=' + linked.id);
      $('sharedNotice').hidden = false;
      $('sharedNotice').scrollIntoView();
    }
    return;
  }
  if (directory) {
    $('detail').close();
    selectCategory(directory);
    $('browse').scrollIntoView();
    return;
  }
  openDetail(linked);
  if (linked.brands.length || hasModelPicker(linked.id)) $('detailContent').querySelector('.brandOptions').open = true;
}
openSharedItem();
window.addEventListener('hashchange', openSharedItem);
