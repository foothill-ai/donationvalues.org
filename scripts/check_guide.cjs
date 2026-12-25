const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
const base = process.argv.includes('--live') ? 'https://donationvalues.org/' : 'http://127.0.0.1:8000/';
(async () => {
  const b = await chromium.launch();
  try {
    for (const width of [390, 1280]) {
      const p = await b.newPage({ viewport: { width, height: 880 } }),
        errors = [],
        external = [];
      p.setDefaultTimeout(12000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('dialog', (d) => d.accept());
      p.on('request', (r) => {
        if (!r.url().startsWith(base)) external.push(r.url());
      });
      const noPrice = async () => assert.equal(await p.locator('#panel .money').count(), 0);
      const txt = async (x) => await p.innerText('#' + x);
      const click = (id) => p.click('#' + id);
      const choose = async (id, v) => p.selectOption('#' + id, { index: v });
      const set = async (id, v) => p.fill('#' + id, v);
      const pick = async (term, key) => {
        await set('search', term);
        await noPrice();
        await p.click('[data-key="' + key + '"]');
      };
      const checkWidth = async () =>
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await p.goto(base + 'comparison.html');
      assert.match(await txt('coverage'), /November 27/);
      const connections = [];
      p.on('request', (r) => connections.push(r.url()));
      await noPrice();
      assert.match(await txt('found'), /2,297/);
      await checkWidth();
      await click('demo');
      assert.equal(
        await p.locator('.research a').first().getAttribute('href'),
        'https://www.ebay.com/sch/ebayadvsearch',
      );
      assert.match(await txt('panel'), /39 reported sales/);
      assert.match(await txt('panel'), /\$11.00 – \$26.00/);
      assert.match(await txt('panel'), /\$16.00/);
      await click('local');
      await noPrice();
      assert.match(await txt('panel'), /Missions Thrift/);
      await checkWidth();
      await click('add');
      await noPrice();
      assert.equal(await p.inputValue('#day'), '');
      await pick('levis jeans', 'levis-jeans');
      await set('day', '2026-01-01');
      await choose('market', 1);
      await choose('grade', 1);
      await noPrice();
      await set('day', '2026-11-26');
      await noPrice();
      await set('day', '2026-11-27');
      assert.match(await txt('panel'), /16.00/);
      await click('special');
      await noPrice();
      await click('special');
      await choose('grade', 3);
      await noPrice();
      await choose('grade', 1);
      await click('local');
      await noPrice();
      await set('day', '2026-12-23');
      await noPrice();
      await choose('market', 2);
      await noPrice();
      assert.match(await txt('panel'), /Southern Piedmont/);
      await choose('market', 3);
      await noPrice();
      assert.doesNotMatch(await txt('panel'), /Southern Piedmont/);
      await choose('market', 1);
      await click('add');
      assert.equal(await p.inputValue('#price'), '');
      await set('wear', 'Fictional note <img src=x>');
      await set('source', 'Own record');
      await set('when', '2026-12-24');
      await set('reason', 'Matching cut and condition');
      await set('qty', '2');
      await set('price', '7.501');
      await click('agree');
      await p.click('#edit button');
      assert.equal(await txt('size'), '0');
      await set('when', '2026-12-20');
      await p.click('#edit button');
      assert.equal(await txt('size'), '0');
      await set('price', '7.50');
      await p.click('#edit button');
      assert.match(await txt('rows'), /15.00/);
      assert.equal(await p.locator('#rows img').count(), 0);
      await click('close');
      await pick('kitchenaid mixer', 'DV-00910');
      await noPrice();
      await choose('grade', 1);
      await noPrice();
      await click('online');
      await noPrice();
      await pick('winter gloves', 'DV-01796');
      await choose('market', 5);
      assert.match(await txt('tip'), /Anchorage/);
      await choose('market', 6);
      assert.match(await txt('tip'), /Phoenix/);
      await pick('paperback', 'DV-00102');
      await choose('grade', 1);
      await choose('market', 4);
      assert.match(await txt('tip'), /Peoria/);
      await noPrice();
      await choose('market', 1);
      await noPrice();
      await click('add');
      assert.equal(await p.inputValue('#price'), '');
      assert.equal(await p.inputValue('#wear'), '');
      await set('wear', 'Light wear');
      await set('source', 'Book shop');
      await set('when', '2026-12-22');
      await set('reason', 'Same edition');
      await set('price', '.99');
      await click('agree');
      await p.click('#edit button');
      assert.match(await txt('rows'), /15.99/);
      await checkWidth();
      await click('close');
      await click('demo');
      await click('list');
      await p.locator('[data-edit="1"]').click();
      await set('price', '1.25');
      await click('agree');
      await p.click('#edit button');
      assert.match(await txt('rows'), /16.25/);
      await p.emulateMedia({ media: 'print' });
      await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      assert.equal(await p.isVisible('main'), false);
      assert.equal(await p.isVisible('#modal'), false);
      assert.match(await txt('paper'), /16.25/);
      assert.doesNotMatch(await txt('paper'), /Mustgo|16\.00/);
      const pdf = await p.pdf({ format: 'Letter' });
      assert(pdf.length > 12000);
      await p.emulateMedia({ media: 'screen' });
      await p.locator('[data-remove="1"]').click();
      await click('clear');
      assert.equal(await txt('size'), '0');
      assert(!(await p.evaluate(() => document.body.textContent.includes('Fictional note'))));

      await p.selectOption('#filter', 'brand');
      assert.match(await txt('found'), /^286 /);
      await click('next');
      await click('prev');
      await click('reset');
      await pick('instant pot duo', 'DV-00921');
      await noPrice();
      if (width === 1280) {
        assert.equal(await p.evaluate(() => opts.filter((x) => !x.b).length), 2011);
        assert.equal(await p.evaluate(() => opts.filter((x) => x.b).length), 286);
        assert.equal(
          await p.evaluate(() => opts.filter((x) => !x.group || !x.group.record || !x.group.inspect).length),
          0,
        );
        assert.equal(
          await p.evaluate(() => opts.filter((x) => x.b && x.parent && !byId.has(x.parent)).length),
          0,
        );
        const audit = await p.evaluate(() => {
          let x = 0;
          for (const r of brands) {
            selectItem(r.item_id, true);
            if (
              !document.querySelector('#panel .money') ||
              !$('panel').innerText.includes(money(r.median_cents))
            )
              throw Error(r.item_id);
            x++;
          }
          return x;
        });
        assert.equal(audit, 286);
      }
      assert.deepEqual(connections, []);
      for (const name of ['index', 'methodology', 'catalog', 'resale', 'worksheet']) {
        await p.goto(base + name + '.html');
        await p.waitForLoadState('networkidle');
        await checkWidth();
        assert.match(await p.innerText('.release'), /Pre-release/i);
        if (width === 390 && name !== 'worksheet') {
          await p.click('.menu');
          assert(await p.isVisible('nav'));
          await p.keyboard.press('Escape');
          assert(!(await p.isVisible('nav')));
        }
        if (name === 'index') {
          await p.locator('#checklist input').first().check();
          assert.match(await p.innerText('.progress'), /1 of/);
          await click('reset');
          assert(!(await p.isVisible('.progress')));
          assert((await p.pdf()).length > 12000);
        }
        if (name === 'catalog') {
          await set('query', 'jeans');
          assert.match(await txt('results'), /jeans/i);
        }
        if (name === 'resale') {
          await set('query', 'Levi');
          assert((await p.locator('#results > *').count()) > 0);
          await set('gift-date', '2026-01-01');
          assert.equal(await p.locator('#results > *').count(), 0);
        }
      }
      await set('item', 'Fictional coat');
      await set('condition', 'Good used');
      await set('market', 'Raleigh thrift');
      await set('gift', '2026-12-23');
      await p.fill('#worksheet section:first-child input[type=number]', '90.00');
      assert.doesNotMatch(await txt('outcome'), /90/);
      for (let i = 0; i < 5; i++) {
        if (i) await click('add');
        const row = p.locator('#sales fieldset').nth(i);
        for (const [field, v] of Object.entries({
          sold: '2026-12-12',
          amount: String(5 + i),
          seller: 'store ' + (i % 3),
          source: 'example ' + i,
          details: 'Ordinary used, fictional',
        })) {
          await row.locator('.' + field).fill(v);
        }
        await row.locator('.confirmed').check();
      }
      assert.match(await txt('outcome'), /7\.00/);
      assert.equal(await p.inputValue('#chosen'), '');
      await p.locator('#sales .source').last().fill('example 0');
      assert.doesNotMatch(await txt('outcome'), /7\.00/);
      assert.equal(await p.locator('.reason').filter({ hasText: 'Repeated' }).count(), 2);
      assert((await p.pdf()).length > 12000);
      await click('clear-worksheet');
      assert.equal(await p.inputValue('#gift'), '');
      assert.equal(await p.locator('#sales fieldset').count(), 1);
      assert.deepEqual(errors, []);
      assert.deepEqual(external, []);
      console.log(width, 'passed, no page errors or external requests');
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.stack?.slice(0, 1100));
  process.exit(1);
});
