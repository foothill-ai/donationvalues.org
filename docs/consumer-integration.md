# Using the guide in a donation app

This non-normative design note describes one possible integration for DeductIt and other donor tools. It describes neither a live feature nor a required file format. The [public valuation method](donation-date-fmv.md#instructions-for-a-research-agent) defines the evidence rules. Under [equal access](../GOVERNANCE.md#equal-access), every app would use the same public releases and corrections at the same time.

## Import the 2026 catalog separately

The [2026.2 item catalog](catalog.md) supplies search terms and condition prompts. DeductIt’s 2025 importer expects two integer prices. Use a separate catalog reader keyed by edition and item ID, with optional valuation fields. Offer manual entry for unpriced items. Save a donor's own amount separately and preserve the original 2025 records. The catalog contains no conversion table for prior items.

## Capture a gift

Use the [donation-time questions](donation-date-fmv.md#what-to-record-at-donation-time) while the donor still has the goods. Offer dated photos and ask the donor to confirm any AI observations. Include gifts outside the app. Recheck delivery and annual totals after edits, imports and before filing. Mark incomplete totals as provisional.

## Select evidence by gift date

For DeductIt, preserve historical 2025 selections. For gifts from 2026 onward, use a matching edition and dated evidence only if available. Otherwise offer further research or manual entry. Never use fictional sales or pilot reports as guide values.

Require donor confirmation. Save the evidence reference, edition, suggested cents, selected cents and explanation with the donation. Preserve the exact evidence the donor relied on. The middle half of observed prices describes price dispersion. Mapping its endpoints to legacy “medium” and “high” quality levels would misrepresent the evidence.

## Proposed record for a donor-facing application

This sketch combines a research result with private donor records. It goes beyond the [pilot report](research-pilot.md). Keep private evidence and tax records in the donor’s own files, separate from the public dataset. Use only approved, de-identified descriptors in external model requests.

```text
Inputs: gift date, market, confirmed item specification, approved sources,
        permitted uses, available same-item evidence, search budget.
Apply the research steps above. Write the matching rules before retrieving
prices. Return the source records and decisions needed to replay the result.
If the source cannot be inspected, mark the candidate unverified.

Return:
  status = needs_details | insufficient_evidence | review | estimate
  question_or_reason, item_id, as_of, market, channel, unit, quantity
  searches[], model_decisions[], included_sale_ids[], excluded[{id, reason}]
  evidence_refs[], source_permissions[], method_version
  method, observation_window, sale_count, seller_count, material_differences
  unit_fmv_cents, observed_middle_half_cents, line_fmv_cents
  missing_documents[], appraisal_flags[], research_version, researched_at
Leave calculated amounts null unless status is estimate.
Report any separate tax or documentation issue even when FMV is estimable.
```

## Review and export

Follow the [documentation and appraisal guidance](donation-date-fmv.md#what-the-taxpayer-needs-if-examined). Block the ordinary deduction path for items below good used condition. Warn before the appraisal threshold so an appraiser can inspect the goods. Above the threshold, require appraisal review before marking the claim ready.

For the [2026 filing context](donation-date-fmv.md#2026-pilot-and-annual-releases), base Form 8283 and appraisal alerts on the property deduction before the itemizer floor. Check final applicable instructions and have a U.S. tax practitioner review filing prompts before release and each year thereafter.

Offer a private, readable export grouped by charity and delivery. Include the inventory, receipts, acknowledgments, photos, acquisition evidence, comparable sales, calculation, donor decisions and annual totals reconciled to the return. Highlight missing documents. See the [donor checklist](donation-date-fmv.md#checklist-for-a-donor).
