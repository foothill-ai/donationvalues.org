/* Standalone donor item browser — 2026 pre-release 91.
 * Strict CSP compatible: DOM textContent only, no storage, no network calls.
 */

(function () {
  "use strict";

  var ALL_AREA = "All";
  var SOLD_CHECK_GUIDANCE =
    "Match the date and wear. Separate shipping and skip hidden offers or bundles.";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function parseIsoDate(val) {
    if (typeof val !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val.trim());
    if (!m) return null;
    const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
      return null;
    }
    const short = MONTHS[month - 1] + " " + day;
    return { iso: m[0], year, month, day, short, full: short + ", " + year };
  }

  const rows = typeof guideData !== "undefined" && Array.isArray(guideData?.[2]) ? guideData[2] : [];
  const brandReports = new Map();
  const seenReportIds = new Set();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const itemId = typeof row.item_id === "string" ? row.item_id.trim() : "";
    if (!itemId || !/^[a-z0-9-]+$/i.test(itemId)) continue;
    if (seenReportIds.has(itemId)) {
      brandReports.delete(itemId);
      continue;
    }
    seenReportIds.add(itemId);
    const brand = typeof row.brand === "string" ? row.brand.trim() : "";
    const related = typeof row.related === "string" ? row.related.trim() : "";
    if (!related && Object.prototype.hasOwnProperty.call(row, "related")) continue;
    const rowItem = typeof row.item === "string" ? row.item.trim() : "";
    const rowType = typeof row.type === "string" ? row.type.trim() : "";
    const checked = parseIsoDate(row.date_checked);
    const credit = typeof row.credit === "string" ? row.credit.trim() : "";
    const changes = typeof row.changes === "string" ? row.changes.trim() : "";
    const source = safeHttpUrl(row.source);
    const license = safeHttpUrl(row.license);
    if (!brand || (!related && (!rowItem || !rowType)) || row.edition !== "resale-2026-11" ||
        !checked || checked.year !== 2026 || checked.month !== 11 ||
        !Number.isInteger(row.low_cents) || !Number.isInteger(row.median_cents) ||
        !Number.isInteger(row.high_cents) || !Number.isInteger(row.sales_count) ||
        row.low_cents <= 0 || row.low_cents > row.median_cents || row.median_cents > row.high_cents ||
        row.sales_count <= 0 || !credit || !changes ||
        !source || !/^https:/i.test(source) || !license || !/^https:/i.test(license)) {
      continue;
    }
    brandReports.set(itemId, {
      item_id: itemId,
      brand,
      related,
      item: rowItem,
      type: rowType,
      checked,
      end: parseIsoDate(checked.year + "-12-31"),
      low_cents: row.low_cents,
      median_cents: row.median_cents,
      high_cents: row.high_cents,
      sales_count: row.sales_count,
      credit,
      changes: /[.!?]$/.test(changes) ? changes : changes + ".",
      source,
      license
    });
  }

  var BROADER_BRAND_SCOPE = {
    "DV-01405": {
      item: "shirt",
      type: "Tops, shirts and hoodies",
      hint: "Shirts may include casual styles.",
      warning: "The report does not separate dress shirts."
    },
    "DV-01430": {
      item: "pants",
      type: "Pants, shorts and skirts",
      hint: "Pants may include casual styles.",
      warning: "The report does not separate dress pants."
    },
    "DV-01441": {
      item: "dress",
      type: "Dresses",
      hint: "Adult dresses may include formal styles.",
      warning: "The report does not separate day dresses."
    },
    "DV-01520": {
      item: "coat",
      type: "Coats, jackets and fleece",
      hint: "Coats may include lighter styles.",
      warning: "The report does not separate insulated winter coats."
    }
  };

  function reportIdFromUrl(url) {
    const parts = cleanText(url).split("#item=");
    return parts.length === 2 && /^[a-z0-9-]+$/i.test(parts[1]) ? parts[1] : "";
  }

  function matchingReport(brand, id) {
    const report = brandReports.get(reportIdFromUrl(brand.url));
    return report && report.related === id && report.brand === brand.name ? report : null;
  }

  function matchingBroaderReport(brand, id) {
    const scope = BROADER_BRAND_SCOPE[id];
    if (!scope) return null;
    const report = brandReports.get(reportIdFromUrl(brand.url));
    return report && !report.related && report.brand === brand.name &&
      report.item === scope.item && report.type === scope.type ? report : null;
  }

  function searchKey(value) {
    return value.toLowerCase().normalize("NFKD")
      .replace(/[’'\u0300-\u036f]/g, "").replace(/[-‐‑]/g, " ")
      .replace(/\b(?:coffee\s+)?mugs?\b/g, "coffee cup")
      .replace(/\bslacks?\b/g, "pants")
      .replace(/\bt shirts?\b/g, "tshirt").replace(/\btees?\b/g, "tshirt")
      .replace(/\bjean\b/g, "jeans").replace(/\bhoodies?\b/g, "hooded sweatshirt");
  }

  var rawItems =
    typeof quickItems !== "undefined" && Array.isArray(quickItems)
      ? quickItems
      : [];

  var items = [];
  var itemsById = Object.create(null);
  var categories = [ALL_AREA];

  var state = {
    query: "",
    area: ALL_AREA,
    lastFocusedItemId: null
  };

  function cleanText(val) {
    return typeof val === "string" ? val.trim() : "";
  }

  function safeHttpUrl(rawUrl) {
    var trimmed = cleanText(rawUrl);
    if (!trimmed) {
      return null;
    }
    try {
      var parsed = new URL(trimmed, window.location.href);
      if (/^guide[.]html#item=[a-z0-9-]+$/i.test(trimmed)) return trimmed;
      if (parsed.protocol === "https:" && !parsed.username && !parsed.password) {
        return parsed.href;
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  function makeElement(tag, className, text) {
    var el = document.createElement(tag);
    if (className) {
      el.className = className;
    }
    if (typeof text === "string") {
      el.textContent = text;
    }
    return el;
  }

  function makeExternalLink(label, url, className) {
    var a = makeElement("a", className || "link-item-anchor", label);
    a.href = url;
    if (/^https:/.test(url)) a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  function normalizeLinkEntries(list, includeNote) {
    if (!Array.isArray(list)) {
      return [];
    }
    var out = [];
    for (var i = 0; i < list.length; i += 1) {
      var entry = list[i];
      if (!entry || typeof entry !== "object") {
        continue;
      }
      var name = cleanText(entry.name);
      var url = safeHttpUrl(entry.url);
      if (!name || !url) {
        continue;
      }
      out.push({
        name: name,
        url: url,
        note: includeNote ? cleanText(entry.note) : ""
      });
    }
    return out;
  }

  function normalizeReference(ref) {
    if (!ref || typeof ref !== "object") {
      return null;
    }
    var title = cleanText(ref.title);
    var range = cleanText(ref.range);
    var middle = cleanText(ref.middle);
    var description = cleanText(ref.description);
    var period = cleanText(ref.period);
    var sources = normalizeLinkEntries(ref.sources, false);

    if (!title || !range || !description || !period || !sources.length) {
      return null;
    }
    return {
      title: title,
      range: range,
      isSpan: ref.isSpan === true,
      middle: middle,
      description: description,
      period: period,
      sources: sources
    };
  }

  function ingestItems() {
    var seenAreas = Object.create(null);
    for (var i = 0; i < rawItems.length; i += 1) {
      var raw = rawItems[i];
      if (!raw || typeof raw !== "object") {
        continue;
      }
      var id = cleanText(raw.id);
      var product = cleanText(raw.product);
      if (!id || !product || itemsById[id]) {
        continue;
      }
      var area = cleanText(raw.area) || "Other";
      var scope = cleanText(raw.scope);
      var exclude = cleanText(raw.exclude);
      var rawBrands = normalizeLinkEntries(raw.brands, false);
      var validBrands = [];
      var seenBrandIds = Object.create(null);
      for (var b = 0; b < rawBrands.length; b += 1) {
        var rId = reportIdFromUrl(rawBrands[b].url);
        if (rId && !seenBrandIds[rId] && matchingReport(rawBrands[b], id)) {
          seenBrandIds[rId] = true;
          validBrands.push(rawBrands[b]);
        }
      }
      var rawBroader = normalizeLinkEntries(raw.broaderBrands, false);
      var validBroader = [];
      var seenBroaderIds = Object.create(null);
      for (var bb = 0; bb < rawBroader.length; bb += 1) {
        var brId = reportIdFromUrl(rawBroader[bb].url);
        if (brId && !seenBroaderIds[brId] && matchingBroaderReport(rawBroader[bb], id)) {
          seenBroaderIds[brId] = true;
          validBroader.push(rawBroader[bb]);
        }
      }
      var sizeOptions = [];
      if (Array.isArray(raw.sizeOptions)) {
        for (var s = 0; s < raw.sizeOptions.length; s += 1) {
          var opt = raw.sizeOptions[s];
          if (!opt || typeof opt !== "object") continue;
          var optLabel = cleanText(opt.label);
          var optSold = safeHttpUrl(opt.sold);
          if (optLabel && optSold) {
            sizeOptions.push({ label: optLabel, sold: optSold, isDefault: opt.default === true });
          }
        }
      }
      var normalized = {
        id: id,
        product: product,
        scope: scope,
        exclude: exclude,
        area: area,
        sold: safeHttpUrl(raw.sold),
        sizeOptions: sizeOptions,
        shops: normalizeLinkEntries(raw.shops, true),
        brands: validBrands,
        broaderBrands: validBroader,
        omittedBrandCount: (rawBrands.length - validBrands.length) + (rawBroader.length - validBroader.length),
        reportsUnavailable: (rawBrands.length > 0 && validBrands.length === 0) ||
          (rawBroader.length > 0 && validBroader.length === 0),
        reference: normalizeReference(raw.reference),
        searchHaystack: searchKey([product, scope, area, id,
          ...rawBrands.map(entry => entry.name),
          ...rawBroader.map(entry => entry.name)].join(" "))
      };
      items.push(normalized);
      itemsById[id] = normalized;
      if (!seenAreas[area]) {
        seenAreas[area] = true;
        categories.push(area);
      }
    }
  }

  function parseHashItemId() {
    var hash = window.location.hash || "";
    if (hash.charAt(0) === "#") {
      hash = hash.slice(1);
    }
    if (!hash) {
      return null;
    }
    var parts = hash.split("&");
    for (var i = 0; i < parts.length; i += 1) {
      var kv = parts[i].split("=");
      if (kv[0] === "item" && kv.length > 1) {
        try {
          var decoded = decodeURIComponent(kv.slice(1).join("=")).trim();
          return decoded || null;
        } catch (_err) {
          return null;
        }
      }
    }
    return null;
  }

  function clearChildren(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function renderCategories() {
    var container = document.getElementById("category-list");
    clearChildren(container);
    if (items.length === 0) {
      return;
    }
    for (var i = 0; i < categories.length; i += 1) {
      var areaName = categories[i];
      var count = 0;
      for (var j = 0; j < items.length; j += 1) {
        if (areaName === ALL_AREA || items[j].area === areaName) {
          count += 1;
        }
      }
      var btn = makeElement(
        "button",
        areaName === state.area ? "cat-btn is-active" : "cat-btn",
        areaName + " (" + count + ")"
      );
      btn.type = "button";
      btn.setAttribute(
        "aria-pressed",
        areaName === state.area ? "true" : "false"
      );
      btn.dataset.area = areaName;
      container.appendChild(btn);
    }
  }

  function tokenMatches(haystack, token) {
    if (haystack.indexOf(token) !== -1) return true;
    if (token.length > 3 && token.endsWith("ies") &&
        haystack.indexOf(token.slice(0, -3) + "y") !== -1) return true;
    if (token.length > 3 && token.endsWith("es") &&
        (haystack.indexOf(token.slice(0, -2)) !== -1 || haystack.indexOf(token.slice(0, -1)) !== -1)) {
      return true;
    }
    if (token.length > 2 && token.endsWith("s") && haystack.indexOf(token.slice(0, -1)) !== -1) {
      return true;
    }
    return false;
  }

  function matchesFilter(item, tokens) {
    if (state.area !== ALL_AREA && item.area !== state.area) {
      return false;
    }
    for (var i = 0; i < tokens.length; i += 1) {
      if (!tokenMatches(item.searchHaystack, tokens[i])) {
        return false;
      }
    }
    return true;
  }

  function renderItemList() {
    var grid = document.getElementById("item-grid");
    var status = document.getElementById("results-status");
    clearChildren(grid);

    if (items.length === 0) {
      status.textContent =
        "These comparisons could not load. Try the full guide.";
      return;
    }

    var trimmed = searchKey(state.query.trim());
    var tokens = trimmed ? trimmed.split(/\s+/) : [];
    var matched = [];
    for (var i = 0; i < items.length; i += 1) {
      if (matchesFilter(items[i], tokens)) {
        matched.push(items[i]);
      }
    }

    if (matched.length === 0) {
      var inAll = state.area !== ALL_AREA && items.some(function (it) {
        return tokens.every(function (t) { return tokenMatches(it.searchHaystack, t); });
      });
      status.textContent = inAll
        ? "No match in " + state.area + ". Switch to All (" + items.length + ") to see matching items."
        : "No match in these 31 items. Try the full guide for the complete catalog.";
      return;
    }

    if (matched.length === items.length && state.area === ALL_AREA && !trimmed) {
      status.textContent = "Showing all " + items.length + " items.";
    } else {
      status.textContent =
        "Showing " +
        matched.length +
        " of " +
        items.length +
        " items.";
    }

    for (var k = 0; k < matched.length; k += 1) {
      var item = matched[k];
      var li = makeElement("li", "item-card");
      var link = makeElement("a", "item-card-link");
      link.href = "#item=" + encodeURIComponent(item.id);
      link.dataset.itemId = item.id;

      var top = makeElement("div", "item-card-top");
      var title = makeElement("h2", "item-card-title", item.product);
      top.appendChild(title);
      top.appendChild(makeElement("span", "arrow", "→"));
      link.appendChild(top);
      const label = item.reference ? "Compare shop prices" : item.brands.length
        ? "Price " + (item.brands.length === 1 ? "range for 1 brand" : "ranges for " + item.brands.length + " brands")
        : item.broaderBrands.length
          ? "Broader category · " + item.broaderBrands.length + (item.broaderBrands.length === 1 ? " brand" : " brands")
          : item.reportsUnavailable ? "Reports unavailable" :
            item.shops.length ? "No price yet · Shop link" : "No price yet · Search only";
      link.appendChild(makeElement("span", "item-card-scope", label));
      li.appendChild(link);
      grid.appendChild(li);
    }
  }

  function buildReferenceSection(ref) {
    var section = makeElement("section", "card card-primary");
    section.appendChild(
      makeElement("span", "eyebrow", "Thrift shop prices")
    );
    if (ref.title) {
      section.appendChild(makeElement("h2", "section-heading", ref.title));
    }

    if (ref.range || ref.middle) {
      var figRow = makeElement("div", "figure-row");
      if (ref.range) {
        var rangeBox = makeElement("div", "figure-box");
        rangeBox.appendChild(
          makeElement("span", "figure-label", ref.isSpan ? "Range across shops" : "Shop asking examples")
        );
        rangeBox.appendChild(
          makeElement("span", "figure-value", ref.range)
        );
        figRow.appendChild(rangeBox);
      }
      if (ref.middle) {
        var midBox = makeElement("div", "figure-box");
        midBox.appendChild(
          makeElement("span", "figure-label", "Median of shop medians")
        );
        midBox.appendChild(
          makeElement("span", "figure-value", ref.middle)
        );
        figRow.appendChild(midBox);
      }
      section.appendChild(figRow);
    }

    if (ref.description) {
      section.appendChild(makeElement("p", "body-copy", ref.description));
    }

    if (ref.period) {
      section.appendChild(
        makeElement("p", "period-line", "Shop price window · " + ref.period)
      );
    }

    if (ref.sources.length > 0) {
      var list = makeElement("ul", "link-list");
      list.setAttribute("aria-label", "Reference sources");
      for (var i = 0; i < ref.sources.length; i += 1) {
        var li = makeElement("li", "link-item");
        li.appendChild(
          makeExternalLink(ref.sources[i].name, ref.sources[i].url)
        );
        list.appendChild(li);
      }
      const evidence = makeElement("details", "more-leads");
      evidence.append(makeElement("summary", "", "Sources and observation dates"), list);
      section.appendChild(evidence);
    }

    section.appendChild(
      makeElement(
        "p",
        "distinction-note",
        "A shop’s asking price may differ from the amount paid."
      )
    );
    return section;
  }

  function buildBrandsSection(item, isBroader) {
    const section = makeElement("section", "card card-primary");
    const broaderScope = isBroader ? BROADER_BRAND_SCOPE[item.id] : null;
    if (isBroader && !broaderScope) return section;
    const label = makeElement("label", "section-heading",
      isBroader ? "Broader brand comparison" : "Know the brand?");
    const hint = makeElement("p", "brand-hint",
      isBroader
        ? "Choose the exact brand on your label. " + broaderScope.hint
        : "Only choose a brand that matches your item. Store or unlisted brands have no range here.");
    const select = makeElement("select", "brand-picker");
    select.id = label.htmlFor = "brand-choice";
    select.appendChild(new Option("Choose a matching brand", ""));
    select.appendChild(new Option("Another brand / not sure", "other"));
    const reportsForItem = [];
    const sourceList = isBroader ? item.broaderBrands : item.brands;
    for (const brand of sourceList) {
      const report = isBroader ? matchingBroaderReport(brand, item.id) : matchingReport(brand, item.id);
      if (report) {
        select.appendChild(new Option(brand.name, report.item_id));
        reportsForItem.push(report);
      }
    }

    const dateRow = makeElement("div", "date-check-row");
    const dateLabel = makeElement("label", "date-check-label", "Donation date ");
    dateLabel.htmlFor = "gift-date";
    dateLabel.appendChild(makeElement("span", "optional-tag", "(optional — checks if report period fits)"));
    const dateGroup = makeElement("div", "date-input-group");
    const dateInput = makeElement("input", "date-picker");
    dateInput.type = "date";
    dateInput.id = "gift-date";
    dateInput.autocomplete = "off";
    const clearDateBtn = makeElement("button", "clear-date-btn", "Clear date");
    clearDateBtn.type = "button";
    clearDateBtn.id = "clear-date";
    clearDateBtn.hidden = true;
    dateGroup.append(dateInput, clearDateBtn);
    dateRow.append(dateLabel, dateGroup);

    const box = makeElement("div", "brand-box");
    box.setAttribute("aria-live", "polite");
    const dollars = c => "$" + (c / 100).toFixed(2).replace(/\.00$/, "");

    function updateBrandBox() {
      box.replaceChildren();
      const rawDate = dateInput.value.trim();
      const badDate = Boolean(dateInput.validity && dateInput.validity.badInput);
      clearDateBtn.hidden = !rawDate && !badDate;
      const gift = rawDate ? parseIsoDate(rawDate) : null;

      if (select.value === "other") {
        box.append(makeElement("p", "body-copy",
          "No matching price here. Skip other brands’ ranges and compare similar wear below."));
        return;
      }

      if (badDate || (rawDate && !gift)) {
        box.append(makeElement("p", "body-copy out-of-window",
          "Enter a valid calendar donation date, or clear the date check."));
        return;
      }

      if (!select.value) {
        if (gift && reportsForItem.length &&
            reportsForItem.every(rep => gift.iso < rep.checked.iso || gift.iso > rep.end.iso)) {
          box.append(makeElement("p", "body-copy out-of-window",
            "No brand report on this page covers a gift on " + gift.full +
            ". Compare sold listings near your donation date below."));
        }
        return;
      }

      const r = brandReports.get(select.value);
      if (!r) return;
      if (isBroader) {
        if (r.related || r.item !== broaderScope.item || r.type !== broaderScope.type) return;
      } else if (r.related !== item.id) {
        return;
      }

      if (gift && (gift.iso < r.checked.iso || gift.iso > r.end.iso)) {
        box.append(
          makeElement("p", "body-copy out-of-window",
            "No figure for " + gift.full + ". This " + r.brand + " report only covers gifts from " +
            r.checked.short + " through " + r.end.full + "."),
          makeElement("p", "body-copy",
            "Don’t borrow a range from another period. Compare sold listings near your donation date below, or leave the amount open in your notes.")
        );
        return;
      }

      const action = makeExternalLink("Report & source note →", "guide.html#item=" + r.item_id);
      const windowText = gift
        ? "Only for " + r.brand + " gifts from " + r.checked.short + " through " + r.end.full +
          " (fits " + gift.full + ")."
        : "Only for " + r.brand + " gifts from " + r.checked.short + " through " + r.end.full + ".";
      box.append(
        ...(isBroader ? [makeElement("p", "body-copy out-of-window", "Broader comparison · " + broaderScope.warning)] : []),
        makeElement("p", "body-copy gift-window", windowText),
        makeElement("strong", "figure-value", dollars(r.low_cents) + "–" + dollars(r.high_cents)),
        makeElement("p", "body-copy", "Middle half of " + r.sales_count + " reported eBay sales. Median " +
          dollars(r.median_cents) + "."),
        makeElement("p", "muted-copy", "Styles and wear may vary. Shipping is unknown. This is a comparison only."),
        action);
      const credit = makeElement("details", "more-leads");
      credit.append(makeElement("summary", "", "Source and scope"),
        makeElement("p", "muted-copy", r.credit + ". Up to 90 days before " + r.checked.full +
          ". " + r.changes + " Reformatted here. No endorsement implied."),
        makeExternalLink("Mustgo ↗", r.source), " · ",
        makeExternalLink("CC BY 4.0 ↗", r.license));
      box.append(credit);
    }

    select.addEventListener("change", updateBrandBox);
    dateInput.addEventListener("input", updateBrandBox);
    dateInput.addEventListener("change", updateBrandBox);
    clearDateBtn.addEventListener("click", () => {
      dateInput.value = "";
      updateBrandBox();
      dateInput.focus();
    });

    section.append(label, hint, select);
    if (item.omittedBrandCount > 0) {
      section.appendChild(makeElement("p", "brand-hint",
        "Some brand reports for this item could not be loaded. If yours isn’t listed, choose “Another brand / not sure”."));
    }
    section.append(dateRow, box);
    return section;
  }

  function buildShopListItem(shop) {
    var li = makeElement("li", "link-item");
    li.appendChild(makeExternalLink(shop.name, shop.url));
    if (shop.note) {
      li.appendChild(makeElement("span", "link-note", shop.note));
    }
    return li;
  }

  function buildShopsSection(shops) {
    const details = makeElement("details", "more-leads");
    const list = makeElement("ul", "link-list");
    for (const shop of shops) list.appendChild(buildShopListItem(shop));
    details.append(makeElement("summary", "", "Shop links · Asking prices only"), list);
    return details;
  }

  function buildSoldSection(item, isPrimary) {
    const section = makeElement("section", isPrimary ? "card card-primary" : "card");
    if (isPrimary) {
      const title = item.reportsUnavailable ? "Brand reports unavailable" : "No checked price for this item yet";
      const lead = item.reportsUnavailable
        ? "Brand comparisons could not load for this item. Compare completed sales near your donation date, or leave the amount open in your notes."
        : "This edition publishes no price figure for this generic item. Compare completed sales near your donation date that match the rules above, or leave the amount open if nothing fits.";
      section.append(
        makeElement("h2", "section-heading", title),
        makeElement("p", "body-copy", lead)
      );
    } else {
      section.appendChild(makeElement("h2", "section-heading", "Compare similar sold items"));
    }
    if (item.sizeOptions && item.sizeOptions.length && item.sold) {
      const sizeRow = makeElement("div", "date-check-row");
      const sizeLabel = makeElement("label", "date-check-label", item.id === "DV-00913" ? "Motor power " : "Size ");
      sizeLabel.htmlFor = "size-choice";
      sizeLabel.appendChild(makeElement("span", "optional-tag", "(optional)"));
      const sizeSelect = makeElement("select", "brand-picker");
      sizeSelect.id = "size-choice";
      for (const opt of item.sizeOptions) {
        const optionEl = new Option(opt.label, opt.sold, opt.isDefault, opt.isDefault);
        sizeSelect.appendChild(optionEl);
      }
      const soldLink = makeExternalLink(
        "Search sold items on eBay ↗",
        sizeSelect.value || item.sold,
        "primary-action"
      );
      sizeSelect.addEventListener("change", () => {
        soldLink.href = sizeSelect.value || item.sold;
      });
      sizeRow.append(sizeLabel, sizeSelect);
      section.append(sizeRow, soldLink);
    } else if (item.sold) {
      section.appendChild(
        makeExternalLink(
          "Search sold items on eBay ↗",
          item.sold,
          "primary-action"
        )
      );
    }

    section.appendChild(makeElement("p", "muted-copy", SOLD_CHECK_GUIDANCE));
    if (item.shops.length) section.appendChild(buildShopsSection(item.shops));
    return section;
  }

  function renderDetail(itemId, moveFocus) {
    var browseView = document.getElementById("browse-view");
    var detailView = document.getElementById("detail-view");
    var missingBox = document.getElementById("detail-missing");
    var detailContent = document.getElementById("detail-content");

    browseView.hidden = true;
    detailView.hidden = false;

    var item = itemsById[itemId] || null;
    if (!item) {
      detailContent.hidden = true;
      missingBox.hidden = false;
      var missingCopy = document.getElementById("missing-copy");
      missingCopy.textContent = "Try a new search or open the full guide.";
      if (moveFocus) document.getElementById("missing-heading").focus();
      return;
    }

    missingBox.hidden = true;
    detailContent.hidden = false;
    state.lastFocusedItemId = item.id;

    document.getElementById("detail-area").textContent = item.area;

    var heading = document.getElementById("detail-heading");
    heading.textContent = item.product;

    document.getElementById("detail-scope").textContent = item.scope;
    document.getElementById("detail-exclude").textContent = item.exclude;

    var evidenceRegion = document.getElementById("evidence-region");
    clearChildren(evidenceRegion);

    if (item.reference) evidenceRegion.appendChild(buildReferenceSection(item.reference));
    if (item.brands.length) evidenceRegion.appendChild(buildBrandsSection(item, false));
    else if (item.broaderBrands.length) evidenceRegion.appendChild(buildBrandsSection(item, true));
    evidenceRegion.appendChild(buildSoldSection(item, !evidenceRegion.childElementCount));

    var worksheetLink = document.getElementById("detail-worksheet-link");
    worksheetLink.href = "guide.html#item=" + encodeURIComponent(item.id);

    if (moveFocus) {
      window.scrollTo(0, 0);
      heading.focus();
    }
  }

  function showBrowseView(restoreFocus) {
    var browseView = document.getElementById("browse-view");
    var detailView = document.getElementById("detail-view");
    detailView.hidden = true;
    browseView.hidden = false;

    if (restoreFocus && state.lastFocusedItemId) {
      var selector =
        'a[data-item-id="' +
        state.lastFocusedItemId.replace(/"/g, "") +
        '"]';
      var target = document.querySelector(selector);
      if (target) {
        target.focus();
      }
    }
  }

  function syncRoute(isNavigationEvent) {
    var targetId = parseHashItemId();
    if (targetId) {
      renderDetail(targetId, Boolean(isNavigationEvent));
    } else {
      showBrowseView(Boolean(isNavigationEvent));
    }
  }

  function goBackToBrowse(evt) {
    if (evt) {
      evt.preventDefault();
    }
    if (window.location.hash) window.location.hash = "";
    showBrowseView(true);
  }

  function initEvents() {
    var searchInput = document.getElementById("item-search");
    var clearBtn = document.getElementById("clear-search");
    var categoryList = document.getElementById("category-list");
    var backLink = document.getElementById("back-link");
    var homeLink = document.getElementById("home-link");

    searchInput.addEventListener("input", function () {
      state.query = searchInput.value;
      clearBtn.hidden = state.query.length === 0;
      renderItemList();
    });

    clearBtn.addEventListener("click", function () {
      state.query = "";
      searchInput.value = "";
      clearBtn.hidden = true;
      renderItemList();
      searchInput.focus();
    });

    categoryList.addEventListener("click", function (evt) {
      var btn = evt.target.closest("button[data-area]");
      if (!btn) {
        return;
      }
      state.area = btn.dataset.area || ALL_AREA;
      renderCategories();
      renderItemList();
      categoryList.querySelector(".is-active").focus();
    });

    backLink.addEventListener("click", goBackToBrowse);
    homeLink.addEventListener("click", goBackToBrowse);

    window.addEventListener("hashchange", function () {
      syncRoute(true);
    });

  }

  ingestItems();
  renderCategories();
  renderItemList();
  initEvents();
  syncRoute(false);
})();
