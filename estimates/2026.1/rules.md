# Selection rules for edition 2026.1

Start with 494 ordinary product types and their units in targets.csv. Run prompt.txt in three tool-free sessions per target with Claude Haiku 5.5. For each of a, b and c, sort ascending by SHA-256 of UTF-8 DV-2026.1|letter|item-ID with the actual letter and full ID substituted. Send consecutive batches of 40, last batch shorter, as CSV without header after a blank line. Retry malformed outputs as a whole. Save each run's integer cents in the matching column.

Withhold the item if any session abstains (zero), the largest estimate exceeds 1.75 times the smallest or the median exceeds $50. Otherwise take the middle of the three amounts. These are editorial limits for a low-dollar pilot. They measure consistency and limit scope, not accuracy. Exclude additional items only with an explicit written reason, never adjust a number by hand. Do not replace excluded items in this edition. Reviewed scenarios use no third-party numerical inputs.
