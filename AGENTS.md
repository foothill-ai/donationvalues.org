# DonationValues.org

Free donation value project maintained by Foothill AI with a static donor site and a research pilot. Read README.md, CONTRIBUTING.md and GOVERNANCE.md before making changes.

- The November 2026 resale comparison uses licensed Mustgo summaries only. See docs/resale.md for attribution and limits. Run python3 scripts/build_resale.py --check. These summaries never supply donation values.
- Original software and accompanying documentation use MIT (LICENSE). Original dataset contributions use CC BY 4.0 (LICENSE-DATA). Confirm redistribution rights before adding third-party data. Publish the same releases to everyone at the same time.
- Keep each value traceable to its original source, edition, condition assumptions, and permission record. Do not invent or silently combine source values.
- Do not commit private correspondence, personal information, or secrets.
- The item catalog uses catalog/items.csv and catalog/groups.csv. Keep IDs stable. Run `python3 scripts/build_catalog.py` to regenerate static files and `python3 scripts/build_catalog.py --check` to verify them. Follow docs/catalog.md for edition changes. Keep prices null and preserve the worksheet's connection restrictions.
- Keep the initial architecture simple. The public site is plain HTML, CSS and JavaScript in `public/`. Run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` and check the mobile menu, checklist, print view and links.
- GitHub Pages serves donationvalues.org from the `site-preview` branch. Check the current Pages configuration before publishing. Copy the contents of `public/` and preserve the existing CNAME. Always specify an explicit verified project ID for Firebase commands.
- Use Python 3.10+ for the research pilot. Run `python3 -m unittest discover -s tests -v`, `python3 scripts/research.py --demo` and `git diff --check`. See docs/research-pilot.md for paid model runs and replay.
- Synthetic test records and pilot reports are ineligible for release. Keep real input files, customer records and raw model reports outside the repository. For offline tests only, Git may contain frozen fictional fixtures and price-free decision labels for those fixtures or cleared public catalogs. Document source rights and attribution. These test artifacts cannot supply guide values. Send only approved, de-identified descriptors to external models.
- Keep worksheet inputs in the browser. Verify print output, clear, receipt separation, duplicate exclusions and median calculations. The private worksheet must never fill the donor's chosen value.
- Run `python3 scripts/assess_export.py --demo` for the local field check. See docs/market-context.md for the separate catalog experiment. Never count a summary as individual sales or promote one to a guide price.
- Replay the fictional inventory trial with `python3 scripts/inventory_test.py`, then separately with `--short` and `--position`. Only `--ai` incurs Claude Code charges. See docs/store-join.md for the offline two-file check in scripts/check_join.py. Never send the shop files to the models.
- See docs/jeans-pilot.md for the brand comparison, seller check and held-out test. Run `python3 scripts/check_jeans_feed.py --demo` and `python3 scripts/validate_jeans.py --demo` offline. Keep seller files on the seller’s machine.
