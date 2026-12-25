const { chromium, webkit } = require('playwright'),
  assert = require('assert/strict');
(async () => {
  const wk = process.argv.includes('--webkit'),
    b = await (wk ? webkit : chromium).launch();
  try {
    for (const width of [390, 1280, 320]) {
      const p = await b.newPage({ viewport: { width, height: 850 }, hasTouch: true }),
        errors = [],
        out = [];
      p.setDefaultTimeout(4500);
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('request', (r) => {
        if (!r.url().startsWith('file:')) out.push(r.url());
      });
      p.on('dialog', (d) => d.accept());
      const click = (id) => p.click('#' + id),
        txt = (id) => p.innerText('#' + id),
        v = (id) => p.inputValue('#' + id),
        set = (id, s) => p.fill('#' + id, s);
      const wide = async () =>
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          'overflow ' + width,
        );
      const base = process.argv.includes('--live') ? 'https://donationvalues.org/' : 'http://127.0.0.1:8000/';
      await p.goto(base + 'guide.html');
      assert.deepEqual(errors, []);
      assert(out.every((x) => x.startsWith(base)));
      out.length = 0;
      await wide();
      assert.match(await txt('resultCount'), /286/);
      await p.click('#browse summary');
      await wide();
      assert.equal(await p.locator('#departments button').count(), 22);
      await p.click('[data-section="pets"]');
      await wide();
      assert.match(await txt('resultTitle'), /Pet supplies/);
      await click('moreNotes');
      await p.click('#notes .openItem');
      assert.match(await txt('detailContent'), /No resale prices/);
      await click('dismiss');
      await click('allPrices');
      await set('q', 'dog crate');
      assert.match(await txt('notes'), /Wire dog crate/);
      await click('clearQuery');
      const indexCheck = await p.evaluate(() => {
        const seen = new Set(),
          priced = new Set(),
          stores = new Set();
        for (const button of document.querySelectorAll('#departments button')) {
          button.click();
          noteLimit = priceLimit = 3000;
          render();
          const cards = document.querySelectorAll('#notes .openItem');
          if (cards.length !== browseData.counts[button.dataset.section]) throw Error(button.dataset.section);
          for (const el of cards) {
            const i = byId.get(el.dataset.open);
            if (i.section !== button.dataset.section || seen.has(i.id) || !tip(i)) throw Error(i.id);
            const link = new URL(soldSearch(i).replaceAll('&amp;', '&'));
            if (
              link.hostname !== 'www.ebay.com' ||
              link.searchParams.get('_nkw') !== i.name ||
              link.searchParams.get('LH_Sold') !== '1' ||
              link.searchParams.get('LH_Complete') !== '1'
            )
              throw Error(i.name);
            if (storeLinks(i)) stores.add(i.id);
            seen.add(i.id);
          }
          for (const el of document.querySelectorAll('#results .openItem')) {
            if (priced.has(el.dataset.open)) throw Error(el.dataset.open);
            priced.add(el.dataset.open);
          }
        }
        selectCategory('');
        return [seen.size, priced.size, stores.size];
      });
      console.log('Category audit [items, comparisons, store links on items]', indexCheck);
      assert.deepEqual(indexCheck, [2404, 286, 86]);
      await click('how');
      assert.match(await txt('info'), /fair market value/);
      await click('close');
      await p.tap('[data-filter="Jeans"]');
      assert.match(await txt('resultCount'), /19/);
      await click('load');
      assert.equal(await p.locator('#results .openItem').count(), 19);
      await set('q', 'Levi’s jeans');
      assert.match(await txt('resultCount'), /^1 item/);
      await p.keyboard.press('Enter');
      await p.keyboard.press('Enter');
      assert(await p.isVisible('#detail'));
      await wide();
      assert.match(await txt('detailContent'), /\$16/);
      assert.match(await txt('detailContent'), /39 reported/);
      assert.equal(await p.locator('#detail input').count(), 0);
      await p.click('#detail details:first-of-type summary');
      assert.match(await txt('detail'), /cross-check/);
      await p.click('#detail details:last-of-type summary');
      assert.match(await txt('detail'), /Fictional example/);
      await click('keep');
      assert.equal(await txt('count'), '1');
      await click('list');
      assert(await p.isHidden('#print'));
      assert.doesNotMatch(await txt('summary'), /\$/);
      await p.tap('#saved .openItem');
      await click('estimate');
      assert.match(await txt('inspect'), /\$11–\$26/);
      assert.equal(await v('amount'), '');
      assert(await p.isHidden('#why'));
      assert(await p.isHidden('#day'));
      assert(await p.isDisabled('#save'));
      await wide();
      const contrast = () =>
        p.evaluate(() => {
          const st = getComputedStyle(document.querySelector('#save'));
          const L = (s) =>
            s
              .match(/[\d.]+/g)
              .slice(0, 3)
              .reduce((sum, x, i) => {
                const n = x / 255;
                return (
                  sum +
                  [0.2126, 0.7152, 0.0722][i] * (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
                );
              }, 0);
          const a = L(st.color),
            b = L(st.backgroundColor);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      const off = await contrast();
      assert(off >= 4.5, off);
      await p.selectOption('#condition', 'High');
      assert.equal(await v('amount'), '');
      await set('amount', '9.50');
      assert(await p.isEnabled('#save'));
      const on = await contrast();
      assert(on >= 4.5, on);
      await click('save');
      assert.match(await txt('summary'), /9.50/);
      assert.equal(await txt('count'), '1');
      assert.doesNotMatch(await txt('rows'), /Good used|Invalid Date|reason|Mustgo|\$16/);
      await p.click('.edit');
      assert.equal(await v('condition'), 'High');
      await p.click('#optional summary');
      await set('day', '2026-11-26');
      assert.doesNotMatch(await txt('inspect'), /\$/);
      await set('day', '2026-12-04');
      assert.match(await txt('inspect'), /\$11–\$26/);
      await set('why', 'Example <img src=x>');
      await set('qty', '2');
      await click('more');
      const row = p.locator('.entry').first();
      for (const [field, val] of [
        ['price', '6.99'],
        ['when', '2026-12-05'],
        ['reftext', 'Example tag'],
      ])
        await row.locator('.' + field).fill(val);
      await row.locator('.kind').selectOption('2');
      await click('save');
      assert(await p.isVisible('#form'));
      await row.locator('.when').fill('2026-12-03');
      assert.match(await txt('guidance'), /asking price/);
      await row.locator('.kind').selectOption('1');
      assert.match(await txt('guidance'), /6.99 sale/);
      assert.equal(await v('amount'), '9.50');
      await row.locator('.kind').selectOption('2');
      await p.click('.pin');
      assert.equal(await v('amount'), '6.99');
      await click('plus');
      assert.equal(await v('amount'), '7.99');
      await click('save');
      assert.match(await txt('summary'), /15.98/);
      assert.equal(await p.locator('#rows img').count(), 0);
      await click('new');
      assert.equal(await v('q'), 'Levi’s jeans');
      await click('clearQuery');
      await set('q', 'two slice toaster');
      assert.equal(await p.locator('#results .product').count(), 0);
      assert.match(await txt('notes'), /Toaster/);
      await p.click('[data-open="DV-00901"]');
      assert.match(await txt('detailContent'), /regional asking prices/);
      assert.equal(
        await p.locator('#detail .storeLinks a').getAttribute('href'),
        'https://www.staugustineskohala.com/household-items.html',
      );
      assert.doesNotMatch(await txt('detailContent'), /\$[0-9]/);
      assert.equal(await p.locator('#studyLink').count(), 0);
      await click('estimate');
      await p.click('#optional summary');
      await set('why', 'Light wear <img src=x>');
      await set('day', '2026-12-01');
      await click('draft');
      assert.match(await txt('saved'), /Needs an estimate/);
      assert.match(await txt('saved'), /Light wear/);
      assert.equal(await p.locator('#saved img').count(), 0);
      assert.match(await txt('summary'), /15.98/);
      await p.click('#saved [data-open="DV-00901"]');
      await click('estimate');
      assert.equal(await v('amount'), '');
      assert.equal(await v('day'), '2026-12-01');
      assert.equal(await v('why'), 'Light wear <img src=x>');
      await set('amount', '3');
      await click('save');
      assert.match(await txt('summary'), /18.98/);
      assert.equal(await p.locator('#saved .product').count(), 0);
      await p.locator('#rows .delete').last().click();
      await click('new');
      await click('clearQuery');
      await p.click('[data-mark="herschel-backpack"]');
      await click('list');
      assert.equal(await txt('count'), '3');
      assert.match(await txt('summary'), /15.98/);
      await wide();
      await p.emulateMedia({ media: 'print' });
      await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      assert.match(await txt('paper'), /15.98/);
      assert.match(await txt('paper'), /High/);
      assert.doesNotMatch(await txt('paper'), /Herschel|\$16\.00|Mustgo|fictional/i);
      if (!wk) assert((await p.pdf()).length > 7000);
      await p.emulateMedia({ media: 'screen' });
      await click('clear');
      assert.equal(await txt('count'), '0');
      await click('about');
      await click('sample');
      assert.equal(await v('amount'), '8');
      await p.tap('.pin.tag');
      await click('minus');
      assert.equal(await v('amount'), '11');
      await hitEnd();
      async function hitEnd() {
        await click('save');
        assert.equal(await txt('count'), '0');
      }
      await set('q', 'winter gloves');
      assert.match(await txt('notes'), /gloves/i);
      await click('clearQuery');
      const audit = await p.evaluate(() => {
        let seen = new Set(),
          mismatches = [];
        for (const k of Object.keys(tags)) {
          selectCategory(k);
          priceLimit = 300;
          render();
          for (const el of document.querySelectorAll('#results .openItem')) {
            const x = byId.get(el.dataset.open);
            if (x.b.type !== k || el.querySelector('.priceText').textContent !== priceRange(x.b))
              mismatches.push(x.id);
            seen.add(x.id);
          }
        }
        selectCategory('');
        priceLimit = 300;
        render();
        for (const i of brands) {
          const x = byId.get(i.item_id);
          openDetail(x);
          if (
            !$('detailContent').textContent.includes(short(i.median_cents)) ||
            !$('detailContent').textContent.includes(i.sales_count + ' reported')
          )
            mismatches.push(i.item_id);
          $('detail').close();
        }
        return [seen.size, mismatches];
      });
      assert.deepEqual(audit, [286, []]);
      await wide();
      assert.deepEqual(errors, []);
      assert.deepEqual(out, []);
      console.log(
        wk ? 'WebKit' : 'Chromium',
        width,
        'pass · donor list · all 286 prices and details · zero external requests · contrast',
        off.toFixed(2),
        on.toFixed(2),
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 950));
  process.exit(1);
});
