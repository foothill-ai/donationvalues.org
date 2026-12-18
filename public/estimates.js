// The reference edition is separate from the descriptive catalog and private worksheet.
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2,
  trailingZeroDisplay: 'stripIfInteger'
});

async function loadEstimates() {
  const response = await fetch('data/estimates-2026.1/estimates.json', {
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw Error('Estimate file unavailable');
  const data = await response.json();
  if (data.kind !== 'ai_reference_estimates' || data.schema_version !== 1 ||
      data.currency !== 'USD' || data.catalog_edition !== '2026.2' ||
      data.sales_count !== 0 || data.method !== 'median_of_three_model_opinions' ||
      data.edition !== '2026.1' || data.as_of !== '2026-12-18' ||
      !Array.isArray(data.items) || !data.item_count || data.items.length !== data.item_count) {
    throw Error('Invalid estimate edition');
  }
  const estimates = new Map();
  for (const row of data.items) {
    const inputs = row.inputs_cents;
    if (!/^DV-\d{5}$/.test(row.id) || estimates.has(row.id) ||
        ![row.name, row.category, row.unit, row.assumption].every(s => typeof s === 'string' && s.trim()) ||
        !Array.isArray(inputs) || inputs.length !== 3 ||
        !inputs.every(n => Number.isSafeInteger(n) && n > 0) ||
        Math.max(...inputs) * 4 > Math.min(...inputs) * 7 || row.estimate_cents > 5000 ||
        [...inputs].sort((a, b) => a - b)[1] !== row.estimate_cents) {
      throw Error('Invalid estimate');
    }
    estimates.set(row.id, row);
  }
  return estimates;
}
