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
    // Keep the decimal distinct from multi-size searches like 10/25.
    .replace(/^10(?:\.25|¼)(?=[ -]+(?:inch|in) +cast[ -]iron (?:skillet|pan)$)/i, '10point25')
    .replace(/^3[.]2(?=\s*(?:cu\.?\s*ft\.?|cubic feet)\s+(?:mini fridge|compact refrigerator)$)/i, '3point2 ')
    .replace(/(\d)\s*×\s*(?=\d+ (?:glass |pyrex )?baking dish$)/i, '$1 x ')
    .replace(/^((?:corning ?ware )?[12])(?:\.5|½)(?=[ -]*(?:qt|quart)[ -]+(?:corning ?ware[ -]+)?casserole\b)/i, '$1point5')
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
  'DV-00941': 'dorm',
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
// Compare complete garment names within one audience and one product family.
// The heading can supply the noun, never a size, condition or quantity.
const labelledClothes = [
  ['adult', 'tops?', '1407', ['tank', 'tank top']],
  ['adult', 'shirts?|tops?', '1408', ['cami', 'camisole', 'camisole top']],
  ['adult', 'pants|trousers', '1435', ['capris', 'capri', 'capri pants']],
  ['adult', 'pants|trousers', '1430', ['slacks', 'dress pants', 'dress slacks']],
  ['adult', 'shorts', '1440', ['denim', 'jean', 'jeans', 'denim shorts', 'jean shorts']],
  ['adult', '(?:underwear|undergarments?|lingerie) slips?|slips?', '1468', ['full', 'full length']],
  ['adult', '(?:underwear|undergarments?|lingerie) slips?|slips?', '1469', ['half', 'waist']],
  ['kids', 'swimwear|beachwear', '1896', ['coverup', 'cover up', 'beach cover up']],
  ['baby', 'underwear|undergarments?|hosiery', '1819', ['socks']],
  ['maternity', 'pants|trousers', 'x478', ['denim', 'jeans', 'denim pants', 'denim jeans']],
  ['maternity', 'pants|trousers', 'x491', ['dress slacks', 'slacks', 'dress pants']],
  ['maternity', 'shorts', 'x484', ['denim', 'jean', 'jeans', 'denim shorts', 'jean shorts']],
  ['maternity', 'suits?|workwear', 'x493', ['pantsuit', 'pant suit', 'trouser suit']],
  ['maternity', 'undergarments?|lingerie|underwear', 'x509', ['nursing bra', 'breastfeeding bra']],
].map(([age, family, id, names]) => ({
  age, family: new RegExp('^(?:' + family + ')$'), names,
  id: (id.startsWith('x') ? 'DVX-' : 'DV-') + id.replace('x', '').padStart(5, '0'),
}));
function labelledGarment(input) {
  if (!/^[a-zA-Z’' :/-]+$/.test(input)) return;
  const [heading, ...rest] = input.split(':');
  if (!rest.length || rest.length > 2 || rest.some(part => !norm(part))) return;
  const [who, ...words] = norm(heading).split(' ');
  const age = /^(adults?|mens?|womens?|ladies)$/.test(who) ? 'adult'
    : /^(kids?|childs?|childrens?|boys?|girls?|youth)$/.test(who) ? 'kids'
    : /^(babys?|babies|infants?)$/.test(who) ? 'baby' : who;
  const styles = rest.pop().split('/').map(norm);
  if (heading.includes('/') || rest.some(part => part.includes('/'))) return;
  const family = [...words, ...rest.map(norm)].join(' ');
  return labelledClothes.find(rule => rule.age === age && rule.family.test(family)
    && styles.every(style => rule.names.includes(style)))?.id;
}
function inventoryGarment(input) {
  const labelled = labelledGarment(input);
  if (labelled) return labelled;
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
  if (type === 'capri pants') forms.push('capris');
  if (type === 'denim shorts') forms.push('jean shorts', 'jeans shorts');
  if (type === 'camisole') forms.push('cami', 'camisole top');
  if (type === 'beach cover up') forms.push('swim cover up', 'swim coverup');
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
// Body-only comparisons are deliberately separate from digital camera reports.
const golfReports = new Map();
const golfNames = new Map();
const golfItems = [];
const golfKey = label => norm(label.replaceAll('+', ' plus '));
if (typeof golfIndex !== 'undefined') {
  const types = {driver: 'driver', fairway: 'fairway wood', hybrid: 'hybrid', wedge: 'wedge'};
  for (const report of golfIndex.models) {
    const {id, model, type, brand} = report;
    const name = model + ' ' + types[type];
    const item = {id, name, group: groups.SPB, brands: []};
    golfReports.set(id, report);
    golfItems.push(item);
    byId.set(id, item);
    const shortName = model.slice(brand.length + 1);
    const aliases = [model, name, brand, shortName + ' ' + types[type], brand + ' ' + types[type]];
    if (/\d/.test(shortName)) aliases.push(shortName);
    if (type === 'fairway') aliases.push(model + ' fairway', shortName + ' fairway');
    for (const key of new Set(aliases.map(golfKey))) {
      if (!golfNames.has(key)) golfNames.set(key, []);
      golfNames.get(key).push(item);
    }
  }
  golfItems.sort((a, b) => a.name.localeCompare(b.name));
  if (golfItems.length) $('category').append(new Option('Golf clubs', 'Golf'));
}
// This standalone copy is built from published fields only. Never serialize the
// dialog, a form, a search string, the current URL, or an entry from My list.
function comparisonCopy(id) {
  const item = byId.get(id);
  let report, credit, edition, giftStart, facts, context;
  let filename = 'index.json';
  const dollars = cents => '$' + (cents / 100).toFixed(2);
  const middle = r => 'Middle half of reported prices • ' + dollars(r.low_cents) + ' – ' + dollars(r.high_cents);
  if (golfReports.has(id)) {
    report = golfReports.get(id);
    credit = golfIndex.attribution;
    edition = 'golf-2026-12-27';
    giftStart = credit.published;
    facts = ['Median shop asking price before shipping • ' + dollars(report.ask_cents),
      report.listings + ' reported listings over three days. Buyer payments unknown.',
      'Model year ' + report.year + '. Complete right-handed men’s club with little wear.'];
    context = ['Shop grades vary. Very Good can include normal wear. Warranties may differ.',
      'Snapshot retrieved 2026-12-27 14:52:39 UTC. A later download that day changed 53 listing counts and four asking medians among 159 reports.',
      'Publisher file SHA-256 • ' + credit.export_sha256];
  } else if (filmReports.has(id)) {
    report = filmReports.get(id);
    credit = filmIndex.attribution;
    edition = filmIndex.edition;
    giftStart = credit.published;
    facts = ['Camera body only, without lens or extras.', middle(report),
      report.sales_count + ' reported eBay sales before shipping • ' + report.first + ' to ' + report.last];
    context = ['The endpoints do not indicate condition grades.'];
  } else if (gpuReports.has(id)) {
    report = gpuReports.get(id);
    credit = graphicsIndex.attribution;
    edition = credit.edition;
    giftStart = credit.checked;
    facts = ['Median U.S. eBay price including shipping • ' + dollars(report.median_cents),
      report.reports + ' reported sales over 14 days ending ' + credit.reported,
      'One working air-cooled desktop card sold separately.'];
    context = [credit.origin + ' • ' + report.source];
    if (report.broader) context.push(credit.other + ' • ' + report.broader,
      report.diverges ? 'A broader weekly figure was over 20% lower.' : 'Broader weekly comparison available.',
      credit.other_changes);
  } else if (cameraReports.has(id)) {
    report = cameraReports.get(id);
    credit = cameraIndex.attribution;
    edition = cameraIndex.edition;
    giftStart = credit.updated;
    facts = ['Median eBay price before shipping and tax • ' + dollars(report.median_cents), middle(report),
      report.sales_count + ' reported sales • ' + report.first + ' to ' + report.last];
    context = ['Match the working model, lens, battery and included accessories.'];
  } else if (item?.b) {
    report = credit = item.b;
    edition = report.edition;
    filename = 'items.json';
    giftStart = report.date_checked;
    facts = ['Median eBay price • ' + dollars(report.median_cents), middle(report),
      report.sales_count + ' reported sales in the 90 days before ' + report.date_checked + '. Shipping unknown.'];
    context = ['The report may include different styles, sizes and levels of wear.'];
  } else return null;
  const path = 'https://donationvalues.org/data/' + edition + '/';
  return [
    'MARKET COMPARISON ONLY • ' + item.name,
    'This report does not establish the value of your donation or the amount you can claim.',
    'DonationValues.org • ' + edition + ' • ' + id,
    'Guide window for gifts • ' + giftStart + ' through 2026-12-31, up to the current day.',
    '', 'Published figures in USD', ...facts, '',
    credit.scope || credit.notice, ...context,
    'Keep your own evidence of condition and explain how you chose your estimate.',
    '', 'Source and reproduction',
    credit.credit + ' • ' + (credit.source || credit.url),
    'CC BY 4.0 • ' + credit.license, credit.changes,
    'Dated data • ' + path + filename,
    'Source record • ' + path + (item.b ? 'manifest.json' : 'permission.json'),
    'DonationValues.org reformatted this comparison. No endorsement implied.', '',
  ].join('\n');
}

function offerComparisonCopy(container, id) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'back';
  button.dataset.comparisonCopy = id;
  button.textContent = 'Download source note (.txt)';
  button.onclick = () => {
    const text = comparisonCopy(id);
    if (!text) return;
    const link = document.createElement('a');
    link.download = 'Market-source-2026-' + id + '.txt';
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  container.append(button);
}

function golfDetail(item, report, date, grade) {
  const credit = golfIndex.attribution;
  const link = (url, text) => '<a href="' + esc(url) + '" target="_blank" rel="noreferrer">' + text + ' ↗</a>';
  const blocked = comparisonBlock(item, date, grade);
  const windowEnd = localDay() < credit.through ? localDay() : credit.through;
  const when = date ? 'on ' + day(date) : windowEnd === credit.published ? 'on Dec 27, 2026' :
    'between Dec 27 and ' + day(windowEnd);
  $('detailContent').innerHTML = [
    '<div class="detailTitle">' + icon(item) + '<h2 id="detailName" tabindex="-1">' + esc(item.name) + '</h2></div>',
    '<p>Model year ' + report.year + ' · Single club. Check the markings on the head, loft and shaft.</p>',
    '<p>' + '<a href="' + soldSearch(item) + '" target="_blank" rel="noreferrer">Check sold listings on eBay ↗</a>' + ' · Favor a close sale.</p>',
    blocked ? '<p class="note">' + esc(blocked) + '</p>' :
      '<label class="gpuCheck"><input type="checkbox" id="golfMatch" autocomplete="off">' +
      '<span>I donated a ' + report.year + ' ' + esc(item.name) + ' ' + when + '. Mine was a complete right-handed men’s club with little wear.</span></label>' +
      '<div id="golfResult" aria-live="polite"></div>',
    '<p class="caption">You choose your estimate. Keep photos of the markings and wear.</p>'
  ].join('');
  if (blocked) return;
  const box = $('golfMatch');
  box.checked = false;
  box.onchange = () => {
    $('golfResult').innerHTML = !box.checked ? '' :
      '<div class="gpuPrice"><span>Median shop asking price</span><strong>' + usd(report.ask_cents) +
      '</strong><span>Before shipping · ' + report.listings + ' reported listings</span></div>' +
      '<p>Three days of listings. Buyer payments are unknown. Shops may include warranties.</p>' +
      '<p>Shop grades of Very Good or better can include normal wear. Some listings omit handedness.</p>' +
      '<p class="caption">' + link(credit.source, credit.credit) + ' · Dec 27, 2026 at 14:52 UTC · ' +
      link(credit.license, 'CC BY 4.0') + ' · ' + link('methodology.html#golf', 'Selection and changes') + '</p>';
    if (box.checked) offerComparisonCopy($('golfResult'), item.id);
    if (box.checked) {
      const panel = $('detailContent');
      const room = panel.getBoundingClientRect();
      const available = box.closest('label').getBoundingClientRect().top - room.top;
      panel.scrollTop += Math.max(0, Math.min(available, $('golfResult').getBoundingClientRect().bottom - room.bottom));
    }
  };
}

const filmReports = new Map();
const filmNames = new Map();
const hasFilmPicker = id => id === 'DV-00026' && filmReports.size > 0;
if (typeof filmIndex !== 'undefined') {
  for (const report of filmIndex.models) {
    const { id, model } = report;
    const item = { id, name: model + ' body only', group: groups.ELB, brands: [] };
    byId.set(id, item);
    filmReports.set(id, report);
    for (const label of [model, model + ' body', item.name, model + ' film camera'])
      filmNames.set(norm(label), item);
  }
}
function filmOptions() {
  const buttons = [...filmReports.values()].map(r =>
    '<button type="button" data-camera="' + esc(r.id) + '">' + esc(r.model) + ' →</button>');
  return '<details class="brandOptions" open><summary>Compare a Nikon body</summary>' +
    '<p>Match every letter and number. These prices exclude lenses.</p>' + buttons.join('') +
    '<p>Other model or kit? Look for the same equipment in the sold listings below.</p></details>';
}
function filmDetail(item, report, date, grade, parent) {
  const credit = filmIndex.attribution;
  const inWindow = inPeriod(item, date);
  const eligible = inWindow && (!grade || grade === 'Medium' || grade === 'High');
  const link = (url, text) => '<a href="' + esc(url) + '" target="_blank" rel="noreferrer">' + text + ' ↗</a>';
  const tip = !inWindow ? 'Use this report only for gifts made Nov 26–Dec 31, 2026, through today.' :
    'Skip this report for a damaged, untested or special edition camera.';
  $('detailContent').innerHTML = [
    parent ? '<button class="back" id="returnToType">← Back to ' + esc(parent.name) + '</button>' : '',
    '<div class="detailTitle">' + icon(item) + '<h2 id="detailName" tabindex="-1">' + esc(report.model) + '</h2></div>',
    '<p>Body only · 35mm film. Check the shutter, light meter and film advance. Skip kits and collectible editions.</p>',
    eligible ? '<label class="gpuCheck"><input type="checkbox" id="filmMatch" autocomplete="off">' +
      '<span>I donated this working ' + esc(report.model) + ' without a lens or extras ' +
      (date ? 'on ' + day(date) : 'Nov 26–Dec 31, 2026') + '.</span></label>' +
      '<div id="filmResult" aria-live="polite"></div>' : '<p class="note">' + tip + '</p>',
    '<details><summary>Where in the range does mine fit?</summary><p>Look for similar wear and working parts. A recent sale of a close match can be more useful than the middle of this range. The endpoints don’t represent condition grades.</p></details>',
    '<p class="caption">You choose and support your estimate. Keep a photo of the model and note how it worked.</p>',
    salesOptions(item, null)
  ].join('');
  if (!eligible) return;
  const box = $('filmMatch');
  box.checked = false;
  box.onchange = () => {
    $('filmResult').innerHTML = !box.checked ? '' :
      '<div class="gpuPrice"><span>Middle half of U.S. eBay sales</span><strong>' + priceRange(report) +
      '</strong><span>' + report.sales_count + ' reported sales · Before shipping</span>' +
      '<span>Aug 22–Nov 20, 2026</span></div>' +
      '<p>Listed as working or tested. Accepted offers were excluded. Wear, payments and returns are unverified.</p>' +
      '<p class="caption">' + link(credit.source, 'lastroll Q4 2026') + ' · Nov 26, 2026 · ' +
      link(credit.license, 'CC BY 4.0') + ' · ' + link('methodology.html#film', 'Selection and changes') + '</p>';
    if (box.checked) offerComparisonCopy($('filmResult'), item.id);
    if (box.checked) {
      const panel = $('detailContent');
      const result = $('filmResult').getBoundingClientRect();
      const room = panel.getBoundingClientRect();
      // On small screens, keep the checkbox in reach while revealing the report.
      const available = box.closest('label').getBoundingClientRect().top - room.top;
      panel.scrollTop += Math.max(0, Math.min(available, result.bottom - room.bottom));
    }
  };
}
const cameraReports = new Map();
const cameraNames = new Map();
const hasModelPicker = id => hasFilmPicker(id) ||
  (cameraReports.size && (id === 'DV-00021' || id === 'DV-00027'));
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
  const inWindow = inPeriod(i, date);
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
    if (box.checked) offerComparisonCopy($('gpuResult'), i.id);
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
// A style is a route to an optional, broader report. Never append it to the report name.
const bagReports = brands.filter((b) => b.item === 'bag');
const bagStyle = /^(?:hand ?bags?|purses?|cross ?bodies|totes|satchels|clutches|hobos|(?:cross ?body|tote|satchel|clutch|hobo)(?: bags?| purses?| handbags?)?|shoulder bags?)$/;
function broaderBag(q) {
  for (const report of bagReports) {
    const label = norm(report.brand);
    // Capitalization alone cannot distinguish a brand from a style.
    const brand = label === 'hobo' ? 'hobo brand' : label;
    const style = q.startsWith(brand + ' ') ? q.slice(brand.length + 1)
      : q.endsWith(' ' + brand) ? q.slice(0, -brand.length - 1) : '';
    if (bagStyle.test(style) || (label === 'hobo' && /^bags?$/.test(style))) return report;
  }
}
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
// Catalog names can match prefixes. A price card needs whole words.
// Some full words describe another product (e.g. Nike Blazers or a snowboard jacket).
const otherProducts = /^(?:blazers?|snowboards?|skis?|shoe boots?|work jackets?|mini dress(?:es)?|house dress(?:es)?)$/;
const linkedQueries = new Map();
for (const id of ['DV-01402', 'DV-01429', 'DV-01434', 'DV-01481', 'DV-01491']) {
  const name = norm(byId.get(id).name);
  linkedQueries.set(name, id);
  if (!name.endsWith('s')) linkedQueries.set(name + 's', id);
}
// Fixed brand and style names from the Mustgo open data index (see methodology).
// Link only. A rolling market report never becomes a donation price.
// Fixed comparisons only. A partially specified machine never selects an exact model.
const laptopId = 'DV-00001';
const macOptions = [
  ['Air', 13, 'M1', 8, 256, 2020],
  ['Air', 13, 'M2', 8, 256, 2022],
  ['Air', 13, 'M3', 8, 256, 2024],
  ['Air', 13, 'M4', 16, 256, 2025],
  ['Air', 15, 'M2', 8, 256, 2023],
  ['Air', 15, 'M3', 8, 256, 2024],
  ['Air', 15, 'M4', 16, 256, 2025],
  ['Pro', 13, 'M1', 8, 256, 2020],
  ['Pro', 13, 'M2', 8, 256, 2022],
  ['Pro', 14, 'M1 Pro', 16, 512, 2021],
  ['Pro', 14, 'M2 Pro', 16, 512, 2023],
  ['Pro', 14, 'M3', 8, 512, 2023],
];
const macNames = new Map(), macGroups = new Map();
for (const [family, size, chip, memory, disk, year] of macOptions) {
  const id = ['mac', family, size, chip.replace(' ', ''), memory, disk].join('-').toLowerCase();
  const line = 'MacBook ' + family, group = line + ' ' + size + '″';
  const specs = memory + 'GB / ' + disk + 'GB';
  const label = chip + ' · ' + specs + ' (' + year + ')';
  const name = group + ' · ' + label;
  const terms = [line, size + ' inch', chip, memory + 'GB', disk + 'GB', year].join(' ');
  const item = { id, name, brands: [], group: { category: 'Laptop' }, mac: { group, label, terms } };
  byId.set(id, item);
  if (!macGroups.has(group)) macGroups.set(group, []);
  macGroups.get(group).push(item);
  for (const order of [size + ' ' + chip, chip + ' ' + size]) {
    const key = norm(line + ' ' + order + ' ' + specs);
    macNames.set(key, item);
    macNames.set(key + ' ' + year, item);
  }
}
function laptopMatch(q) {
  const key = q.replace(/^apple /, '').replace(/^mac book /, 'macbook ')
    .replace(/\b(13|14|15) inch\b/, '$1').replace(/\b(8|16|256|512) gb\b/g, '$1gb');
  if (macNames.has(key)) return macNames.get(key);
  if (/^macbook(?: air| pro)?(?: (?:13|14|15|16|m[1-6]|pro|max|[0-9]+gb|[0-9]+tb|20[12][0-9]))*$/.test(key))
    return byId.get(laptopId);
}
function laptopDetail(item, reviewing) {
  const title = '<div class="detailTitle">' + icon(item) + '<h2 id="detailName" tabindex="-1">' + esc(item.name) + '</h2></div>';
  const advice = '<details><summary>How do I choose a value?</summary><p>Look for sales close to your donation date. Match battery health, screen wear and the charger. Check shipping separately. Skip bundles, locked devices and offers where the accepted price is hidden.</p><p>Give the closest match the most weight. If several fit equally well, start in the middle. Keep a dated copy. You choose the amount and can leave it blank for now.</p></details>';
  if (item.mac) return title +
    '<p>Check the full chip name, memory and storage. A MacBook Pro can have a base chip or a Pro chip.</p>' +
    '<p><a target="_blank" rel="noopener noreferrer" href="' + soldUrl(item.mac.terms) + '">Compare sold listings on eBay ↗</a></p>' +
    '<p class="caption">Check that Used and Sold are selected. Results can include other models.</p>' +
    (reviewing ? '' : '<button type="button" class="back" id="otherLaptop">← Different model or unsure</button>') + advice;
  const picker = [...macGroups].map(([name, items]) =>
    '<details class="brandOptions"><summary>' + esc(name) + '</summary>' +
    items.map(x => '<button type="button" data-mac="' + x.id + '">' + esc(x.mac.label) + '</button>').join('') +
    '</details>').join('');
  return title + (reviewing ? '' :
    '<button type="button" class="back" id="manualLaptop">Other laptop or unsure →</button>' +
    '<p>Know your MacBook? Match the screen size, chip, memory and storage exactly.</p>' +
    '<p class="caption">Check About This Mac or your receipt. Leave out the serial number.</p>' + picker) +
    '<p>For any laptop, compare the same model in similar working condition. Check the battery and included accessories.</p>' + advice +
    '<details><summary>General laptop searches</summary><p>On eBay, add your exact model before comparing prices.</p>' +
    salesOptions(item, null) + storeLinks(item) + '</details>';
}

const namedStyles = [
  ["adidas-campus", "Adidas Campus 00s", "", "sneakers", true],
  ["adidas-forum", "Adidas Forum", "", "sneakers", true, ["Adidas Forums"]],
  ["adidas-stan-smith", "Adidas Stan Smith", "", "sneakers", true, ["Adidas Stan Smiths"]],
  ["adidas-superstar", "Adidas Superstar", "", "sneakers", true, ["Adidas Superstars"]],
  ["asics-gel-lyte-iii", "Asics Gel-Lyte III", "", "sneakers", true, ["Asics Gel-Lyte IIIs"]],
  ["autry-medalist", "Autry Medalist", "", "sneakers", true, ["Autry Medalists"]],
  ["birkenstock-boston", "Birkenstock Boston clogs", "", "clogs", true, ["Birkenstock Boston"]],
  ["converse-chuck-70", "Converse Chuck 70", "", "sneakers", true, ["Converse Chuck 70s"]],
  ["crocs-classic-clogs", "Crocs Classic clogs", "", "clogs", true],
  ["hoka-speedgoat", "Hoka Speedgoat", "", "sneakers", true, ["Hoka Speedgoats"]],
  ["new-balance-1906r", "New Balance 1906R", "", "sneakers", true, ["New Balance 1906Rs"]],
  ["new-balance-327", "New Balance 327", "", "sneakers", true, ["New Balance 327s"]],
  ["nike-air-max-1", "Nike Air Max 1", "", "sneakers", true, ["Nike Air Max 1s"]],
  ["nike-air-max-270", "Nike Air Max 270", "", "sneakers", true, ["Nike Air Max 270s"]],
  ["nike-killshot-2", "Nike Killshot 2", "", "sneakers", true, ["Nike Killshot 2s"]],
  ["nike-pegasus", "Nike Pegasus", "", "sneakers", true],
  ["on-cloud-5", "On Cloud 5", "", "sneakers", true, ["On Cloud 5s"]],
  ["on-cloudnova", "On Cloudnova", "", "sneakers", true, ["On Cloudnovas"]],
  ["puma-suede", "Puma Suede", "", "sneakers", true, ["Puma Suedes"]],
  ["reebok-club-c", "Reebok Club C 85", "", "sneakers", true, ["Reebok Club C 85s"]],
  ["salomon-speedcross", "Salomon Speedcross", "", "sneakers", true],
  ["tory-burch-miller-sandals", "Tory Burch Miller sandals", "", "shoes", true],
  ["vans-old-skool", "Vans Old Skool", "", "sneakers", true, ["Vans Old Skools"]],
  ["arcteryx-alpha", "Arc'teryx Alpha jacket", "arcteryx-jacket", "coat", true],
  ["arcteryx-beta", "Arc'teryx Beta jacket", "arcteryx-jacket", "coat", true],
  ["arcteryx-cerium", "Arc'teryx Cerium jacket", "arcteryx-jacket", "coat", true],
  ["arcteryx-proton", "Arc'teryx Proton jacket", "arcteryx-jacket", "coat", true],
  ["barbour-beaufort", "Barbour Beaufort jacket", "", "coat", true],
  ["barbour-bedale", "Barbour Bedale jacket", "", "coat", true],
  ["birkenstock-arizona", "Birkenstock Arizona sandals", "birkenstock-sandals", "shoes", true],
  ["canada-goose-hybridge", "Canada Goose HyBridge jacket", "canada-goose-jacket", "coat", true],
  ["carhartt-detroit-jacket", "Carhartt Detroit jacket", "carhartt-jacket", "coat", true],
  ["coach-court-bag", "Coach Court bag", "coach-bag", "bag", true],
  ["coach-tabby-bag", "Coach Tabby bag", "coach-bag", "bag", true],
  ["columbia-bugaboo", "Columbia Bugaboo jacket", "columbia-jacket", "coat", true],
  ["dr-martens-1460", "Dr. Martens 1460 boots", "dr-martens-boots", "shoes", true],
  ["dr-martens-2976", "Dr. Martens 2976 Chelsea boots", "dr-martens-boots", "shoes", true],
  ["dr-martens-jadon", "Dr. Martens Jadon boots", "dr-martens-boots", "shoes", true],
  ["frye-harness-boots", "Frye harness boots", "frye-boots", "shoes", true],
  ["j-crew-rollneck", "J.Crew Rollneck sweater", "j-crew-sweater", "sweater", true],
  ["levis-501", "Levi's 501 jeans", "levis-jeans", "jeans", true],
  ["levis-ribcage", "Levi's Ribcage jeans", "levis-jeans", "jeans", true],
  ["levis-wedgie", "Levi's Wedgie jeans", "levis-jeans", "jeans", true],
  ["lululemon-fast-and-free", "Lululemon Fast and Free leggings", "lululemon-leggings", "active", true],
  ["lululemon-hotty-hot", "Lululemon Hotty Hot shorts", "lululemon-shorts", "active", true],
  ["lululemon-wunder-train", "Lululemon Wunder Train leggings", "lululemon-leggings", "active", true],
  ["lululemon-wunder-under", "Lululemon Wunder Under leggings", "lululemon-leggings", "active", true],
  ["marmot-precip", "Marmot PreCip jacket", "marmot-jacket", "coat", true],
  ["north-face-nuptse", "North Face Nuptse jacket", "north-face-jacket", "coat", true],
  ["north-face-thermoball", "North Face ThermoBall jacket", "north-face-jacket", "coat", true],
  ["patagonia-retro-x", "Patagonia Retro-X fleece", "patagonia-fleece", "coat", true],
  ["polo-ralph-lauren-cable-knit", "Polo Ralph Lauren cable-knit sweater", "polo-ralph-lauren-sweater", "sweater", true],
  ["red-wing-iron-ranger", "Red Wing Iron Ranger boots", "red-wing-boots", "shoes", true],
  ["sorel-caribou", "Sorel Caribou boots", "sorel-boots", "shoes", true],
  ["tory-burch-fleming", "Tory Burch Fleming bag", "tory-burch-bag", "bag", true],
  ["ugg-classic-mini", "UGG Classic Mini boots", "ugg-boots", "shoes", true],
  ["ugg-classic-short", "UGG Classic Short boots", "ugg-boots", "shoes", true],
  ["ugg-neumel", "UGG Neumel boots", "ugg-boots", "shoes", true],
  ["levis-505", "Levi's 505 jeans", "levis-jeans", "jeans", false],
];
const styleTips = {
  sneakers: 'Look for a sold pair in the same size, model and edition as yours. Compare wear on the soles and how much cushioning remains.',
  clogs: 'Match the size, width, material and lining. Check heel wear and the shape of the footbed.',
  jeans: 'Match the fit number or cut, wash and size. Check the knees, hems and zipper.',
  active: 'Check the fabric, inseam and size. Match stretch, pilling and waistband wear.',
  coat: 'Check the label, version and lining. Compare wear at the cuffs, seams and zipper.',
  sweater: 'Match the fiber, knit and size. Check for pilling, stretched cuffs and holes.',
  bag: 'Match the style number, material and size. Check corners, hardware and strap wear.',
  shoes: 'Compare a pair in the same size and material. Check the soles, lining and creases.',
};
// Some model families need more than an exact name to compare two examples.
const variantTips = {
  'levis-501': 'Check the fit and wash. For Shrink-to-Fit jeans, compare the waist and inseam after washing. Check the knees and hems.',
  'coach-tabby-bag': 'Match the size, material, strap and hardware. Skip professionally restored bags if yours still showed wear.',
  'carhartt-detroit-jacket': 'Check the style code and lining. Look for similar cuff and zipper wear. Watch for factory seconds.',
  'birkenstock-arizona': 'Match the width, strap material and footbed. Compare heel wear and how deeply the footbed was molded.',
  'dr-martens-1460': 'Check the upper, sole thickness and lining. A platform boot or a lined pair can differ from the standard version.',
  'north-face-nuptse': 'Match the version on the label. Check the zipper, fabric repairs and whether the filling still puffed up evenly.',
  'lululemon-wunder-train': 'Match the rise, inseam and size. Check the waistband for stretch and the inner thighs for pilling.',
};
const stylesByName = new Map(), stylesByBrand = new Map();
for (const [key, name, parent, kind, report, aliases = []] of namedStyles) {
  const id = 'style-' + key;
  const item = { id, name, group: { category: 'Style search' }, brands: [], styleKey: key,
    styleCheck: variantTips[key] || styleTips[kind], reportLink: report };
  byId.set(id, item);
  const full = norm(name);
  const shortName = full.replace(/ (jacket|boots|sweater|jeans|fleece|leggings|shorts|sandals|bag)$/, '');
  for (const term of [full, shortName, ...aliases.map(norm)]) {
    stylesByName.set(term, item);
    if (term.startsWith('levis ')) {
      stylesByName.set(term.replace(/^levis /, 'levi '), item);
      if (/^levis 50[15]$/.test(term)) stylesByName.set(term + 's', item);
    }
    if (term.startsWith('north face ')) stylesByName.set('the ' + term, item);
    if (term.startsWith('dr martens ')) stylesByName.set(term.replace(/^dr /, 'doc '), item);
    if (term.startsWith('j crew ')) stylesByName.set(term.replace(/^j crew /, 'jcrew '), item);
  }
  if (!parent) continue;
  if (!stylesByBrand.has(parent)) stylesByBrand.set(parent, []);
  stylesByBrand.get(parent).push(item);
}
// Atom already has a final November report. Keep the original ID and dates.
stylesByBrand.get('arcteryx-jacket').push(byId.get('arcteryx-atom'));
function stylePicker(i) {
  const choices = stylesByBrand.get(i.id);
  if (!choices) return '';
  return '<label class="matchPicker">Know the style? <select id="namedStyle">' +
    '<option value="">Choose a closer match</option>' +
    choices.map(x => '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>').join('') +
    '</select></label><p class="caption">This brand report may leave out your style.</p>';
}
function styleDetail(i) {
  const report = i.reportLink ?
    `<p><a href="https://getmustgo.com/price-check/${esc(i.styleKey)}" target="_blank" rel="noopener noreferrer">See recent prices on Mustgo ↗</a></p>
    <p class="caption">Check the dates and versions in this changing report. Some of the same sales may appear on eBay.</p>` : '';
  return `<div class="detailTitle">${icon(i)}<h2 id="detailName" tabindex="-1">${esc(i.name)}</h2></div>
    <p>${esc(i.styleCheck)}</p>
    ${report}
    <p><a href="${soldSearch(i)}" target="_blank" rel="noopener noreferrer">Compare sold listings on eBay ↗</a></p>
    <p>Check Sold and choose a sale near your donation date. The link requests Good where available. Match the wear on yours.</p>
    <details><summary>Which price fits?</summary>
      <p>Skip bundles and special editions. Favor the closest match. If several sales fit equally well, start in the middle. Check shipping separately and skip offers if you can’t tell what the buyer paid.</p>
      <p>The links share the style with the other site. Your notes and estimate stay in this tab. Check photos for wear. Keep a dated copy of the sale and a note about your choice.</p>
    </details>`;
}

const brandTerms = new Map(brands.map(b => {
  const extra = b.item_id === 'levis-jeans' ? 'levi regular 34 29 mens' : '';
  const category = tags[b.type][1] + (b.type === 'Bags and backpacks' ? ' bag' : '');
  const words = text => new Set(norm(text).split(' ').flatMap(t => [t, t + 's', t + 'es', t.replace(/y$/, 'ies')]));
  const broad = [b.name, b.item_id, extra, category].join(' ');
  const item = norm(b.item).split(' ');
  const head = item.pop();
  const modifiers = new Set(item.filter(word => !words(category).has(word) && word !== head));
  return [b, { label: norm(b.brand), broad, tokens: words(broad), modifiers }];
}));
function priceMatch(b, q) {
  if (!q) return 0;
  const related = linkedQueries.get(q);
  if (related) return b.related === related ? 1 : 99;
  const { label, broad, tokens, modifiers } = brandTerms.get(b);
  const exact = matchScore(b.name, q);
  if (exact === 0 || label.replaceAll(' ', '') === q.replaceAll(' ', '')) return 0;
  // “Spade” alone is a tool. “Kate Spade” identifies the brand.
  if (modifiers.has(q) || otherProducts.test(q) || /^spades?$/.test(q)) return 99;
  if (!q.split(' ').every(t => tokens.has(t))) return 99;
  if (exact < 99) return exact;
  return matchScore(broad, q) < 99 ? 4 : 99;
}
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
// A slash may separate age groups. One side alone can suggest the wrong size.
function mixedSizes(input, q) {
  if (!input.includes('/')) return false;
  const ages = [
    /\b(?:babys?|babies|infants?)\b/, /\btoddlers?\b/,
    /\b(?:kids?|childs?|childrens?|boys?|girls?|youth)\b/,
    /\b(?:adults?|mens?|womens?|ladies|maternity)\b/,
  ];
  return ages.filter(age => age.test(q)).length > 1;
}
function guideQueries(input, q) {
  const alternatives = input.match(/^([^/]*?)([a-z]+)\/([a-z]+)([^/]*)$/i);
  if (!alternatives || /[0-9]/.test(input)) return [q];
  const [, before, a, b, after] = alternatives;
  return [q, norm(before + a + after), norm(before + b + after)];
}
// A whole product, its accessories and a phrase in reverse order can mean different things.
// Apply only to complete, short queries. Keep more specific searches independent.
function productScope(q) {
  if (/^(?:music )?(?:records? vinyl|vinyl records?|records?|vinyl)$/.test(q))
    return ['DV-00161', 'DV-00162', 'DV-00163'];
  if (/^(?:vinyl |music )?(?:lps?|lp albums?|lp records?|record albums?|vinyl albums?)$/.test(q)) return ['DV-00161'];
  if (/^(?:(?:vinyl )?45s|45(?: rpm)? (?:records?|singles?)|vinyl singles?)$/.test(q)) return ['DV-00162'];
  if (/^(?:vinyl|record|lp) box(?:ed)? sets?$/.test(q)) return ['DV-00163'];
  if (/^(?:music |audio )?cassettes?(?: tapes?)?$/.test(q)) return ['DV-00168', 'DV-00169'];
  if (/^(?:music )?cassette singles?$/.test(q)) return ['DV-00169'];
  if (/^(?:(?:lined|zip front|soft collar|fold collar) )?work jackets?$/.test(q)) return ['DV-01599'];
  if (/^(?:(?:short|long) sleeve )?(?:button (?:up|down) )?work shirts?$/.test(q)) return ['DV-01403'];
  if (/^(?:cargo work|work cargo) pants$/.test(q)) return ['DV-01428'];
  if (/^(?:industrial|work)(?: denim)? jeans$/.test(q)) return ['DV-01421'];
  if (/^guitars?$/.test(q)) return ['DV-00381', 'DV-00382', 'DV-00383'];
  if (/^keyboards?$/.test(q)) return ['DV-00013', 'DV-00077', 'DV-00399'];
  if (/^card games?$/.test(q)) return ['DV-01912'];
  if (/^mobiles?$/.test(q)) return ['DV-00012'];
  if (/^(?:lamp ?shades?|bulletin boards?|game tables?|sand (?:and )?water toys?|yo ?yos?)$/.test(q)) return [];
  return null;
}
// Keep the everyday table setting ahead of appliances, pet supplies and tools.
// A specific search still takes precedence. Other matches stay available.
const tableSearch = new Map([
  ['plate', [801, 802, 803, 804, 1872]],
  ['bowl', [806, 805, 808, 810, 1871]],
  ['fork', [821, 822, 823, 824, 1874]],
  ['spoon', [829, 830, 831, 832, 1873]],
].map(([noun, keys]) => [noun, keys.map(key => 'DV-' + String(key).padStart(5, '0'))]));
function guideRank(item, queries, exactId, scope) {
  if (scope) {
    const rank = scope.indexOf(item.id);
    if (rank >= 0) return [item, rank, 0];
    // Allow a new exact product title even if it isn't in the short list yet.
    return [item, norm(item.name) === queries[0] ? 0 : 99, 99];
  }
  // A plain suit query means a suit. Keep swimwear, sun suits and luggage separate.
  if (/^suits?$/.test(queries[0]) && item.id !== 'DV-02001') return [item, 99, 99];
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
    key = (cameraReports.has(i.id) || filmReports.has(i.id)) && $('art-camera') ? 'camera' : 'tag';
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
function card(i, example = null) {
  const specific = (example?.flatwareSet || example?.linenPair || example?.toddler || example?.hockey) && example.id === i.id;
  const title = specific ? example.label : recordingFormats.get(i.id)?.label || i.name;
  const conflict = protectSearch(i.id, example) && differentSearch(i.id, example?.id === i.id ? example : null);
  const b = i.b;
  const sources = !b && storesById.get(i.id);
  const pricedModel = filmReports.has(i.id) || cameraReports.has(i.id) || gpuReports.has(i.id);
  const club = golfReports.get(i.id);
  const action = club ? 'Asking price →' : i.id === laptopId ? 'By model · 2025 list →' : specific || i.mac ? 'Compare →' : hasModelPicker(i.id) ? 'By model →' : pricedModel ? 'View sales →' :
    $('shopOnly').checked && sources ? 'Shop links →' :
    appliances.get(i.id)?.length > 1 || (!sources && comparisonChoices.get(i.id)?.label) ? 'By type →' :
    i.brands.length ? 'By brand →' : musicIds.has(i.id) ? 'Compare →' : !sources ? 'View →' :
    sources.some(s => s.grouped) && sources.every(s => s.grouped || s.event || s.historical) ? 'Group prices →' :
    dormSales.has(i.id) ? 'Compare →' : sources.some((s) => s.event) && sources.every((s) => s.event || s.historical) ? 'May sale →' : listPriority(i.id) === 1 ? '2025 list →' : 'Shop prices →';
  return (
    '<div class="product"><button class="openItem" data-open="' +
    esc(i.id) +
    '">' +
    icon(i) +
    '<span class="prodName">' +
    esc(title) +
    (pricedModel ? '' : '<small>' +
      (club ? 'Model year ' + club.year : specific ? esc(i.name) : b ? b.sales_count + ' eBay sales' : esc(i.group.group || i.group.category || 'Your description')) +
      '</small>') +
    '</span><span class="priceText">' +
    (b ? brandAction(i) : action) +
    '</span></button><button class="mark" ' + (conflict ? 'hidden ' : '') + 'data-mark="' +
    esc(i.id) +
    '" aria-pressed="' +
    booked.has(i.id) +
    '" aria-label="Bookmark ' +
    esc(title) +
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
    ? shopItems.size + ' item types with links to asking prices. Some ranges cover several products. We skip items with only older lists or past events.'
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
  const mixed = mixedSizes($('q').value, q);
  const hoboStyle = /^hobos?(?: (?:bags?|handbags?|purses?))?$/.test(q);
  const bag = !shops && !section && !filter && broaderBag(q);
  const named = !mixed && !section && !filter && !shops && (laptopMatch(q) || stylesByName.get(q));
  const scores = named || mixed || shops || hoboStyle || bag ? [] : sorted
    .filter((b) => (!section || sectionFor(b) === section) && (!filter || b.type === filter))
    .map((b) => [b, priceMatch(b, q)])
    .filter((pair) => pair[1] < 99)
    .sort((a, b) => a[1] - b[1]);
  const prices = scores.map(([b]) => byId.get(b.item_id));
  const queries = guideQueries($('q').value, q);
  const scopeIds = productScope(q);
  const clothingId = clothingMatch(q) || inventoryGarment($('q').value);
  const example = searchExample(q);
  const generalMatch = broadQueries.get(q);
  const showGolf = filter === 'Golf' && golfItems.length;
  const canFindClubs = golfItems.length && !mixed && !section && !filter && !shops && !named;
  const clubs = canFindClubs && golfNames.get(golfKey($('q').value));
  const showCameras = filter === 'Cameras';
  const showGPUs = gpuItems.length && (filter === 'Graphics' || (!filter && !section && !shops &&
    /^(?:(?:nvidia|geforce|rtx) )?(?:graphics cards?|video cards?|gpus?|rtx|geforce|nvidia)$/.test(q)));
  const gpu = !section && !filter && !shops && gpuNames.get(gpuKey(q));
  const table = tableSearch.get(q.replace(/s$/, ''));
  const tableRank = id => table?.indexOf(id) >= 0 ? table.indexOf(id) : 5;
  const notes = named ? [named] : mixed ? [] : showGolf ? golfItems.slice() : showGPUs ? gpuItems.slice() : showCameras
    ? cameraModels
    : (q || section || shops) && !filter
      ? items
          .filter((x) => (!section || sectionFor(x) === section) && (!shops || shopItems.has(x.id)))
          // A focused query for a steam iron shouldn't also offer a steam press.
          .filter((x) => !(example?.flatwareSet || example?.everyday || example?.toddler || example?.hockey) || x.id === example.id)
          .filter((x) => !shops || !(example?.flatwareSet || example?.appliance || example?.everyday || example?.toddler) || example.id !== x.id || matchingStores(x.id, example).length)
          .map((x) => byId.get(x.id))
          .map((x) => guideRank(x, queries, example?.id || generalMatch || clothingId, scopeIds))
          .filter((x) => x[1] < 99 || x[2] < 99)
          .sort(
            (a, b) =>
              (table && tableRank(a[0].id) - tableRank(b[0].id)) ||
              a[1] - b[1] ||
              a[2] - b[2] ||
              listPriority(b[0].id) - listPriority(a[0].id) ||
              (q && (storesById.get(b[0].id)?.length || 0) - (storesById.get(a[0].id)?.length || 0)) ||
              (section ? a[0].name.localeCompare(b[0].name) : a[0].name.length - b[0].name.length),
          )
          .map((x) => x[0])
      : [];
  const camera = !section && !filter && !shops && cameraNames.get(q);
  if (!mixed && camera) notes.unshift(camera);
  const film = !section && !filter && !shops && filmNames.get(q);
  if (!mixed && film) notes.unshift(film);
  if (!mixed && gpu) notes.unshift(gpu);
  if (clubs) notes.unshift(...clubs);
  const n = prices.length;
  $('resultTitle').textContent = showGolf || clubs ? 'Golf clubs' : showGPUs ? 'Desktop graphics cards' : showCameras
    ? 'Digital cameras'
    : section || shops
    ? browseData.sections[section] || 'Shop links'
    : n
      ? filter
        ? tags[filter][0]
        : 'Used eBay prices'
      : bag
        ? 'Compare by brand'
      : mixed
        ? 'Which size group?'
      : notes.length
        ? 'Item guide'
        : filter
          ? 'No matches here'
          : 'No resale prices found';
  $('resultCount').textContent = showGolf || clubs ? (clubs || notes).length + ((clubs || notes).length === 1 ? " comparison" : " comparisons") : showCameras || showGPUs
    ? notes.length + ' models'
    : shops || section
    ? notes.length + (shops ? (notes.length === 1 ? ' item with shop links' : ' items with shop links')
      : ' item types' + (n ? ' · ' + n + ' eBay comparisons' : ''))
    : n
      ? n + ' ' + (n === 1 ? 'item' : 'items')
      : '';
  $('introNote').hidden = !n;
  $('results').innerHTML = prices.slice(0, priceLimit).map(item => card(item)).join('');
  $('load').hidden = n <= priceLimit;
  $('load').textContent = 'Show ' + Math.min(perPage, n - priceLimit) + ' more';
  $('resetBrowse').hidden = !filter && !q && !section;
  $('topLink').hidden = n < 10 && notes.length < 9;
  const nursery = /^(?:mobiles?|jumpers?|walkers?|saucers?|thermometers?)$/.test(q);
  const clarify = !section && !filter && !shops && (
    /^keyboards?$/.test(q) ? 'Computer keyboard or musical instrument?'
    : nursery ? 'If you mean a nursery item that isn’t listed here,'
    : /^card games?$/.test(q) ? 'If your game is different,'
    : '');
  const guidance = clarify
    ? clarify + ' <button type="button" class="back" id="otherMeaning">' +
      (nursery || q.startsWith('card ') ? 'add your own item' : 'Add my own item') + ' →</button>'
    : showGolf || clubs
    ? 'Shop asking prices · Dec 27, 2026. Search by brand or model. Match the club type and year.'
    : named && (named.id === laptopId || named.mac)
    ? "Compare the exact configuration or choose your own amount."
    : named
    ? 'Open this style to compare sales. Check the label, size and wear.'
    : showGPUs || gpu
    ? 'Match the model and memory exactly. For one working card donated on its own Dec 26–31, 2026.'
    : showCameras
    ? 'Working digital cameras · Sales from July to October 2026. For gifts Oct 14–Dec 31, 2026.' + (filmReports.size
      ? ' <button type="button" class="back" data-open="DV-00026">Film camera? Compare Nikon bodies →</button>' : '')
    : film
    ? 'Match the exact model. These sales exclude lenses.'
    : camera
    ? 'Check the model printed on your camera before comparing used prices.'
    : example?.toddler && notes.some(item => item.id === example.id)
    ? 'Compare one item at a time. Match the size on the label.'
    : example?.display && notes.some(item => item.id === example.id)
    ? 'Display type only. Check the screen size in each sale.'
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
  const noMatch = !filter && !shops && !section && /^lamp ?shades?$/.test(q)
    ? 'For the shade alone, compare used shades of a similar size and material.'
    : !filter && !shops && !section && scopeIds?.length === 0
    ? 'Look for a similar used item that sold near your donation date.'
    : mixed
    ? 'Search one size group at a time. Try “baby pajamas” or “kids’ pajamas”.'
    : partialCamera
    ? 'No exact camera model matched. <button class="back" id="browseCameras">Browse all camera models →</button>'
    : shops
    ? 'No shop links found. That doesn’t mean the item has no value. Remove the filter to see other comparisons.'
    : specialtyQuery.test(q)
    ? 'No close match. Keep the fit and size in mind. <button type="button" class="back" id="browseFit">Browse ' +
      (/\bmatern/.test(q) ? 'maternity' : 'nursing') + ' styles →</button>'
    : ambiguousTee.test(q)
    ? 'For an adult cut, try “adult T-shirt.” For a baby size, try “infant T-shirt.”'
    : 'Try the item name alone, like jeans or a toaster. For clothing, try “girls’ cargo pants” without a size or brand.';
  $('notes').innerHTML =
    filter && !n && !showGolf && !showCameras && !showGPUs
      ? '<p>Try searching across all categories.</p>'
      : notes.length
        ? (n ? '<h3>Item guide</h3>' : '') +
          '<p class="context">' + guidance + '</p>' +
          '<div class="unpriced">' +
          notes.slice(0, noteLimit).map(item => card(item, example)).join('') +
          '</div>' +
          (notes.length > noteLimit ? '<button class="back" id="moreNotes">Show more items</button>' : '')
        : !n
          ? '<p>' + noMatch + '</p>'
          : '';
  if (!n && !notes.length && !filter && !section && !shops &&
      /^\d+(?: (?:to )?\d+| or more)? (?:pieces?|pcs?)$/.test(q)) {
    $('notes').innerHTML = '<p>What did you give?</p>' +
      '<button type="button" class="back" data-piece="jigsaw puzzle">Jigsaw puzzle</button> ' +
      '<button type="button" class="back" data-piece="building blocks">Building blocks</button>';
    for (const button of $('notes').querySelectorAll('[data-piece]')) button.onclick = () => {
      $('q').value = button.dataset.piece;
      search();
      $('resultTitle').focus();
    };
  }
  if (bag) {
    const offer = '<div class="context">We have a broader report. The styles and wear may differ from yours.<br>' +
      '<button type="button" class="back" id="broaderBag" data-open="' + esc(bag.item_id) +
      '">See used ' + esc(bag.brand) + ' bag prices →</button></div>';
    $('notes').innerHTML = offer + (notes.length ? $('notes').innerHTML : '');
  } else if (hoboStyle && !shops && !section && !filter) {
    $('notes').insertAdjacentHTML('afterbegin',
      '<p class="context">Looking for the label? Search for “HOBO brand bag”.</p>');
  }
  if (canFindClubs && /^(?:golf(?: clubs?| drivers?| hybrids?| wedges?| woods?)?|fairway woods?)$/.test(q)) {
    if (!notes.length && !n) {
      $('resultTitle').textContent = 'Golf clubs';
      $('notes').innerHTML = '';
    }
    $('notes').insertAdjacentHTML('afterbegin',
      '<button class="back" id="golfBrowse">Browse golf clubs by model →</button>');
    $('golfBrowse').onclick = () => {
      selectCategory('Golf');
      $('resultTitle').focus();
    };
  }
  if ($('browseFit')) $('browseFit').onclick = () => {
    $('q').value = /\bmatern/.test(q) ? 'maternity' : 'nursing';
    $('q').dispatchEvent(new Event('input'));
    $('resultTitle').focus();
  };
  if (!mixed && partialCamera) {
    if (n || notes.length) $('notes').insertAdjacentHTML('afterbegin', '<p>' + noMatch + '</p>');
    $('browseCameras').onclick = () => {
      selectCategory('Cameras');
      $('resultTitle').focus();
    };
  }
  if ($('otherMeaning')) $('otherMeaning').onclick = startPersonal;
  $('missingItem').hidden = !q || !!(filter || section || shops || n || notes.length || bag || mixed ||
    partialCamera || $('notes').querySelector('button'));
  $('missingItem').querySelector('details').open = false;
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
  noteLimit = filter === 'Golf' ? 15 : filter === 'Graphics' ? gpuItems.length : filter === 'Cameras' ? cameraModels.length : section || $('shopOnly').checked ? 18 : 5;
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
    [...$('start').querySelectorAll('.openItem, #broaderBag, [data-piece]')].find((el) => el.offsetWidth)?.focus();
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
function protectSearch(id, example) {
  return id === jigsawId || id === childBike || flatware.has(id) || beddingPairs.has(id) || gearSearches.has(id) || example?.toddler || booked.get(id)?.toddler || dormSales.has(id) || kitchenSearches.has(id) || hockeyGroups.has(id);
}
function refreshMarks() {
  const example = searchExample(norm($('q').value));
  for (const el of document.querySelectorAll('[data-mark]')) {
    const id = el.dataset.mark;
    const item = byId.get(id);
    if (item?.b) el.closest('.product').querySelector('.priceText').textContent = brandAction(item);
    el.setAttribute('aria-pressed', String(booked.has(id)));
    if (el.closest('#notes')) {
      const match = example?.id === id ? example : null;
      el.hidden = !!(protectSearch(id, match) && differentSearch(id, match));
    }
  }
  $('count').textContent = entries.reduce((v, x) => v + x.qty, 0) + booked.size;
}
function toggle(id, example = null) {
  example ??= defaultHockey(id);
  if (protectSearch(id, example) && differentSearch(id, example)) return;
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
// The catalog groups children together. Preserve the donor’s narrower search
// without guessing a size, dropping words, or assigning the general shop rate.
const toddlerBasics = [
  [1828, 'jeans', 'Compare one pair. Match the cut, waistband and wear at the knees.', []],
  [1829, 'pants', 'Compare one pair. Check the waist, fabric and wear at the knees.', ['trousers']],
  [1831, 'shorts', 'Match the length and waistband. Check the seams and pockets.', []],
  [1832, 'skirt', 'Check the length, lining and elastic. Skip skorts and outfit sets.', ['skirts']],
  [1833, 'dress', 'Match the occasion, material and lining. Compare a single dress.', ['dresses']],
  [1833, 'formal dress', 'Match the fabric and layers. Look for stains and missing trim.', ['dress formal']],
  [1836, 'swimsuit', 'Match the style and number of pieces. Check the lining and stretch.', ['swimsuits']],
  [1825, 'sweatshirt', 'Check for pilling and stretched cuffs. Compare one top.', ['sweatshirts']],
  [1827, 'sweater', 'Match the fibers and weight. Check the sleeves and neckline.', ['sweaters']],
  [1834, 'pajamas', 'Match the number of pieces and fabric. Check fasteners and knees.', ['pjs']],
  [1834, 'footed pajamas', 'Check the feet, seams and zipper. Compare one sleeper.', ['footie pajamas', 'sleepwear footed pajamas']],
];
for (const [group, key, name, check, variants] of [
  ...garments, ...styles, ...toddlerBasics.map(row => ['kids', ...row]),
]) {
  if (group !== 'kids' || key < 1821 || key > 1836) continue;
  const extra = name === 'polo shirt' ? ['shirt polo'] : [];
  const other = otherNames.get(name);
  for (const size of ['', '2T', '3T', '4T', '5T']) {
    const terms = (size || 'toddler') + ' ' + name;
    const prefixes = size ? [size, 'toddler ' + size, 'toddlers ' + size] : ['toddler', 'toddlers'];
    const forms = [name, ...variants, ...extra].flatMap(style => [
      ...prefixes.map(prefix => prefix + ' ' + style),
      ...(size ? [style + ' ' + size, 'toddler ' + style + ' ' + size] : []),
    ]);
    const label = (size || 'Toddler') + ' ' + name;
    const alternate = other && (size || 'toddler') + ' ' + other;
    indexExample({ id: catalogId(key), terms, check, size, label, alternate, toddler: true, scoped: true }, forms);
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
const bikeTip = 'Match the model, wheel size, brakes and training wheels. Check for similar tire and chain wear.';
const bikeOptions = [];
indexExample({ id: childBike, terms: 'kids bicycle', check: bikeTip }, bikeNames);
for (const size of [12, 14, 16, 18, 20, 24]) {
  const terms = size + ' inch kids bicycle';
  const forms = bikeNames.flatMap((name) =>
    [size + ' inch', size + 'in', size + ' in', String(size)].flatMap((s) => [s + ' ' + name, name + ' ' + s]));
  const option = { id: childBike, terms, check: bikeTip, scoped: true, wheel: size };
  bikeOptions.push(option);
  indexExample(option, forms);
}
for (const size of [12, 16, 20]) {
  const terms = 'Trek Precaliber ' + size;
  const option = { id: childBike, terms, check: bikeTip, scoped: true, wheel: size, precaliber: true };
  bikeOptions.push(option);
  indexExample(option, ['Precaliber ' + size, terms + ' kids bike', terms + ' inch', 'Trek ' + size + ' inch Precaliber']);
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
comparisonChoices.set(childBike, { label: 'Wheel size or model', options: bikeOptions });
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
// Exact reviewed phrases only. Keep lookup independent of any prices.
const screenSearches = new Map();
if (typeof everydayTypes !== 'undefined') {
  // Keep both word orders attached to the existing baby monitor comparisons.
  for (const option of gearByItem.get(catalogId(1855)) || []) {
    option.scoped = true;
    indexExample(option, ['baby monitor ' + option.terms.split(' ')[0]]);
  }
  for (const [key, check, ...variants] of [...everydayTypes, ...displayTypes]) {
    const id = catalogId(key);
    const display = displayTypes.some(row => row[0] === key);
    const options = variants.map(([terms, ...aliases]) => {
      const option = { id, terms, check, scoped: true, everyday: true, display };
      indexExample(option, aliases);
      if (display) {
        for (const phrase of [terms, ...aliases]) screenSearches.set(norm(phrase), option);
      }
      return option;
    });
    itemTips.set(id, check);
    comparisonChoices.set(id, { label: 'Type', options });
  }
  for (const [key, terms, check, ...aliases] of everydaySearches)
    indexExample({ id: catalogId(key), terms, check, scoped: true, everyday: true }, aliases);
}
// Only the fixed family can reach a sale link. Never send a measurement or suggest
// a model from the search box. Require inches and an explicit display type.
function searchExample(q) {
  const exact = examplesByQuery.get(q);
  if (exact) return exact;
  const screen = q.match(/^(?:(.+?) )?\d{1,3}(?: \d{1,3})? (?:inch|inches|in)(?: or larger)?(?: (.+))?$/);
  if (!screen || Boolean(screen[1]) === Boolean(screen[2])) return;
  return screenSearches.get(screen[1] || screen[2]);
}
// Keep ball capacity, audience and pair size attached to the comparison.
// A match picks a search, never a price or a condition.
const gearSearches = new Set();
const bootSizes = ['adult', 'youth'];
const skateSizes = ["men's", "women's", 'youth'];
function sizedGear(sizes, ...types) {
  return sizes.map(size => {
    const forms = types.flatMap(type => [size + ' ' + type, type + ' ' + size]);
    if (size === 'youth') forms.push(...types.map(type => 'kids ' + type));
    return forms;
  });
}
for (const [key, label, check, variants] of [
  [591, 'Sizing', 'Compare a pair with wheels in a single row. Match the boot size and check wheel wear.',
    sizedGear(skateSizes, 'inline skates', 'rollerblades', 'roller blades', 'in line skates')],
  [592, 'Sizing', 'Compare pairs of the same size. Check wheel wear and whether the wheels sit in two rows or one.',
    sizedGear(skateSizes, 'roller skates')],
  ['DVX-00354', 'Sizing', 'Match the boot size and type of skiing, such as downhill or cross-country. Compare pairs.',
    sizedGear(bootSizes, 'ski boots')],
  ['DVX-00352', 'Quantity', 'Match the length and check whether the price covers one pole or a pair.',
    [['pair of ski poles', 'ski poles pair', 'ski pole pair', 'pair ski poles'], ['single ski pole', 'one ski pole']]],
  ['DVX-00235', 'Capacity', 'Compare empty bags with the same number of ball slots. Check the wheels, handles and zippers.',
    [1, 2, 3, 4, 5, 6].map(n => [n + ' ball bowling bag', 'bowling bag ' + n + ' ball',
      'bowling ball bag ' + n + ' ball', n + ' ball bowling ball bag', 'bowling bag for ' + n + (n === 1 ? ' ball' : ' balls')])],
  [507, '', 'Match the length, insulation and temperature rating. Compare single bags separately from doubles. Check the zipper and lining.',
    sizedGear(['adult'], 'sleeping bag')],
  [1889, '', 'Match the child’s height range. Compare sleepover bags separately from camping bags. Check the zipper and lining.',
    [['kids sleeping bag', 'youth sleeping bag', 'sleeping bag youth', 'childrens sleeping bag']]],
  [1636, 'Style', 'Compare pairs of soft ballet slippers separately from pointe shoes. For tap shoes, check both taps on each shoe.',
    [['ballet dance slippers', 'dance shoes ballet slippers', 'soft ballet slippers'], ['tap shoes', 'dance shoes tap shoes']]],
  [468, 'Shape', 'Match the shape and length. Check for repairs and whether fins and a leash are included.',
    [['longboard surfboard', 'surfboard long board', 'surfboard longboard', 'long board surfboard'],
      ['shortboard surfboard', 'surfboard short board', 'surfboard shortboard', 'short board surfboard']]],
  [481, 'Sizing', 'Match the bow type and draw weight. Check whether arrows or a sight are included.',
    sizedGear(bootSizes, 'archery bow')],
  [433, '', 'Match the cue’s weight and one-piece or two-piece design. Check whether a case is included.',
    [['pool cue stick', 'billiards cue stick', 'billiard cue stick', 'billiards cue']]],
  ['DVX-00237', '', 'Compare empty cases by the number of cue butts and shafts each holds.',
    [['pool cue case only', 'billiards cue case', 'billiard cue case', 'pool stick case']]],
]) {
  const id = catalogId(key);
  gearSearches.add(id);
  const options = variants.map(([terms, ...aliases]) => {
    const option = { id, terms, check, scoped: true };
    indexExample(option, aliases);
    return option;
  });
  itemTips.set(id, check);
  if (label) comparisonChoices.set(id, { label, options });
}
for (const preset of comparisonChoices.get(catalogId(421))?.options || []) {
  if (!['adult tennis racket', 'junior tennis racket'].includes(preset.terms)) continue;
  const size = preset.terms === 'adult tennis racket' ? 'adult' : 'youth';
  indexExample(preset, ['tennis racquet ' + size, 'tennis racket ' + size, size + ' tennis racquet']);
}
// One matched pair is one pricing unit, even when it contains two pieces.
// Leave an ordinary single unscoped so its bookmarks keep their identity.
const beddingPairs = new Map();
for (const key of [1205, 1206]) {
  const id = catalogId(key), name = byId.get(id).name;
  const plural = name.toLowerCase() + 's';
  const pair = { id, linenPair: true, scoped: true, label: name + ' · Matching pair', terms: 'pair of ' + plural,
    check: 'Compare two matching pieces as one set. The Iowa shop lists a separate set price.' };
  const names = key === 1205 ? [plural, 'pillow cases'] : [plural];
  indexExample(pair, names.flatMap(n => [n + ' pair', 'pair of ' + n, n + ' set of 2', 'set of 2 ' + n,
    'matched pair of ' + n, 'matching pair of ' + n]));
  beddingPairs.set(id, pair);
  comparisonChoices.set(id, { label: 'Unit', options: [pair] });
}
function pairCount(qty) {
  return qty + (qty === 1 ? ' pair' : ' pairs') + ' · ' + (qty * 2) + ' pieces';
}
// A matching set is one pricing unit. Keep its count through drafts and printing.
const flatware = new Map();
for (const [key, plural, check] of [
  [821, 'dinner forks', 'Match the length and check for bent tines.'],
  [822, 'salad forks', 'Check the shorter length and the shape of the tines.'],
  [823, 'dessert forks', 'Match the size and the shape of the outer tine.'],
  [825, 'table knives', 'Check the blade edge and handle for wear.'],
  [827, 'butter knives', 'Match the blade shape. Skip larger serving knives.'],
  [829, 'soup spoons', 'Match the bowl shape and depth. Skip serving spoons.'],
  [830, 'teaspoons', 'Compare the length and check the bowl for scratches.'],
]) {
  const id = catalogId(key);
  const options = Array.from({ length: 11 }, (_, j) => {
    const pieces = j + 2, count = 'set of ' + pieces;
    const preset = { id, pieces, flatwareSet: true, scoped: true, check,
      label: byId.get(id).name + ' · Set of ' + pieces, terms: count + ' ' + plural };
    indexExample(preset, [plural + ' ' + count, 'matching ' + preset.terms]);
    return preset;
  });
  flatware.set(id, { options, check });
}
function setCount(qty, pieces) {
  return qty + (qty === 1 ? ' set' : ' sets') + ' · ' + (qty * pieces) + ' pieces';
}
const jigsawId = 'DV-01921';
const puzzleSizes = [300, 500, 750, 1000, 1500, 2000].map(count => {
  const size = count.toLocaleString('en-US');
  const option = { id: jigsawId, terms: size + '-piece jigsaw puzzle', scoped: true, puzzle: true,
    check: 'Match the picture, piece count and box. If you haven’t checked for missing pieces, say so.' };
  const names = ['puzzle', 'jigsaw', 'jigsaw puzzle'];
  // Use reviewed sizes only. No arbitrary donor text goes in a search link.
  indexExample(option, [...new Set([String(count), size])].flatMap(n =>
    names.flatMap(name => [n + ' piece ' + name, n + ' pc ' + name, n + 'pc ' + name,
      name + ' ' + n + ' pieces', name + ' ' + n + ' piece', n + ' pieces ' + name])));
  return option;
});
comparisonChoices.set(jigsawId, { label: 'Pieces on the box', options: puzzleSizes });
function comparisonPicker(id, example) {
  const group = comparisonChoices.get(id);
  if (!group?.label || (example && !group.options.includes(example))) return '';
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
const recordingFormats = new Map([
  [161, 'Vinyl album (LP)', 'vinyl LP album', 'Match the pressing. Check for scratches or skips, then compare the jacket and inserts.'],
  [162, 'Vinyl single', 'vinyl record single', 'Match the speed and label. A picture sleeve can change what buyers pay.'],
  [163, 'Boxed vinyl set', 'vinyl record box set', 'Compare the whole set. Count the records and check the box and inserts.'],
  [168, 'Music cassette', 'music cassette album', 'Check how the tape plays and whether the case and paper insert are present.'],
  [169, 'Cassette single', 'cassette single', 'Match the songs and sleeve. Leave out full albums and blank tapes.'],
].map(([key, label, terms, check]) => [catalogId(key), { label, terms, check }]));
for (const [id, format] of recordingFormats) itemTips.set(id, format.check);
function tip(i) {
  if (i.b?.item === 'bag')
    return 'Match the style number on the inside label if you can. Compare size and material, then check the handles, lining and corners for wear.';
  return itemTips.get(i.b?.related || i.id) || i.group.record + ' ' + i.group.inspect;
}
// Public links only. These regional schedules contain asking prices and may change.
// Image or PDF schedules have no reliable text anchors. Keep the date visible.
const echoBoutique = 'https://www.safemonroe.org/how-you-can-help/echo/';
const wesleyanSale = 'https://www.wesleyan.edu/sustainability/resources/waste-not.html';
const campusSale = 'https://www.coastal.edu/sustain/programsevents/campussalvage/';
const buffaloSale = 'https://aauwbuffalo.org/wp-content/uploads/2026/04/2026-pricelist.pdf';
// Link to named rows only. Keep the store's section in the saved citation.
const missionsShop = 'https://missionsthriftnc.com/shop';
const easternShop = 'https://www.gienc.org/price-list';

const troostShop = 'https://www.troost39.org/store';
const plainvilleSale = 'https://www.plainvillema.gov/m/newsflash/home/detail/466';
const priceLists = [
  ['Rio Rancho FriendShop', 'https://friendsoflibrariesandliteracy.org/about.html', [1921], 'Jigsaw Puzzles'],
  ['Plainville, Massachusetts · May 2026', plainvilleSale, [1921]],
  ['Wesleyan, CT · Fridges', wesleyanSale, [941], 'Items for Sale'],
  ['Wesleyan, CT · Microwaves', wesleyanSale, [956], 'Items for Sale'],
  ['Wesleyan, CT · Lamps', wesleyanSale, [1103, 1112], 'Items for Sale'],
  ['Troost39, Kansas City', troostShop, [901, 902], 'Toasters'],
  ['Troost39, Kansas City', troostShop, [911], 'Mixers'],
  ['Troost39, Kansas City', troostShop, [913], 'Blenders'],
  ['Troost39, Kansas City', troostShop, [974], 'Irons'],
  ['Troost39, Kansas City', troostShop, [48], 'Radios'],
  ['Troost39, Kansas City', troostShop, [52], 'CD players'],
  ['Troost39, Kansas City', troostShop, [1053], 'Dressers'],
  ['Troost39, Kansas City', troostShop, [1061], 'Desks'],
  ['Troost39, Kansas City', troostShop, [1729], 'Backpacks'],
  ['Troost39, Kansas City', troostShop, [1731, 1732], 'Suitcases'],
  ['Coastal Carolina University · May 16, 2026', campusSale, [901, 906, 956, 979], 'Small appliances'],
  ['Coastal Carolina University · May 16, 2026', campusSale, [941], 'Mini fridges'],
  // The first T-shirt mention on this schedule is in the children's section.
  // Start adults at the list heading so the browser doesn't highlight the child's rate.
  ['Missions Thrift, NC · Adult T-shirts', missionsShop, [1401], 'Missions Thrift Price List'],
  ['Missions Thrift, North Carolina', missionsShop, [1821], 'All Children T-Shirts'],
  ['Missions Thrift, NC · Women', missionsShop,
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
    easternShop,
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
      1442,
      1443,
      1444,
      1445,
      1446,
      1447,
      1448,
      1449,
      1450,
      1482,
      1483,
      1484,
      1485,
      1486,
    ],
  ],
];
// Static section names only. A browser without text fragments opens the full list.
const gibsonStore = 'https://gibsonthriftstore.org/all-proceeds-go-to-meals-on-wheels/';
const beehiveStore = 'https://www.groupliving.org/beehive-resale-store';
const stowStore = 'https://stowfriendsofthecoa.org/thrift-shop/';
const bethesdaStore = 'https://new4youthrift.org/prices';
const newCity = 'https://newcitythrift.org/pricing';
const heavenSent = 'https://www.sumcct.org/thrift-shop';
const libertyBooks = 'https://liberty.lib.me.us/cards/';
const moorestownBooks = 'https://moorestownlibraryfriends.org/book-sales/';
const wrightwoodBooks = 'https://www.wrightwoodfriendsofthelibrary.org/bookstore';
const falmouthBooks = 'https://www.falmouthmemoriallibrary.org/library-bookstore/';
const somersetBooks = 'https://www.somersetpubliclibrary.org/friends-of-spl';
const bloomingtonBooks = 'https://mcpl.info/friends/friends-library-bookstore';
const floydEvent = 'https://floydlibrary.org/friends-newsletter/';
const storeSections = [
  ['Monroe County Friends, Indiana', bloomingtonBooks, { 'Vinyl records': [161] }],
  ['Floyd County Friends, Indiana · Dec 5, 2026 sale', floydEvent, { 'LPs': [161] }],
  ['Falmouth Memorial Library, Maine', falmouthBooks, { 'Single DVD': [181], 'Boxed DVD set': [193] }],
  ['Liberty Library · Maine', libertyBooks, {
    hardcover: [101, 'DVX-00287'], 'trade paperbacks': ['DVX-00286'], 'mass market paperbacks': [103],
  }],
  ['Moorestown Friends · New Jersey', moorestownBooks, {
    Hardcovers: [101, 'DVX-00287'], 'Trade paperbacks': ['DVX-00286'], 'Mass-market paperbacks': [103],
  }],
  ['Wrightwood Friends · California', wrightwoodBooks, { 'All hardcovers': [101, 'DVX-00287'] }],
  ['Hope Village, Mississippi · Coats', 'https://www.hopevillagems.org/how-can-you-help/thrift-store-2/',
    { 'CURRENT PRICING': [1520] }],
  ['Goodwill, Eastern NC · Men · 2026', easternShop, { Shirts: [1405] }],
  ['Goodwill, Eastern NC · Women · 2026', easternShop, { Blouses: [1409], Dresses: [1441] }],
  ['Goodwill, Eastern NC · Check women’s or men’s section · 2026', easternShop, {
    Jeans: [1421], Sweaters: [1481],
  }],
  ['Missions Thrift, NC · Men', missionsShop, {
    "All Men's Shirts": [1402, 1405],
    'Jeans/Sweaters': [1421, 1481],
    'Causal/Dress Pants': [1430],
  }],
  ['Missions Thrift, NC · Women', missionsShop, {
    'Dresses/2 pc. Suits': [1441],
  }],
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
    somersetBooks,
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
      'Single Pillow Case or Sham': [1205, 1206],
      Backpack: [1721, 1724, 1725, 1729],
      Purse: [1701, 1702, 1707],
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
    missionsShop,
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
    easternShop,
    {
      Vests: [1494],
      Bedspread: [1211],
      Records: [161, 162],
      Slacks: [1430, 1433],
      Belts: [1781, 1782, 1783, 1784],
    },
  ],
  ['Gibson · NH', gibsonStore,
    { Skirts: [1458, 1459, 1460], Shorts: [1439, 1440], Belts: [1781, 1782, 1783, 1784],
      Scarves: [1789], Ties: [2002], Jeans: [1421], Slacks: [1430], Dresses: [1441], Sweaters: [1481], 'Sweat Shirts Hooded': [1491] }],
  ['Beehive · AR', beehiveStore, {
    'Adult Shorts': [1439, 1440], Skirts: [1458, 1459, 1460], Caps: [1741], Scarfs: [1789],
    Ties: [2002], 'Men’s and Women’s Jeans': [1421], Slacks: [1430] }],
  ['Stow · MA', stowStore, { Pants: [1430], Sweaters: [1481], Dresses: [1441] }],
  ['New4You · MD', bethesdaStore, { 'T shirts': [1401] }],
  [
    'New City Thrift · Ohio · Adult',
    newCity,
    {
      Belts: [1781, 1782, 1783, 1784], Hats: [1741, 1744, 1745],
      Blazers: [1525], Bras: [1461], 'Coats - Heavy Winter': [1520], 'Coats - Light Weight': [1546],
      Dresses: [1441], 'Leggings - No Athletic Pants': [1434], Nightgown: [1478],
    },
  ],
  [
    'New City Thrift · Ohio · Kids',
    newCity,
    { Shorts: [1831], Skirts: [1832] },
  ],
  [
    'Heaven Sent · Connecticut · Women',
    heavenSent,
    {
      Skirts: [1458, 1459, 1460], 'T-shirts': [1401], Blouses: [1409], 'Jeans/slacks': [1421, 1430],
      'Sweaters/Sweatshirts': [1481, 1490], Robes: [1479],
    },
  ],
  [
    'Heaven Sent · Connecticut · Linens',
    heavenSent,
    {
      'Bath towels': [1221], 'Hand towels': [1222], 'Table cloths': [1281], 'Place mats': [898],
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
      grouped: url === troostShop,
      event: url === floydEvent || url === campusSale || url === wesleyanSale || url === buffaloSale || url === plainvilleSale,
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
// One seller. Keep work uniforms separate from ordinary clothing schedules.
itemTips.set('DV-01599', 'Check the zipper, worn cuffs and torn seams. Match the weight and fabric of the jacket.');
if (!itemTips.has('DV-01403')) itemTips.set('DV-01403', 'Match the fabric and collar. Check for missing buttons and wear at the cuffs.');
if (!itemTips.has('DV-01428')) itemTips.set('DV-01428', 'Check the leg pockets and closures. Match the waist and inseam.');
if (!itemTips.has('DV-01421')) itemTips.set('DV-01421', 'Compare the cut and wash. Check the knees, hems and zipper.');
const uniforms = new Map([
  ['DV-01599', ['Lined work jacket', 'Match the lining and collar. Check for marks left by name patches.']],
  ['DV-01403', ['Button-up work shirt', 'Match the sleeves and fabric. A removed patch can leave a mark.']],
  ['DV-01421', ['Industrial jeans', 'Check for altered hems. Measure the inseam if the shop gives a range.']],
  ['DV-01428', ['Cargo work pants', 'Match the fabric, pockets and measured inseam. Check for altered hems.']],
]);
for (const [id, cut, url] of [
  ['DV-01599', 'Fold collar', 'https://usedworkclothing.com/collections/used-work-jackets-coats/products/lined-work-jacket-fold-collar'],
  ['DV-01599', 'Soft collar', 'https://usedworkclothing.com/collections/used-work-jackets-coats/products/lined-work-jacket-soft-collar'],
  ['DV-01428', 'Navy cargo work pants', 'https://usedworkclothing.com/collections/uniform-work-pants-shorts/products/navy-blue-cargo-work-pants'],
  ['DV-01421', 'Industrial jeans', 'https://usedworkclothing.com/collections/used-work-jeans/products/used-industrial-denim-jeans'],
  ['DV-01403', 'Short sleeve', 'https://usedworkclothing.com/collections/used-uniform-work-shirts/products/used-standard-solid-color-work-shirt-short-sleeve'],
  ['DV-01403', 'Long sleeve', 'https://usedworkclothing.com/collections/used-uniform-work-shirts/products/standard-solid-color-work-shirt'],
]) {
  if (!storesById.has(id)) storesById.set(id, []);
  storesById.get(id).push({
    name: 'Walt’s Used Workwear · ' + cut, cut, url, inventory: true, online: true, uniform: true,
  });
}
function uniformLinks(id, links) {
  const [name, hint] = uniforms.get(id);
  const label = name + ' · asking price';
  const body = 'Walt’s Used Workwear<br>' +
    links.map(s => listLink({ ...s, name: s.cut })).join(' · ') +
    '<p>' + hint + ' Choose an available size. Compare one garment with similar wear.</p>' +
    '<small>Checked Dec 27, 2026 · Stock changes. Minor flaws possible. Skip stained clearance items.</small>';
  return id === 'DV-01599'
    ? '<div class="storeLinks"><strong>' + label + '</strong><br>' + body + '</div>'
    : '<details class="storeLinks"><summary>' + label + '</summary>' + body + '</details>';
}
const shopItems = new Set();
const shopCounts = new Map();
for (const [id, links] of storesById) {
  if (!links.some((s) => !s.historical && !s.event)) continue;
  const key = byId.get(id).section;
  shopItems.add(id);
  shopCounts.set(key, (shopCounts.get(key) || 0) + 1);
}
function listPriority(id) {
  const sources = storesById.get(id);
  return !sources ? 0 : sources.some((s) => !s.historical) ? 2 : 1;
}
function listLink(list) {
  const shopNote = list.url.startsWith(bloomingtonBooks) ? 'Broad vinyl rate · Check for special tags and wear' :
    list.term === 'CURRENT PRICING' ? 'Find Coats. Skip sports coats.' :
    list.url.startsWith(missionsShop) ? 'Revised Jan 2026 · Check individual tags' :
    list.url.startsWith(libertyBooks) ? 'Undated · Wear unknown · Ongoing sale' :
    list.url.startsWith(moorestownBooks) ? 'Undated · Wear unknown · Skip bundles and special tags' :
    list.url.startsWith(wrightwoodBooks) ? 'Undated · Wear unknown · Check Wednesday discounts' :
    list.url.startsWith(gibsonStore) ? 'Undated · Wear unknown · Individual tags take priority' :
    list.url.startsWith(beehiveStore) ? 'Undated · Wear unknown' :
    list.url.startsWith(stowStore) ? 'Undated · Wear unknown · Shared clothing price' :
    list.url.startsWith(bethesdaStore) ? 'Undated · Wear unknown · Check the section' :
    list.url.startsWith(newCity) ? 'Undated · Wear unknown' :
    list.url.startsWith(heavenSent) ? 'Undated · Wear unknown · Check individual tags' : '';
  return '<a href="' + esc(list.url) + '" target="_blank" rel="noreferrer">' +
    esc(list.name) + (list.historical ? ' · January 2025 list' : '') +
    (list.term && !list.url.startsWith(echoBoutique) ? ' · ' + esc(list.term) : '') + '&nbsp;↗</a>' +
    (shopNote ? '<br><small>Checked Dec 27, 2026 · ' + shopNote + '</small>' : '');
}
function matchingStores(id, example) {
  if (id === childBike && example?.precaliber) {
    // Link only to shops where we saw that model. Inventory can change.
    return (storesById.get(id) || []).filter(s => s.inventory &&
      (example.wheel === 16 || s.url.startsWith('https://www.goodspeedcycles.com/'))).map(s => ({
        ...s, url: s.url + '#:~:text=' + encodeURIComponent('Precaliber ' + example.wheel),
      }));
  }
  if (beddingPairs.has(id) && example?.linenPair) {
    if (example !== beddingPairs.get(id)) return [];
    const shop = storesById.get(id).find(s => s.term === 'Single Pillow Case or Sham');
    const term = 'Pillow Case or Sham Set';
    return [{ ...shop, name: shop.name + ' · Pair', term, url: shop.url.split('#')[0] + '#:~:text=' + encodeURIComponent(term) }];
  }
  if (example?.flatwareSet || example?.toddler) return [];
  const styles = appliances.get(id);
  const selected = styles?.length === 1 ? styles[0] : example;
  return (storesById.get(id) || []).filter((s) => (!s.shop || s.shop === selected?.shop) && !(example?.everyday && s.note));
}
function storeLinks(i, example) {
  const all = matchingStores(i.id, example);
  const work = all.filter(s => s.uniform);
  if (work.length) {
    const rest = all.filter(s => !s.uniform);
    return (rest.length ? standardStores(i, example, rest) : '') + uniformLinks(i.id, work);
  }
  return standardStores(i, example, all);
}
function standardStores(i, example, all) {
  if (dormSales.has(i.id)) return dormSources(i, all);
  const buffalo = all.find(s => s.url === buffaloSale);
  if (buffalo) {
    const regular = all.filter(s => !s.event);
    const checked = all.find(s => s.url === plainvilleSale);
    const note = i.section === 'toys'
      ? 'Games and puzzles shared a price unless marked separately. Check the box and contents.'
      : 'Check the format and edition. The event list gives asking prices only.';
    const floyd = all.find(s => s.url.startsWith(floydEvent));
    const dates = (floyd ? listLink(floyd) + '<p>One day only. Check the LP row.</p>' : '') +
      (checked ? listLink(checked) +
      '<p>Volunteers assembled the puzzles and bagged the pieces. The notice doesn’t say whether boxes were included.</p>' : '') +
      listLink(buffalo) + '<p>' + note + '</p>';
    if (!regular.length)
      return '<div class="storeLinks"><strong>Past sale · May 2026</strong><br>' + dates + '</div>';
    return otherStores(i, example, regular) + '<details class="storeLinks"><summary>Past ' +
      (floyd ? 'sales · Dec and May' : (checked ? 'sales' : 'sale') + ' · May') + ' 2026</summary>' + dates + '</details>';
  }
  const group = all.find(s => s.grouped);
  if (!group) return otherStores(i, example, all);
  const rest = all.filter(s => !s.grouped);
  const other = otherStores(i, example, rest);
  const mixed = '<div class="storeLinks"><strong>Group asking prices · Undated</strong>' +
    '<p>The shop groups different products together. Don’t use the midpoint as your estimate.</p>' +
    listLink(group) + '</div>';
  if (rest.some(s => !s.historical && !s.event)) return other + mixed;
  return mixed + (other ? '<details><summary>Older shop prices</summary>' + other + '</details>' : '');
}
// Prefer a price for the named garment over a shared rack or a general section.
const garmentPages = new Map([
  ...[1439, 1440, 1458, 1459, 1460, 1789, 2002].map(id => [catalogId(id), [gibsonStore, beehiveStore]]),
  ...[1781, 1782, 1783, 1784].map(id => [catalogId(id), [newCity, gibsonStore]]),
  ['DV-01741', [beehiveStore, newCity]],
  ['DV-01744', [newCity]],
  ['DV-01745', [newCity]],
  ['DV-01401', [missionsShop, bethesdaStore]],
  ['DV-01421', [gibsonStore, beehiveStore]],
  ['DV-01430', [gibsonStore, beehiveStore]],
  ['DV-01441', [newCity, gibsonStore]],
  ['DV-01481', [gibsonStore, easternShop]],
  ['DV-01491', ['https://www.hopevillagems.org/', gibsonStore]],
]);
function otherStores(i, example, all) {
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
  const priority = (s) => s.historical ? 1 : 0;
  const schedules = sources.filter((s) => !s.note).sort((a, b) => priority(a) - priority(b));
  // Prefer the winter weight when it is listed separately.
  const first = i.id === 'DV-01520' ? schedules.findIndex((s) => s.url.startsWith(newCity)) : -1;
  if (first > 0) schedules.unshift(...schedules.splice(first, 1));
  const garments = garmentPages.get(i.id);
  if (i.id === 'DV-00181' || i.id === 'DV-00193') {
    const shelves = [falmouthBooks, somersetBooks];
    const rank = s => shelves.findIndex(url => s.url.startsWith(url)) + 1 || 3;
    schedules.sort((a, b) => rank(a) - rank(b));
    const links = schedules.slice(0, 2).map(s =>
      '<a href="' + esc(s.url) + '" target="_blank" rel="noreferrer">' +
      (s.url.startsWith(falmouthBooks) ? 'Falmouth' : 'Somerset') + ' · ' + (i.id === 'DV-00193' ? 'Boxed set' : 'Single DVD') + '&nbsp;↗</a>');
    return '<div class="storeLinks"><strong>What shops ask ' +
      (i.id === 'DV-00181' ? 'per DVD' : 'per set') + '</strong><br>' +
      links.join('<br>') + '<p>These undated prices cover many titles. Buyers may pay less.</p>' +
      (schedules.length > 2 ? '<details><summary>More sources (' + (schedules.length - 2) + ')</summary>' +
        schedules.slice(2).map(listLink).join('<br>') + '</details>' : '') + '</div>';
  }
  if (i.id === 'DV-00101' || i.id === 'DVX-00287') {
    // Two ongoing bookshops before event flyers or multi-format lists.
    const order = s => s.url.startsWith(moorestownBooks) ? 0 : s.url.startsWith(wrightwoodBooks) ? 1 : 2;
    schedules.sort((a, b) => order(a) - order(b));
  }
  if (garments) {
    const rank = s => garments.findIndex(base => s.url.startsWith(base)) + 1 || 3;
    schedules.sort((a, b) => rank(a) - rank(b));
  }
  const links = schedules.map(listLink);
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
    (garments && links.length >= 2
      ? '<p>' + (['DV-01741', 'DV-01744', 'DV-01745', 'DV-01781', 'DV-01782', 'DV-01783', 'DV-01784', 'DV-01789', 'DV-02002'].includes(i.id)
          ? 'Compare everyday styles with similar wear. Skip special tags and designer pieces.'
          : 'If prices differ, favor the closer match in style and wear. Buyers may pay less.') + '</p>' : '') +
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
      : i.id === jigsawId ? '<p>Size and completeness unknown. Buyers may pay less.</p>'
      : garments ? '' : '<p>Check the date, size and number of pieces. These are regional asking prices. Actual sales may differ.</p>') +
    '</div>' + background
  );
}
function brandOptions(i) {
  if (!i.brands.length) return '';
  const rows = i.brands.map((b) => {
    const label = brandAction(byId.get(b.item_id));
    return '<button type="button" data-brand="' + esc(b.item_id) +
      '"><span>' + esc(b.name) + '</span><b>' + label + (label.endsWith('→') ? '' : ' →') + '</b></button>';
  });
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
    esc(example.terms) + '&nbsp;↗</a>';
}
function instrumentGuide(example) {
  const knownModel = example && modelsByItem.get(example.id)?.includes(example);
  const hint = knownModel ? 'Look up ' + esc(example.terms) : 'Enter the brand and model';
  return '<div class="storeLinks"><strong>Compare by condition</strong><br>' +
    '<a href="https://reverb.com/price-guide/" target="_blank" rel="noopener noreferrer">Reverb Price Guide ↗</a>' +
    '<p>' + hint + ' and choose similar wear. The range is an estimate. Look for individual sales when available.</p></div>';
}
// Fixed skater gear only. Never convert the player's age or shoe size into a tag.
const hockeyGroups = new Map(), hockeySizes = ['', 'youth', 'junior', 'intermediate', 'senior', 'adult'];
for (const [id, type, tip, aliases] of [
  ['DVX-00350', 'skates', 'Compare a pair with similar boot and blade wear. Skip replacement blades and boots sold alone.', []],
  ['DVX-00358', 'gloves', 'Compare a pair. Check palm wear, holes and repairs.', []],
  ['DVX-00357', 'elbow pads', 'Look for a pair with similar strap and lining wear.', ['pads elbow arm', 'pads elbow']],
  ['DVX-00357', 'shin guards', 'Compare a pair of the same length. Check the straps and liners.', ['shin pads', 'pads knee shin', 'pads shin']],
  ['DVX-00357', 'shoulder pads', 'Compare a complete set. Skip single replacement pieces and full gear bags.', ['pads shoulder']],
]) {
  if (!hockeyGroups.has(id)) hockeyGroups.set(id, []);
  const family = { type, presets: [] };
  hockeyGroups.get(id).push(family);
  for (const size of hockeySizes) {
    const prefix = size ? size + ' ' : '';
    const terms = prefix + 'ice hockey ' + type;
    const forms = [type, ...aliases].flatMap(part =>
      ['hockey ', 'ice hockey '].flatMap(sport => [prefix + sport + part, sport + part + ' ' + size]));
    const label = terms[0].toUpperCase() + terms.slice(1);
    const preset = { id, terms, label, size, type, check: tip, scoped: true, hockey: true };
    family.presets.push(preset);
    indexExample(preset, forms);
  }
}
function defaultHockey(id) {
  const families = hockeyGroups.get(id);
  return families?.length === 1 ? families[0].presets[0] : null;
}
function hockeyDetail(item, example, reviewing) {
  const families = hockeyGroups.get(item.id);
  const family = families.find(f => f.type === example?.type) || (families.length === 1 && families[0]);
  const size = example?.size || '';
  const selector = (key, title, labels, value) =>
    '<label class="matchPicker">' + title + '<select id="' + key + '">' +
    labels.map(label => '<option value="' + esc(label) + '"' + (label === value ? ' selected' : '') + '>' +
      (label ? esc(label[0].toUpperCase() + label.slice(1)) : 'Any or unsure') + '</option>').join('') + '</select></label>';
  const typePicker = reviewing || families.length === 1 ? '' :
    selector('hockeyPart', 'Which pads?', ['', ...families.map(f => f.type)], family?.type || '');
  const sizePicker = reviewing || !family ? '' : selector('hockeySize', 'Size to search', hockeySizes, size);
  const broad = family?.presets[0];
  const selected = example || broad;
  const tip = selected?.check || 'Choose the part you donated. A whole set of gear can sell for more than one pair of pads.';
  return '<div class="detailTitle">' + icon(item) + '<h2 id="detailName" tabindex="-1">' +
    esc(reviewing && example ? example.label : item.name) + '</h2></div>' +
    '<p>For ice hockey skaters. Compare goalie and roller gear separately.</p>' +
    typePicker + sizePicker + '<p>' + esc(tip) + '</p>' +
    '<section class="kitchen" aria-label="Find similar sales"><strong>Find similar sales on eBay</strong>' +
    '<div class="kitchenLinks">' + (selected ? exampleLink(selected) : exampleLink({ terms: item.name })) + '</div>' +
    (size ? '<div class="kitchenOther"><a href="' + soldUrl(broad.terms) +
      '" target="_blank" rel="noopener noreferrer">Try all sizes ↗</a></div>' : '') +
    '<div role="status" id="searchNote"></div></section>' +
    '<p class="caption">Match the tag size, model and wear. Check Used and Sold. Skip bundles, parts and hidden offers.</p>' +
    '<details><summary>How do I choose a value?</summary><p>Look for sales near your donation date. Leave out separate shipping charges. ' +
    'If several sales match equally well, start with the middle price. Keep a copy of the sales you used.</p></details>' +
    '<details><summary>What if I don’t know the size?</summary><p>Choose Any or unsure. The player’s age alone can’t tell you the size. ' +
    'A photo or order record may help. You can save a draft without an amount.</p></details>' + recallCheck(item.id);
}
function wireHockey(item, example, reviewing) {
  const families = hockeyGroups.get(item.id);
  for (const key of ['hockeyPart', 'hockeySize']) {
    const picker = $(key);
    if (!picker) continue;
    picker.onchange = () => {
      const type = $('hockeyPart')?.value ?? families[0].type;
      const size = $('hockeySize')?.value || '';
      const chosen = families.find(f => f.type === type)?.presets.find(p => p.size === size);
      openDetail(item, null, chosen || null);
      $(key).focus({ preventScroll: true });
    };
  }
  wireSearchNote(item, example, reviewing);
}

// Only named presets go in links. Generic cards offer common sizes without
// guessing the material, included parts or controls. Keep old specific searches.
// These fixed phrases keep free text out of external searches.
const dormSales = new Map();
function dormOption(key, terms, aliases = [], show = true) {
  const id = catalogId(key);
  const preset = { id, terms, check: itemTips.get(id), scoped: true };
  indexExample(preset, aliases);
  if (!dormSales.has(id)) dormSales.set(id, []);
  if (show) dormSales.get(id).push(preset);
}
itemTips.set(catalogId(941), 'Match the size and number of doors. Check cooling, shelves and door seals. Prefer local pickup.');
itemTips.set(catalogId(956), 'Could it fit a dinner plate? Match the size, wattage and how it was installed. Compare working units if yours worked.');
itemTips.set(catalogId(1103), 'Match the reach and the type of arm or neck. Check the cord, switch and shade.');
itemTips.set(catalogId(1112), 'Match the height, number of lights and shade. Check the base, cord and switch.');
dormOption(941, 'single door mini fridge', ['one door mini fridge', 'single door compact refrigerator']);
dormOption(941, 'two door mini fridge', ['double door mini fridge', 'two door compact refrigerator']);
dormOption(941, 'mini fridge with separate freezer', [], false);
dormOption(941, '3.2 cu ft mini fridge', [
  '3.2 cubic feet mini fridge', '3.2 cu ft compact refrigerator', '3.2 cubic feet compact refrigerator',
], false);
dormOption(956, 'countertop microwave', ['countertop microwave oven']);
dormOption(956, 'over the range microwave', ['over the range microwave oven']);
for (const watts of [700, 800, 900, 1000, 1100, 1200]) {
  for (const type of ['microwave', 'countertop microwave', 'over the range microwave']) {
    const aliases = [type, type + ' oven'].flatMap(label =>
      ['w', ' w', ' watt', ' watts'].flatMap(unit => [watts + unit + ' ' + label, label + ' ' + watts + unit]));
    dormOption(956, watts + ' watt ' + type, aliases, false);
  }
}
dormOption(1103, 'adjustable desk lamp');
dormOption(1103, 'gooseneck desk lamp', ['goose neck desk lamp']);
dormOption(1112, 'single light floor lamp', ['one light floor lamp']);
dormOption(1112, 'torchiere floor lamp', ['torch floor lamp']);

function dormDetail(item, example, stores) {
  const broad = !example;
  const picks = broad ? [...dormSales.get(item.id)] : [example];
  if (broad && narrowerSearch.has(item.id)) picks.push({ terms: narrowerSearch.get(item.id) });
  return '<div class="detailTitle">' + icon(item) + '<h2 id="detailName" tabindex="-1">' +
    esc(broad ? item.name : example.terms.replace(/^./, c => c.toUpperCase())) + '</h2></div>' +
    '<p>' + esc(tip(item)) + '</p>' +
    '<section class="kitchen" aria-labelledby="dormHeading"><strong id="dormHeading">Sold listings on eBay</strong>' +
    '<div class="kitchenLinks">' + picks.map(exampleLink).join('') + '</div>' +
    '<a class="kitchenAll" href="' + soldSearch(item) + '" rel="noopener noreferrer" target="_blank">Other models ↗</a>' +
    '<div role="status" id="searchNote"></div></section>' +
    '<p class="caption">Check Used and Sold. Match your gift date. Skip parts, bundles and hidden offers.</p>' +
    stores +
    '<details><summary>Which price fits?</summary><p>Give more weight to a local sale with similar wear and features. ' +
    'Check shipping separately. A campus sale may have different buyers or discounts. Keep a dated copy of the comparison you use.</p></details>';
}

function dormSources(item, links) {
  const list = links.find(s => s.url.startsWith(wesleyanSale));
  const others = links.filter(s => s !== list);
  const may = others.some(s => s.event);
  return '<div class="storeLinks"><strong>Asking prices · Sep 5–6, 2026</strong><br>' +
    listLink({ ...list, term: '' }) + '<p>Prices could change. Condition unknown.</p>' +
    '<details><summary>Older comparisons</summary>' +
    (may ? '<p>The May sale charged admission and sold items as-is. ' +
      (item.id === catalogId(956) ? 'Microwaves shared a price with other appliances.' : 'Mini fridges had a separate price.') + '</p>' : '') +
    others.map(listLink).join('<br>') + '</details></div>';
}

const kitchenSearches = new Map();
function kitchenPreset(key, terms, aliases = [], specific = false) {
  const id = catalogId(key);
  const preset = { id, terms, scoped: true, check: itemTips.get(id) };
  indexExample(preset, aliases);
  if (!specific) {
    if (!kitchenSearches.has(id)) kitchenSearches.set(id, []);
    kitchenSearches.get(id).push(preset);
  }
}
kitchenPreset(901, '2 slice toaster', ['two slice toaster']);
kitchenPreset(902, '4 slice toaster', ['four slice toaster']);
for (const n of [10, 12]) {
  kitchenPreset(907, n + ' cup drip coffee maker', [n + ' cup drip coffeemaker']);
  kitchenPreset(907, n + ' cup drip coffee maker glass carafe', [n + ' cup drip coffee maker with glass carafe'], true);
}
for (const n of [500, 700]) {
  for (const type of ['blender', 'countertop blender', 'countertop blender with pitcher']) {
    kitchenPreset(913, n + ' watt ' + type, [n + 'w ' + type, n + ' w ' + type], type !== 'blender');
  }
}
function quartPreset(key, n, name, specific = false) {
  const forms = [name];
  if (name.includes('stainless')) forms.push(name.replace('stainless', 'stainless steel'));
  if (name === 'Crock Pot') forms.push('crockpot');
  const aliases = forms.flatMap(form => [' quart ', ' qt ', 'qt '].map(unit => n + unit + form));
  kitchenPreset(key, aliases[0], aliases.slice(1), specific);
}
for (const n of [4, 5, 6]) {
  quartPreset(917, n, 'slow cooker');
  quartPreset(917, n, 'manual slow cooker', true);
  quartPreset(917, n, 'Crock Pot', true);
}
for (const n of [2, 3]) {
  quartPreset(721, n, 'saucepan');
  for (const type of ['saucepan with lid', 'stainless saucepan', 'stainless saucepan with lid'])
    quartPreset(721, n, type, true);
}
for (const n of [3, 5]) {
  quartPreset(792, n, 'mixing bowl');
  quartPreset(792, n, 'stainless mixing bowl', true);
}
for (const n of [10, 10.25, 11, 12]) {
  kitchenPreset(704, n + ' inch cast iron skillet', [n + ' in cast iron skillet'], n !== 10 && n !== 12);
  kitchenPreset(704, n + ' inch cast iron pan', [n + ' in cast iron pan'], true);
}
for (const [key, sizes, unit, material, name] of [
  [801, [10, 11], 'inch', 'stoneware', 'dinner plate'],
  [859, [8, 12], 'oz', 'ceramic', 'coffee cup'],
  [806, [5, 6], 'inch', 'stoneware', 'cereal bowl'],
]) {
  for (const n of sizes) {
    const size = n + ' ' + unit + ' ';
    const alt = n + (unit === 'oz' ? ' ounce ' : ' in ');
    kitchenPreset(key, size + name, [alt + name]);
    const piece = material + ' ' + name;
    kitchenPreset(key, 'single ' + size + piece, [size + piece, alt + piece], true);
  }
}
// Keep the capacity on the dish separate from its outside dimensions.
itemTips.set(catalogId(725), 'Match the capacity and lid. Check for rust or chips in the enamel.');
itemTips.set(catalogId(727), 'Check the mark underneath, the rim and the lid. Skip listings for just a lid.');
itemTips.set(catalogId(755), 'Look underneath for the size. Match the material and check for scratches or chips.');
function cookware(key, size, name, brand = '', show = false) {
  for (const lid of ['', ' with lid']) {
    const terms = (brand ? brand + ' ' : '') + size + ' quart ' + name + lid;
    const aliases = [];
    const brands = brand === 'CorningWare' ? [brand, 'Corning Ware'] : [brand];
    const types = name === 'casserole dish' ? [name, 'casserole'] : [name];
    for (const label of brands) for (const type of types) for (const unit of [' quart', ' qt', 'qt']) {
      const capacity = size + unit;
      aliases.push([label, capacity, type].filter(Boolean).join(' ') + lid);
      if (label) aliases.push([capacity, label, type].join(' ') + lid);
    }
    kitchenPreset(key, terms, aliases, !show || !!lid);
  }
}
for (const n of [5, 6]) {
  cookware(725, n, 'Dutch oven', '', true);
  cookware(725, n, 'cast iron Dutch oven');
  cookware(725, n, 'enameled Dutch oven');
}
cookware(725, 6, 'Dutch oven', 'Lodge');
for (const n of [1.5, 2, 2.5, 3]) {
  cookware(727, n, 'casserole dish', '', n === 2 || n === 3);
  if (n === 1.5 || n === 2.5) cookware(727, n, 'casserole dish', 'CorningWare');
}
for (const n of [2, 3]) {
  cookware(755, n, 'glass baking dish');
  cookware(755, n, 'baking dish', 'Pyrex');
}
for (const [a, b] of [[8, 8], [9, 13]]) {
  for (const pyrex of [false, true]) {
    const size = a + ' x ' + b;
    const terms = pyrex ? 'Pyrex ' + size + ' baking dish' : size + ' glass baking dish';
    const aliases = [];
    for (const [w, h] of [[a, b], [b, a]]) for (const join of [' x ', 'x', ' by ', ' × ', '×']) {
      const dimensions = w + join + h;
      if (pyrex) aliases.push('Pyrex ' + dimensions + ' baking dish', dimensions + ' Pyrex baking dish');
      else aliases.push(dimensions + ' glass baking dish');
    }
    kitchenPreset(755, terms, aliases, pyrex);
  }
}
function kitchenDetail(item, example, stores, reviewing) {
  const options = example ? [example] : kitchenSearches.get(item.id);
  const other = reviewing ? '' : item.id === 'DV-00901'
    ? '<button class="back" type="button" id="fourSlice">Four slices? →</button>'
    : item.id === 'DV-00902' ? '<button class="back" type="button" id="otherToaster">← Other toasters</button>' : '';
  const any = item.id === 'DV-00902' ? '' :
    '<a class="kitchenAll" href="' + soldSearch(item) +
    '" target="_blank" rel="noopener noreferrer">Other sizes and models ↗</a>';
  const backup = !stores ? '' : shopItems.has(item.id) ? stores :
    '<details><summary>Older shop prices' + (item.id === 'DV-00901' ? ' · May 16, 2026 sale' : ' · 2025 list') +
    '</summary>' + stores + '</details>';
  return '<div class="detailTitle">' + icon(item) + '<h2 id="detailName" tabindex="-1">' + esc(item.name) + '</h2></div>' +
    '<p>' + esc(tip(item)) + '</p>' +
    '<section class="kitchen" aria-labelledby="kitchenHeading"><strong id="kitchenHeading">Find similar sales on eBay</strong>' +
    '<div class="kitchenLinks">' + options.map(exampleLink).join('') + '</div>' +
    '<div class="kitchenOther">' + any + other + '</div>' +
    '<div role="status" id="searchNote"></div></section>' +
    '<p class="caption">Check Used and Sold. Match size, wear and sale date. Skip sets, parts and offers with a hidden price.</p>' +
    backup +
    '<details><summary>How do I choose a value?</summary><p>Look for the same features and accessories. If several sales are close matches, start with the middle price. ' +
    'Leave out separate shipping charges. Skip prices that could include costly delivery. Keep the sale date, price and condition.</p></details>' +
    '<details><summary>What if nothing matches?</summary><p>Think of what a local shopper would pay for one like yours. ' +
    'A nearby shop’s tag can help, even if the buyer might pay less. You can also save the item for later.</p></details>';
}
// A click is a search selection, never evidence of a purchase or a successful page load.
function wireKitchen(item, example, reviewing) {
  if ($('fourSlice')) $('fourSlice').onclick = () => openDetail(byId.get('DV-00902'), null);
  if ($('otherToaster')) $('otherToaster').onclick = () => openDetail(byId.get('DV-00901'));
  wireSearchNote(item, example, reviewing);
}
function wireSearchNote(item, example, reviewing) {
  const note = $('searchNote');
  $('detailContent').querySelectorAll('.kitchen a').forEach(link => {
    const terms = new URL(link.href).searchParams.get('_nkw');
    link.onclick = () => {
      const selected = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const text = 'eBay search selected ' + selected + ' · ' + terms + '.';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'back';
      button.textContent = 'Add search to my notes';
      note.replaceChildren(document.createTextNode(terms + ' · ' + selected), button);
      const prior = reviewing ? $('why').value : separateDraft(item.id, example) ? '' : drafts.get(item.id)?.why || '';
      const combined = prior ? prior + '\n' + text : text;
      if (prior.split('\n').includes(text)) note.replaceChildren('This search is already in your notes.');
      else if (combined.length > $('why').maxLength) note.replaceChildren('Your notes are full. Keep a copy of the sale separately.');
      button.onclick = () => {
        $('detail').close();
        if (!reviewing) start(item, false, -1, example);
        $('optional').open = true;
        $('why').value = combined;
        $('why').dispatchEvent(new Event('input', { bubbles: true }));
        $('why').focus();
        $('why').setSelectionRange(combined.length, combined.length);
        $('why').scrollIntoView({ block: 'center' });
      };
    };
  });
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
  if (gearByItem.has(id) || hockeyGroups.has(id))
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
  example ??= defaultHockey(id);
  return booked.has(id) && (example?.scoped || saved?.scoped) && saved !== example;
}
function separateDraft(id, example) {
  return drafts.has(id) && differentSearch(id, example);
}
// The local calendar day matters near midnight. Keep a report's freshness
// screen separate from the sale dates and amounts entered by the donor.
function localDay() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function firstGiftDay(item) {
  if (golfReports.has(item.id)) return golfIndex.attribution.published;
  if (filmReports.has(item.id)) return filmIndex.attribution.published;
  if (gpuReports.has(item.id)) return graphicsIndex.attribution.checked;
  if (cameraReports.has(item.id)) return cameraIndex.attribution.updated;
  return item.b?.date_checked;
}
function inPeriod(item, date, today = localDay()) {
  const first = firstGiftDay(item);
  if (!first) return true;
  if (today < first) return false;
  if (!date) return true;
  if (date < first || date > today || date > '2026-12-31') return false;
  if (golfReports.has(item.id)) return date <= golfIndex.attribution.through;
  if (filmReports.has(item.id)) return date <= filmIndex.attribution.through;
  if (gpuReports.has(item.id)) return date <= graphicsIndex.attribution.through;
  return !item.b || Date.parse(date) - Date.parse(first) < 90 * 86400000;
}
function comparisonBlock(item, date, grade) {
  const first = firstGiftDay(item);
  if (!first) return '';
  const today = localDay();
  if (!inPeriod(item, date, today)) {
    if (date && date > today) return 'That donation date is still ahead. Check the date or save a draft.';
    if (date && date < first)
      return 'Your gift was before the ' + day(first) + ' comparison. Look for sales closer to your donation date.';
    return 'This report covers gifts from ' + day(first) + ' through Dec 31, 2026, up to today.';
  }
  if (grade === 'Other') return 'This report doesn’t cover “Other” condition. Look for a sale with similar wear or damage.';
  return '';
}
function brandAction(item) {
  const draft = drafts.get(item.id);
  if (comparisonBlock(item, draft?.date, draft?.grade)) return draft ? 'Draft →' : 'View →';
  return priceRange(item.b);
}
// Ordinary single printed copies only. Neither the donor's title nor an ISBN goes in a URL.
const printBooks = new Set([
  ...items.filter(i => ['BOA', 'BOB', 'BOC'].includes(i.group_id) &&
    !['DV-00118', 'DV-00144'].includes(i.id)).map(i => i.id),
  'DVX-00286', 'DVX-00287',
]);
function bookComparison(i) {
  const study = i.group === groups.BOC;
  return `<section id="bookComparison">
    <h3>Find a copy like yours</h3>
    <p><a href="${soldSearch(i)}" rel="noopener noreferrer" target="_blank">Check sold listings on eBay ↗</a></p>
    <p>Replace the search with the title, author and format, like “paperback.” Check that Used and Sold are still selected.</p>
    <p>Look for one copy of the same edition with similar wear, sold near your donation date. ${study
      ? 'Check the edition year, missing pages and whether access codes still work.'
      : 'Skip sets, signed copies and special editions.'}</p>
    <details><summary>Have the book or an order record?</summary>
      <p>Look for the ISBN by the back cover barcode, on the copyright page or in your order history. Try that number in your search.</p>
      ${study ? '' : `<p>Already use the PangoBooks app? Its <a href="https://www.pangobooks.com/help/article/16112896-how-do-i-know-what-to-price-my-book-get-price" target="_blank" rel="noopener noreferrer">Get Price instructions ↗</a> show how to scan a book. Look for sold copies. Live listings show what sellers ask.</p>`}
    </details>
    <details><summary>Which price fits?</summary>
      <p>${study ? 'If you gave an older edition, a sale of that edition with similar highlighting is a better match than the newest edition.' :
        'For a paperback with a creased spine, favor a copy with similar creases over a pristine copy.'}
        With several equally close sales, start in the middle. Keep a note of the source, date and price.</p>
      <p>Check shipping separately. A seller may have accepted less. Use a sale in the calculation only if you know what the buyer paid.</p>
    </details>
  </section>`;
}

function openDetail(i, parent = null, example = null, reviewing = false) {
  example ??= defaultHockey(i.id);
  const choices = comparisonChoices.get(i.id);
  const styles = appliances.get(i.id);
  if (!example && styles?.length === 1) example = styles[0];
  shown = i;
  shownExample = example;
  const b = i.b;
  const camera = cameraReports.get(i.id);
  $('kind').textContent = example?.toddler ? 'Toddler · ' + i.name : camera ? 'Camera · October 2026' : b ? tags[b.type][0] + ' · Used' : 'Item guide';
  const pair = b?.type === 'Jeans' || i.id === 'DV-01421';
  $('estimate').hidden = reviewing;
  $('returnEstimate').hidden = !reviewing;
  $('keep').hidden = reviewing || differentSearch(i.id, example);
  const draft = drafts.get(i.id);
  const giftDate = reviewing ? $('day').value : draft?.date || '';
  const grade = reviewing ? $('condition').value : draft?.grade;
  const blocked = comparisonBlock(i, giftDate, grade);
  $('keep').textContent = booked.has(i.id) ? 'Remove bookmark' : 'Save for later';
  $('estimate').textContent = drafts.has(i.id) && !separateDraft(i.id, example) ? 'Continue estimate →' : 'Set my estimate →';
  const stores = reviewing && !example && styles?.length > 1 ? '' : storeLinks(i, example);
  const afterSales = !example?.toddler && (example || storesById.get(i.id)?.some(s => s.grouped));
  const gpu = gpuReports.get(i.id);
  const film = filmReports.get(i.id);
  const golfDirectory = !reviewing && golfItems.length && ['DV-00436', 'DV-00438'].includes(i.id);
  const club = golfReports.get(i.id);
  if (i.id === childBike) {
    const match = example?.scoped ? example : null;
    const links = matchingStores(i.id, match).filter(s => s.inventory);
    const terms = match?.terms || 'kids bicycle';
    $('detailContent').innerHTML =
      '<div class="detailTitle"><h2 id="detailName" tabindex="-1">' + esc(i.name) + '</h2></div>' +
      (reviewing ? (match ? '<strong>' + esc(terms) + '</strong>' : '') : comparisonPicker(i.id, match)) +
      '<p>' + esc(bikeTip) + '</p>' + recallCheck(i.id) +
      '<p><a href="' + soldUrl(terms) + '" target="_blank" rel="noopener noreferrer">Check sold listings on eBay ↗</a></p>' +
      '<p>Favor a similar sale near your donation date. Check the model year, gears and shipping.</p>' +
      '<div class="storeLinks"><strong>Shop asking prices</strong><br>' +
      links.map(s => listLink(s) + '<p>' + esc(s.note) + '</p>').join('') +
      '<small>Stock changes. Check for temporary discounts. Buyers may pay less.</small></div>' +
      (match ? '' : '<details><summary>Older background</summary>' +
        matchingStores(i.id).filter(s => s.historical).map(listLink).join('') + '</details>');
  } else if (flatware.has(i.id)) {
    const { options, check } = flatware.get(i.id);
    const pieces = example?.flatwareSet ? example.pieces : 0;
    const pick = '<label class="matchPicker">Compare<select id="flatwareUnit"><option value="">Single piece</option>' +
      options.map(o => '<option value="' + o.pieces + '"' + (o === example ? ' selected' : '') +
        '>Set of ' + o.pieces + '</option>').join('') + '</select></label>';
    $('detailContent').innerHTML =
      '<div class="detailTitle"><h2 id="detailName" tabindex="-1">' + esc(i.name) + '</h2></div>' +
      (reviewing ? '<strong>' + (pieces ? 'Set of ' + pieces : 'Single piece') + '</strong>' : pick) +
      '<p>' + (pieces ? 'Compare all ' + pieces + ' matching pieces together. ' : 'Compare one piece at a time. ') + check + '</p>' +
      '<p><a href="' + soldUrl(pieces ? example.terms : 'single ' + i.name.toLowerCase()) +
      '" target="_blank" rel="noopener noreferrer">Check sold listings on eBay ↗</a></p>' +
      '<p>Look for the same material and wear near your donation date. Skip mixed lots. Do not add shipping.</p>' +
      '<details><summary>Which price fits?</summary><p>Favor a close match with a known payment. A seller may have accepted less. ' +
      'With several equally close sales, start in the middle. A set can sell for more or less than the pieces sold separately.</p></details>' +
      (pieces ? '' : stores);
  } else if (beddingPairs.has(i.id)) {
    const isPair = !!example?.linenPair;
    const pick = '<label class="matchPicker">Compare<select id="matchType">' +
      '<option value="">Single</option><option value="0"' + (isPair ? ' selected' : '') +
      '>Matching pair</option></select></label>';
    $('detailContent').innerHTML =
      '<div class="detailTitle"><h2 id="detailName" tabindex="-1">' + esc(i.name) + '</h2></div>' +
      (reviewing ? '<strong>' + (isPair ? 'Matching pair' : 'Single') + '</strong>' : pick) +
      (isPair ? '<p>' + esc(example.check) + '</p>' : reviewing ? '<p>Compare one piece.</p>' :
        '<p>Compare one piece. For two matching pieces, choose “Matching pair” above.</p>') +
      '<div class="storeLinks"><strong>Shop asking prices</strong><br>' +
      matchingStores(i.id, example).map(listLink).join('<br>') +
      '<p>Date and wear unknown. Match size, fabric, stains and thinning.</p></div>' +
      '<p><a href="' + soldUrl(isPair ? example.terms : 'single ' + i.name.toLowerCase()) +
      '" target="_blank" rel="noreferrer">Check sold listings on eBay ↗</a></p>' +
      '<p>Look for the same number of pieces near your donation date. Check shipping separately.</p>';
  } else if (club) {
    $('kind').textContent = 'Golf · Shop listings';
    golfDetail(i, club, giftDate, grade);
  } else if (i.id === laptopId || i.mac) {
    $('detailContent').innerHTML = laptopDetail(i, reviewing);
    for (const button of $('detailContent').querySelectorAll('[data-mac]'))
      button.onclick = () => openDetail(byId.get(button.dataset.mac));
    if ($('manualLaptop')) $('manualLaptop').onclick = () => $('estimate').click();
    if ($('otherLaptop')) $('otherLaptop').onclick = () => {
      openDetail(byId.get(laptopId));
      const button = $('detailContent').querySelector('[data-mac="' + i.id + '"]');
      button.closest('details').open = true;
      button.focus();
    };
  } else if (i.styleKey) {
    $('kind').textContent = 'Style search';
    $('detailContent').innerHTML = styleDetail(i);
  } else if (film) {
    $('kind').textContent = 'Film · Nov 2026';
    filmDetail(i, film, giftDate, grade, parent);
  } else if (gpu) {
    $('kind').textContent = 'GPU · Dec 2026';
    gpuDetail(i, gpu, giftDate, grade);
  } else if (recordingFormats.has(i.id)) {
    const format = recordingFormats.get(i.id);
    const vinyl = ['DV-00161', 'DV-00162', 'DV-00163'].includes(i.id);
    const options = [...recordingFormats].map(([id, row]) =>
      '<option value="' + id + '"' + (id === i.id ? ' selected' : '') + '>' + row.label + '</option>').join('');
    $('detailContent').innerHTML = `
      <div class="detailTitle">${icon(i)}<h2 id="detailName" tabindex="-1">${format.label}</h2></div>
      ${reviewing ? '' : '<label>Format<select id="recordFormat">' + options + '</select></label>'}
      <p>${format.check}</p>
      <p><a href="${soldUrl(format.terms)}" target="_blank" rel="noopener noreferrer">Compare sold copies on eBay ↗</a></p>
      <p class="caption">Add the artist and title there. If you haven’t played yours, look for untested copies.</p>
      ${stores}
      <details><summary>Which price fits?</summary>
        <p>${vinyl ? 'For a collectible pressing, match the label and catalog number. Skip general store prices.' :
          'Match the edition and playback quality. Skip mixed lots and audiobooks.'}
          If three sales near your donation date fit equally well, start with the middle price.</p>
      </details>`;
    if (!reviewing) $('recordFormat').onchange = e => {
      openDetail(byId.get(e.target.value));
      $('recordFormat').focus({ preventScroll: true });
    };
  } else if (i.id === jigsawId) {
    const terms = example?.puzzle ? example.terms : i.name;
    $('detailContent').innerHTML = `
      <div class="detailTitle">${icon(i)}<h2 id="detailName" tabindex="-1">Jigsaw puzzle</h2></div>
      <p>${esc(example?.check || 'Match the picture, piece count and box. If you haven’t checked for missing pieces, say so.')}</p>
      ${reviewing ? (example ? '<strong>' + esc(terms) + '</strong>' : '') : comparisonPicker(i.id, example)}
      <p><a href="${soldUrl(terms)}" target="_blank" rel="noopener noreferrer">Check sold listings on eBay ↗</a></p>
      <p>Add the brand and title there. If yours was unchecked, look for unchecked copies.</p>
      ${stores}
      <details><summary>Which price fits?</summary>
        <p>Favor a similar puzzle sold near your donation date. When several sales are equally close, start in the middle. A count alone can miss duplicate pieces.</p>
      </details>`;
  } else if (i.id === 'DV-00181' || i.id === 'DV-00193') {
    const single = i.id === 'DV-00181';
    $('detailContent').innerHTML = `
      <div class="detailTitle">${icon(i)}<h2 id="detailName" tabindex="-1">${single ? 'Movie DVD' : 'Boxed DVD set'}</h2></div>
      ${reviewing ? '' : '<button type="button" class="back" id="switchDvd">' +
        (single ? 'Gave a boxed set?' : 'Gave one movie?') + '</button>'}
      <p>${single ? 'For one used movie that plays, with its case.' : 'For a complete set in its box, with every disc working.'}</p>
      ${stores}
      <h3>Find a closer match</h3>
      <p><a href="${soldSearch(i)}" rel="noopener noreferrer" target="_blank">Check sold listings on eBay ↗</a></p>
      <p>Search by title and edition. ${single ? 'Match the case and playback. Skip bundles.'
        : 'Match the box and every disc.'} Favor a similar sale near your donation date. Skip prices that include shipping.</p>
      <details><summary>What if I can’t find a sale?</summary>
        <p>If the shops resemble your local market, compare their regular prices for context. Neither list accounts for your copy’s wear. Note why your estimate fits or save without a price.</p>
      </details>`;
    if (!reviewing) $('switchDvd').onclick = () => openDetail(byId.get(single ? 'DV-00193' : 'DV-00181'));
  } else if (printBooks.has(i.id)) {
    $('detailContent').innerHTML = `
      <div class="detailTitle">${icon(i)}<h2 id="detailName" tabindex="-1">${esc(i.name)}</h2></div>
      ${bookComparison(i)}
      ${stores || '<p class="caption">No shop prices here yet. You can save this book and come back to it.</p>'}
      <details><summary>What if I can’t find a sale?</summary>
        <p>Think about what a local secondhand shop charges for that kind of book in similar condition. A tag is an asking price. If you’re unsure, leave your estimate blank and save a draft.</p>
      </details>`;
  } else if (hockeyGroups.has(i.id)) {
    $('detailContent').innerHTML = hockeyDetail(i, example, reviewing);
    wireHockey(i, example, reviewing);
  } else if (dormSales.has(i.id)) {
    $('detailContent').innerHTML = dormDetail(i, example, stores);
    wireSearchNote(i, example, reviewing);
  } else if (kitchenSearches.has(i.id)) {
    $('detailContent').innerHTML = kitchenDetail(i, example, stores, reviewing);
    wireKitchen(i, example, reviewing);
  } else $('detailContent').innerHTML = `
    ${parent ? '<button class="back" id="returnToType">← Back to ' + esc(parent.name) + '</button>' : ''}
    <div class="detailTitle">${icon(i)}<h2 id="detailName" tabindex="-1">${esc(example?.toddler ? example.label : i.name)}</h2></div>
    ${recallCheck(i.id)}
    ${garmentPages.has(i.id) ? stores : ''}
    ${reviewing ? '' : stylePicker(i)}
    ${reviewing || example?.toddler ? '' : brandOptions(i) + applianceChoice(i, example) + comparisonPicker(i.id, example)}
    ${reviewing && example && !example.toddler ? '<strong>' + esc(example.terms) + '</strong>' : ''}
    ${!reviewing && hasModelPicker(i.id) ? (hasFilmPicker(i.id) ? filmOptions() : cameraOptions()) : ''}
    ${camera && !blocked ? cameraSummary(camera) : ''}
    ${blocked ? '<p class="note">' + esc(blocked) + '</p>' :
      b
        ? `${b.item === 'bag' ? '<p class="context"><strong>Brand comparison only.</strong> We don’t know which styles, sizes or conditions these sales covered.</p>' : ''}
    <div class="priceBand"><div><small>Middle half of sales</small><b>${priceRange(b)}</b></div><div><small>eBay median</small><b>${short(b.median_cents)}</b></div></div>
    <p class="caption">${b.sales_count} reported eBay sales · 90 days before ${day(b.date_checked)} · <a href="https://getmustgo.com/data" target="_blank" rel="noreferrer">Mustgo ↗</a></p>
    <p class="caption">For gifts from ${day(b.date_checked)} through Dec 31, 2026. Condition and shipping are unverified.</p>`
        : golfDirectory || choices || stores || i.brands.length || example || musicIds.has(i.id) || camera || hasModelPicker(i.id)
          ? ''
          : '<p class="note">No shop price here yet. Compare similar sold items below, or save a draft.</p>'
    }
    ${golfDirectory ? '<p><button type="button" class="back" id="findGolf">Compare shop asking prices by model →</button></p>' : ''}
    ${musicIds.has(i.id) ? instrumentGuide(example) : ''}
    ${afterSales || garmentPages.has(i.id) ? '' : stores}
    <h3>What to compare</h3>
    <p>${camera ? 'Check the lens, zoom, flash and screen. Match wear and included batteries, charger and accessories. Skip bundles or cameras sold for parts.' : esc(example?.check || tip(i))}</p>
    ${i.id === 'DV-01956' && example ? '<p><a href="https://www.lego.com/en-us/service/building-instructions" target="_blank" rel="noopener noreferrer">Check the LEGO instructions ↗</a></p>' : ''}
    ${['Sony PSP 1000', 'Sony PSP 2000'].includes(example?.terms)
      ? '<p class="caption">We removed a report with possible imports. Check the region and working condition of each sale.</p>' : ''}
    ${example?.display ? '<p class="caption">This search covers multiple sizes. Check the diagonal in each sale.</p>' : ''}
    ${example?.report ? systemLinks(example) : salesOptions(i, example)}
    ${specialtyClothes.has(i.id) ? '<p class="caption">Check that Used and Sold are selected. Skip new pieces and mixed lots.</p>' : ''}
    ${choices && !example?.report ? '<p class="caption">On eBay, check that Used and Sold are still selected. Match the date of your gift. Shipping may be extra and accepted offers can be lower.</p>' : ''}
    ${modelsByItem.has(i.id) && !hardwareIds.has(i.id) && !musicIds.has(i.id) ? '<p class="caption">Compare buyer payments. Trade-in offers can change after inspection.</p>' : ''}
    ${example?.toddler ? '<p>Skip lots and new stock. Check the sale date and shipping. A buyer may have paid less.</p>' : choices ? '' : styles ? '<p>Favor a similar local sale near your donation date. Check what the buyer paid.</p>' :
      '<p>Match the quantity and wear near your donation date. Check shipping separately. A seller may have accepted a lower offer.</p>'}
    ${(choices || example?.everyday) && example && stores ? '<p class="caption">These shops list the general category. Check whether the same model or edition is included.</p>' : ''}
    ${afterSales && !garmentPages.has(i.id) ? stores : ''}
    ${b && !blocked ? `<details><summary>Can I use the eBay median?</summary><p>Use it as a cross-check. We don’t apply a flat discount. We can’t verify condition, shipping or location for each sale. Give more weight to a closer match in model and wear, even outside this range.</p></details>` : ''}
    <details><summary>What if I have no other prices?</summary><p>Start with what you remember similar items costing at a local thrift shop. Would a buyer pay more or less for yours because of its condition or what’s included? Jot down what you remember and why you chose your amount. If you’re unsure, leave the value blank and save a draft in this tab.</p></details>
    ${example?.toddler ? '<details><summary>How do I choose between prices?</summary><p>Favor a sale in the same size and condition near your donation date. If several match equally well, start in the middle. Keep a copy of the prices you used.</p></details>' : choices ? comparisonAdvice(i.id) : styles
      ? '<details><summary>How do I choose between prices?</summary><p>A local buyer picked up a used machine like yours. A dealer offers the same model with delivery and a warranty. If you donated just the machine, give the local sale more weight.</p></details>'
      : `<details><summary>How do I choose between prices?</summary><p>One close sale can be a starting point. With several equally good matches, start in the middle. Favor a closer match whether it’s higher or lower.</p><p><b>Fictional example</b> · ${pair ? 'A pair like yours sold for $14. A more worn pair has a $9 shop tag. We’d start at $14 because the wear matches and a buyer paid that price.' : 'A buyer paid $8 for a toaster matching the donated one. A newer toaster has a $12 tag. We’d start at $8 because the model and wear match and someone paid that price.'}</p></details>`}`;
  if ((camera || b) && !blocked) {
    const band = $('detailContent').querySelector('.priceBand');
    if (band) {
      const holder = document.createElement('div');
      offerComparisonCopy(holder, i.id);
      band.nextElementSibling.after(holder);
    }
  }
  $('detailContent').append($('feedbackTemplate').content.cloneNode(true));
  $('feedbackId').textContent = i.id;
  if ($('findGolf')) $('findGolf').onclick = () => {
    $('detail').close();
    selectCategory('Golf');
    $('resultTitle').focus();
  };
  if ($('namedStyle')) $('namedStyle').onchange = (event) => {
    const selected = byId.get(event.target.value);
    if (!selected || !stylesByBrand.get(i.id).includes(selected)) return;
    openDetail(selected);
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'back';
    back.id = 'backToBrand';
    back.textContent = '← Back to ' + i.name;
    back.onclick = () => {
      openDetail(i, parent);
      $('namedStyle').focus({ preventScroll: true });
    };
    $('detailContent').prepend(back);
  };
  if ($('flatwareUnit')) $('flatwareUnit').onchange = (event) => {
    const preset = flatware.get(i.id).options.find(o => o.pieces === Number(event.target.value));
    openDetail(i, parent, preset || null);
    $('flatwareUnit').focus({ preventScroll: true });
  };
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
  [906, 'single serve pod coffee maker'],
  [941, '3.2 cu ft mini fridge'],
  [956, '700 watt countertop microwave'],
  [979, 'bagless upright vacuum cleaner'],
  ...Array.from(kitchenSearches, ([id, choices]) => [id, choices[0].terms]).filter(([id]) => id !== 'DV-00902'),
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
    const preset = container === 'start' ? searchExample(norm($('q').value)) : booked.get(id);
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
  clearSaleChoice();
  $('personalName').setCustomValidity('');
  $('personalName').disabled = $('personalLabel').hidden = true;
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
  refreshMarks();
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
$('addPersonal').onclick = $('listPersonal').onclick = startPersonal;
function startPersonal() {
  // Personal items only exist in entries. Never insert them into the guide or its search index.
  start({ personal: true, name: '' });
}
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
  $('personalLabel').hidden = $('personalName').disabled = !item.personal;
  $('personalName').value = item.personal ? item.name : '';
  $('personalName').setCustomValidity('');
  const leaveBlank = item.personal || recordingFormats.has(item.id) || item.id === childBike || flatware.has(item.id) || beddingPairs.has(item.id) || item.id === jigsawId || golfReports.has(item.id) || hockeyGroups.has(item.id) || item.id === laptopId || !!item.mac;
  $('unsetCondition').hidden = !leaveBlank;
  if (!demo) $('condition').value = old?.grade ?? (leaveBlank ? '' : 'Medium');
  $('item').classList.toggle('practice', demo);
  $('toast').style.display = item.id === 'DV-00901' ? 'block' : 'none';
  $('optional').hidden = demo;
  $('extras').hidden = $('unit').hidden = $('duty').hidden = demo;
  $('again').hidden = !demo;

  $('cancel').hidden = demo;
  brand = old?.brand || item.b || null;
  const isPair = !!currentExample?.linenPair;
  const setSize = currentExample?.flatwareSet ? currentExample.pieces : 0;
  const piece = flatware.has(item.id);
  $('unit').textContent = setSize ? 'per set of ' + setSize : piece ? 'per piece' : isPair ? 'per pair' : 'per item';
  $('qtyLabel').textContent = setSize ? 'Number of sets' : isPair ? 'Number of pairs' : 'Quantity';
  $('priceUnit').textContent = setSize ? 'one set of ' + setSize : piece ? 'one piece' : isPair ? 'one pair' : 'one item';
  $('title').textContent = item.personal ? 'Your own item' : setSize || isPair || currentExample?.toddler || currentExample?.hockey ? currentExample.label : recordingFormats.get(item.id)?.label || item.name;
  $('savedSearch').textContent = currentExample ? 'Comparison search · ' + currentExample.terms : '';
  $('savedSearch').hidden = !currentExample || !!setSize || isPair;
  $('demoLabel').hidden = !demo;
  $('reviewPrices').hidden = demo || !!item.personal;
  $('back').textContent = '← Find another item';

  $('day').value = old?.date || '';
  if (!demo) (old?.examples || []).forEach(addExample);
  $('pieceRecord').hidden = item.id !== jigsawId;
  $('pieceState').value = item.id === jigsawId ? old?.pieces || '' : '';
  $('optional').open = !!(old && (old.date || old.why || old.pieces || old.examples.length));
  $('amount').value = demo ? '8' : old?.amount || '';
  $('qty').value = old?.qty || 1;
  const picker = $('setQty');
  $('setPicker').hidden = picker.disabled = !setSize;
  picker.replaceChildren();
  if (setSize) {
    for (let n = 1; n <= 12; n++) picker.add(new Option(setCount(n, setSize), String(n)));
    picker.add(new Option('Other quantity', 'other'));
    picker.value = Number($('qty').value) <= 12 ? $('qty').value : 'other';
  }
  $('qtyLabel').parentElement.hidden = !!setSize && picker.value !== 'other';
  $('why').value = old?.why || '';
  $('amount').setCustomValidity('');
  $('why').setCustomValidity('');
  $('save').textContent = demo ? 'Try my own item →' : idx >= 0 ? 'Update my list →' : 'Add to my list →';

  show('item');
  $('title').focus({ preventScroll: true });
  scaleKey = '';
  update();
  if (old?.confirmed && !$('saleMath').hidden) {
    const pick = $('closestSale');
    if (old.closest != null) pick.value = String(old.closest);
    $('sameMatch').checked = old.closest == null || pick.value === String(old.closest);
    update();
  }
  dirty = false;
}
$('form').addEventListener(
  'invalid',
  (e) => {
    if ($('optional').contains(e.target)) $('optional').open = true;
  },
  true,
);
function clearSaleChoice() {
  $('sameMatch').checked = false;
  $('saleChoice').hidden = true;
  $('closestSale').replaceChildren();
}
function addExample(v = {}) {
  clearSaleChoice();
  const box = document.createElement('div');
  box.className = 'entry';
  box.innerHTML =
    '<label>Price<div class="cash"><input class="price" inputmode="decimal" maxlength="10" placeholder="Price" required></div></label><label>Source<select class="kind" required><option value="">Choose</option>' +
    sources.map((s, k) => '<option value="' + k + '">' + s + '</option>').join('') +
    '</select></label><label class="date">Price date<input type="date" class="when" required></label><label class="ref">Where and what matched<input class="reftext" maxlength="250" placeholder="Shop or receipt, condition" required></label><button type="button" class="back remove">Remove example</button>';
  // Offer only regular sources here. Past sale notices remain available in the guide.
  const lists = matchingStores(current.id, currentExample).filter((s) => !s.historical && !s.event && !s.grouped);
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
          : '<br>A shop tag shows an asking price. Check wear and when it applied. Keep a dated copy of the row.')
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
    clearSaleChoice();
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
// The donor can compare one payment, or do arithmetic on similar sales only.
function paymentCheck(payments, date, today) {
  if (!date) return 'Add your donation date to compare prices.';
  if (date < '2026-01-01' || date > '2026-12-31' || date > today)
    return 'Check your donation date. Use a 2026 date through today.';
  if (!$('condition').value) return 'Choose the condition before comparing payments.';
  if ($('condition').value === 'Other')
    return 'Check the item’s condition and suitability before relying on a price.';
  const seenNotes = new Set(), seenPrices = new Set();
  for (const s of payments) {
    const note = s.note.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    if (!cents(s.price) || !s.date || !note)
      return 'Add a positive price, payment date and source note for each payment.';
    const age = (Date.parse(date) - Date.parse(s.date)) / 86400000;
    if (!Number.isFinite(age) || age < 0 || age >= 90)
      return 'Use payments from the 90 days ending on your donation date for this comparison.';
    const price = s.date + '/' + cents(s.price);
    if (seenNotes.has(note) || seenPrices.has(price))
      return 'These sales may overlap. Count each sale once. You can still enter your own estimate.';
    seenNotes.add(note);
    seenPrices.add(price);
  }
  return '';
}
function updateSaleMath(all, date) {
  const sales = all.filter(s => s.source === '1');
  const purchases = all.filter(s => s.source === '0');
  const check = $('sameMatch');
  const guide = $('guidance');
  const own = !sales.length && purchases.length === 1;
  let payments = own ? purchases : sales;
  $('middle').textContent = $('matchWords').textContent = guide.textContent = '';
  $('saleMath').hidden = $('goToAmount').hidden = true;
  guide.hidden = demo;
  if (demo || (!sales.length && !purchases.length)) {
    clearSaleChoice();
    guide.hidden = demo || !all.some(s => ['2', '3'].includes(s.source) && cents(s.price));
    if (!guide.hidden) guide.textContent = 'A tag or listing shows an asking price. Keep a photo and note what matched.';
    return [];
  }
  const today = localDay();
  const warning = purchases.length && sales.length < 2 && !own
    ? 'Keep your purchase separate. Compare one payment at a time, or use two or three similar sales.'
    : own && Number($('qty').value) !== 1
      ? 'A used purchase can guide you on that exact item. Compare it separately from other items.'
      : paymentCheck(payments, date, today);
  if (warning) {
    clearSaleChoice();
    guide.textContent = warning;
    return [];
  }
  $('saleMath').hidden = false;
  const pick = $('closestSale');
  if (sales.length > 1) {
    $('saleChoice').hidden = false;
    if (!pick.options.length) {
      pick.add(new Option('Compare all sales', ''));
      sales.forEach((s, i) => pick.add(new Option(
        'Sale ' + (i + 1) + ' · ' + short(cents(s.price)) + ' · ' + day(s.date), String(all.indexOf(s)),
      )));
    }
  }
  const selected = pick.value !== '';
  if (selected) payments = [all[Number(pick.value)]];
  const single = payments.length === 1;
  guide.textContent = (own ? 'Can you start with your receipt?' : single ? 'Is this a close sale?' :
    sales.length === 2 ? 'Show the midpoint of your two sales?' : 'Show the median of your three sales?') +
    (payments.length < all.length ? own ? ' Only your purchase counts.' : ' Only similar sales count.' : '');
  if (selected) guide.textContent = 'Only your chosen sale will appear on the scale.';
  $('matchWords').textContent = own
    ? 'I bought this one item used without a special deal. Its condition and the market stayed the same.'
    : single
      ? 'One used item sold without a special deal. Its features, wear and market match mine.'
      : 'These are separate sales of one item each. They match mine equally well in timing and condition.';
  if (currentExample?.flatwareSet) {
    const size = 'set of ' + currentExample.pieces;
    $('matchWords').textContent = own
      ? 'I bought this used ' + size + ' without a special deal. Its condition and market stayed the same.'
      : single ? 'A similar ' + size + ' sold without a special deal. Its wear and market match mine.'
        : 'Each sale is for one ' + size + '. They match mine equally well in timing and condition.';
  } else if (currentExample?.linenPair) {
    $('matchWords').textContent = own
      ? 'I bought this pair used without a special deal. Its condition and the market stayed the same.'
      : single ? 'One similar pair sold without a special deal. Its wear and market match mine.'
        : 'These are separate sales of one pair each. They match mine equally well in timing and condition.';
  }
  if (!check.checked) return [];
  $('goToAmount').hidden = false;
  if (single) {
    const payment = payments[0];
    const amount = document.createElement('strong');
    amount.textContent = short(cents(payment.price));
    $('middle').append(own ? 'You paid ' : selected ? 'Closest sale you chose · ' : 'Similar item sold for ', amount,
      ' on ' + day(payment.date) + '. Use this as a starting point if it still fits.');
    return payments;
  }
  const amounts = sales.map(s => cents(s.price)).sort((a, b) => a - b);
  const [a, b] = amounts;
  $('middle').textContent = amounts.length === 2
    ? 'Midpoint of your two sales · (' + short(a) + ' + ' + short(b) + ') ÷ 2 = ' +
      short(Math.round((a + b) / 2)) + ((a + b) % 2 ? ' (rounded to the nearest cent)' : '')
    : 'Median of your three sales · ' + amounts.map(short).join(', ') + '. The middle price is ' + short(b) + '.';
  return payments;
}
function update() {
  const d = $('day').value;
  const blocked = !demo && current && comparisonBlock(current, d, $('condition').value);
  $('inspect').textContent = demo
    ? 'Two slices · Works well · Light wear'
    : current?.personal
      ? 'Look online for used items in similar condition that sold near your donation date. Print your list before closing this tab.'
    : current?.id === childBike
      ? 'Compare the bike as you gave it. Check whether the price includes repairs or a warranty.'
    : currentExample?.flatwareSet
      ? 'Enter the price for all ' + currentExample.pieces + ' pieces together. Choose the line that matches your total piece count.'
    : flatware.has(current?.id)
      ? 'Use a price for one piece. Count pieces of the same type and wear.'
    : currentExample?.linenPair
      ? 'For two matching pieces, enter 1 pair. Use the price for both pieces together.'
    : recordingFormats.has(current?.id) ? tip(current)
    : current?.id === jigsawId
      ? 'You can record missing or unchecked pieces under notes. Keep a photo of the box if you have one.'
    : golfReports.has(current?.id)
      ? blocked || 'Check the model, year, club type and wear. A shop may ask more than a buyer pays.'
    : filmReports.has(current?.id)
      ? !blocked
        ? 'Compare the same working camera body without a lens. Use only for gifts Nov 26–Dec 31, 2026.'
        : 'Skip the film camera comparison for this date or condition.'
    : gpuReports.has(current?.id)
      ? !blocked
        ? 'Review prices for a working card donated on its own Dec 26–31, 2026. Choose your own estimate.'
        : 'Skip the graphics card report for this date or condition.'
    : cameraReports.has(current?.id)
      ? blocked
        ? 'Skip the camera comparison. ' + blocked
        : 'Choose your own estimate. Compare only working cameras donated Oct 14–Dec 31, 2026.'
    : !brand
      ? currentExample?.report ? 'Check the version and dates before choosing a value.' : 'Enter your own estimate or save a draft.'
      : blocked
        ? blocked
        : 'eBay · ' +
          priceRange(brand) +
          ' · median ' +
          short(brand.median_cents) +
          ' · Middle half of sales reported ' +
          day(brand.date_checked) +
          '. Use this as background only.';
  const all = data();
  $('draft').hidden = demo || !!current?.personal || edit >= 0 || differentSearch(current?.id, currentExample) || !!$('amount').value.trim();
  $('cancel').hidden = demo || !$('draft').hidden;
  $('paymentHint').hidden = demo || !all.length;
  const confirmed = updateSaleMath(all, d);
  // Only showing asking prices while a paid comparison awaits review can bias the choice.
  const showPins = confirmed.length || !all.some(v => ['0', '1'].includes(v.source));
  $('more').hidden = all.length >= 3;
  for (const row of $('examples').children) {
    row.querySelector('.remove').hidden = false;
    row.querySelector('.when').max = $('day').value || '2026-12-31';
  }
  const val = cents($('amount').value),
    qty = Number($('qty').value);
  const showPieces = (currentExample?.flatwareSet || currentExample?.linenPair) && $('qty').validity.valid;
  $('pieceTotal').hidden = !showPieces || $('qtyLabel').parentElement.hidden;
  $('pieceTotal').textContent = !showPieces ? '' : currentExample.flatwareSet ? setCount(qty, currentExample.pieces) : pairCount(qty);
  const refs = demo
    ? references
    : (showPins ? ($('closestSale').value ? confirmed : all) : [])
        .filter(
          (v) => cents(v.price) && (['2', '3'].includes(v.source) || confirmed.includes(v)) &&
            (!v.date || v.date <= (d || '2026-12-31')),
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
  if (e.target === $('setQty')) {
    const custom = e.target.value === 'other';
    $('qtyLabel').parentElement.hidden = !custom;
    $('qty').value = custom ? '' : e.target.value;
    $('qty').setCustomValidity('');
  }
  if (e.target === $('closestSale')) $('sameMatch').checked = false;
  else if (e.target !== $('sameMatch') && e.target !== $('why') &&
      !(e.target === $('amount') && cents(e.target.value))) clearSaleChoice();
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
  if (!current || current.personal || demo || edit >= 0 || differentSearch(current.id, currentExample) || $('amount').value.trim()) return;
  if (!$('qty').reportValidity()) return;
  drafts.set(current.id, {
    grade: $('condition').value,
    pieces: current.id === jigsawId ? $('pieceState').value : '',
    date: $('day').value,
    qty: $('qty').value,
    why: $('why').value.trim(),
    examples: data(),
    confirmed: $('sameMatch').checked,
    closest: $('sameMatch').checked && $('closestSale').value ? Number($('closestSale').value) : null,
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
  const name = $('personalName').value.trim();
  if (current.personal && !name) return fail($('personalName'), 'Enter the item name.');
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
    pieces: current.id === jigsawId ? $('pieceState').value : '',
    item: current.personal ? { personal: true, name } : current,
    searchPreset: currentExample?.scoped ? currentExample : null,
    brand,
    date: $('day').value,
    examples: data(),
    confirmed: $('sameMatch').checked,
    closest: $('sameMatch').checked && $('closestSale').value ? Number($('closestSale').value) : null,
    amount: $('amount').value,
    qty: Number($('qty').value),
    why: $('why').value.trim(),
  };
  if (edit < 0 && !demo && !current.personal && !differentSearch(current.id, currentExample)) {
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
  const name = x.searchPreset?.flatwareSet || x.searchPreset?.linenPair || x.searchPreset?.toddler || x.searchPreset?.hockey ? x.searchPreset.label : x.brand?.name || recordingFormats.get(x.item.id)?.label || x.item.name;
  return (
    '<section class="card"><div class="row"><h3>' +
    esc(name) +
    '</h3><strong>' +
    usd(total(x)) +
    '</strong></div><p>' +
    (x.item.personal ? 'Your own item · ' : '') +
    (x.date ? day(x.date) + ' · ' : '') +
    (x.searchPreset?.flatwareSet ? setCount(x.qty, x.searchPreset.pieces) + ' · ' :
      x.searchPreset?.linenPair ? pairCount(x.qty) + ' · ' : x.qty + ' × ') +
    usd(cents(x.amount)) +
    (x.searchPreset?.flatwareSet ? ' per set' : x.searchPreset?.linenPair ? ' per pair' : '') +
    '</p>' +
    '<p class="hint">Condition · ' +
    esc(x.grade || 'Not recorded') +
    '</p>' +
    (x.item.id === jigsawId ? '<p class="hint">Pieces · ' + esc(x.pieces || 'Completeness unverified') + '</p>' : '') +
    (x.searchPreset && !x.searchPreset.flatwareSet && !x.searchPreset.linenPair ? '<p class="hint">Search only · ' + esc(x.searchPreset.terms) + '</p>' : '') +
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
        (v, j) =>
          '<p><b>' +
          (x.closest === j ? 'Closest sale you chose · ' : '') +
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
            card(byId.get(id), booked.get(id)) +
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
  const directory = location.hash === '#golf' && golfItems.length ? 'Golf' :
    location.hash === '#graphics' && gpuItems.length ? 'Graphics' :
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
