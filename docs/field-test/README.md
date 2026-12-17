# Thirty donations, sixty searches

December 17, 2026 · [Issue #3](https://github.com/foothill-ai/donationvalues.org/issues/3) · [Frozen protocol](protocol.md) · [Cases](items.csv)

**Start with a resale operator’s checkout and inventory records.** Public search found two plausible sold listings with a visible item amount. Neither supplied enough evidence for the pilot to verify a comparison. Reducing the minimum from five verified sales to one would still have left all 30 gifts unpriced.

## What we tried

We fixed the 30 hypothetical donations and [search plan before retrieval](https://github.com/foothill-ai/donationvalues.org/tree/97cf851b3c5bf458753197fbf3e888d6c60613f5/docs/field-test). The cutoff was December 15, 2026, with a 90-day window beginning September 17. We chose a U.S. online market for 22 items and local pickup in the San Francisco Bay Area for eight lamps and chairs. Every item was in good used condition.

AI agents ran two public searches per item and inspected promising results within a 15-minute ceiling per item. We stopped after the bounded searches and did not use the full time allowance. Agents worked in parallel. We saw inaccessible listings, search rate limits and search snippets that disagreed with the opened page. These results measure this retrieval attempt. A zero means we could not verify a sale, not that none occurred.

| Search log | Cases | Sold amount leads | At least one verified sale | Passed count and seller checks |
| --- | ---: | ---: | ---: | ---: |
| [Shirts and jeans](clothing.csv) | 8 | 1 | 0 | 0 |
| [Coats and shoes](coats-shoes.csv) | 8 | 0 | 0 | 0 |
| [Lamps and chairs](local.csv) | 8 | 0 | 0 | 0 |
| [Toasters and pressure cookers](appliances.csv) | 6 | 1 | 0 | 0 |
| **Total** | **30** | **2** | **0** | **0** |

The logs retain the queries, a public source and a short assessment for each case. For individual local classified ads we now link only to the platform. We did not preserve listing snapshots or independently verify the agent observations. Marketplace pages can change or disappear. A **sold amount lead** means we saw a plausible item marked sold in the window with a visible item amount separated from shipping and no obvious unresolved offer. It does not prove settlement. A **verified sale** also requires a defensible match on item, unit, market, date and condition, evidence of the actual price after discounts and a check for returns and duplicates. Public redistribution permission is a separate question. We did not obtain it for individual listings, and we publish no transaction amounts.

- [Case 06](https://www.ebay.com/itm/397450923696) matched the jeans model and size. The garment was graded excellent, above the target condition. We could not verify adjustments or returns.
- [Case 28](https://www.ebay.com/itm/327427408158) showed a discounted six-quart pressure cooker. We could not confirm the inner pot or reversal history.
- As a sensitivity check, counting the advertised amounts on [case 10](https://www.ebay.com/itm/336805436634) and [case 30](https://www.ebay.com/itm/366689322543) would add two leads. Both offered negotiation. That option alone proves neither that an offer was accepted nor the final amount paid.

Even treating all four leads as usable would fall below the [15-case trigger](../market-context.md#next-test-with-individual-sales) for prioritizing partner records. No case met the five-sale and three-seller screen. The largest gap came before the sample-size check.

## Can AI find a useful search lead?

Separately, we gave Sonnet 5.5 and Fable 5.2 the same 30 descriptions and 286 eligible labels from [Mustgo’s open data](https://getmustgo.com/data). We used the [same file, attribution and filters](../market-context.md#what-the-test-used) as the earlier check. The [lookup log](lookups.csv) records selected identifiers and blank cells for abstentions. Adapted from Mustgo under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The models saw no prices.

| Instruction | Agreed on a label | Disagreed | Both declined | Reported model cost |
| --- | ---: | ---: | ---: | ---: |
| Require the named model when given | 2 | 5 | 23 | $0.201 |
| Allow the same brand and broader product family (exploratory, after seeing results) | 7 | 0 | 23 | $0.186 |

In all five strict disagreements (03, 06, 07, 10 and 11), Sonnet declined and Fable returned a broader family despite the instruction to require the named model. We then relaxed that rule and reused the same cases. Seven agreements measure search leads only. They cannot establish accuracy on new cases. There was one run per model per instruction. The price of the successful model requests excludes web search, labor and the separate PR review.

The wider search picked up five generic families, including Levi’s jeans for a specific 505. All seven leads were clothing or shoes. The new `--family-leads` option returns a label and check date without any price. Agreement on a name cannot tell us the price of that particular item. Both models share a provider. We have no independent human comparison, held-out accuracy result or validated FMV from this test.

## Follow-up experiments

We tried a [commercial sales API](../commercial-pilot.md), checked [which guides share sources](../guide-sources.md) and tested [AI matching on fictional inventory](../inventory-test/README.md). These separate tests leave the original search counts unchanged. A shop can now [check whether checkout descriptions lose details](../store-join.md) without sending us any records.

## Reproduce the counts

Run the offline count from the repository root. It checks case IDs and recomputes the table totals from the logs.

```sh
python3 docs/field-test/summarize.py
```

To repeat the **paid** catalog comparison, use the [Claude Code prerequisites](../research-pilot.md). This sends only the public test descriptions and catalog labels. Each of the four model requests has a $2 cap. Retain the input hash to distinguish new source editions. Outputs can vary.

```sh
python3 - <<'PY'
import csv, json
from datetime import date
from urllib.request import urlopen
from scripts import market_context as m

with open("docs/field-test/items.csv", encoding="utf-8", newline="") as stream:
    items = [r["description"] for r in csv.DictReader(stream)]
with urlopen(m.CSV_URL, timeout=20) as response:
    data = response.read()
for broad in (False, True):
    result = m.lookup(data, date(2026, 12, 15), items, True, family_leads=broad)
    print(broad, result["sha256"], result["coverage"])
    for model, review in result["reviews"].items():
        print(model, review["cost_usd"], json.dumps(review["decisions"]))
PY
```

## Next experiment

Ask one store to [check its export header locally](../partner-sample.md#check-the-column-names-first). Start with a category the store can describe well. Determine whether a sale line can be joined to item condition, a final price and any later return. If those fields exist, measure coverage on 90 days of de-identified records before requesting more locations. Compare AI-assisted matches with a separately labeled sample and test prices on held-out sales against a simple category median. Human search and labeling remain outstanding.
