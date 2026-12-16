# DonationValues.org

Free, community-maintained donation value project with a static donor site and a research pilot. Read README.md and CONTRIBUTING.md before making changes.

- This is a new project. No third-party values or source permissions have been accepted yet.
- Dataset licensing is intended to be CC BY 4.0. Confirm rights to redistribution under that license before adding third-party data; never treat a public guide as permission.
- Keep each value traceable to its original source, edition, condition assumptions, and permission record. Do not invent or silently combine source values.
- Do not commit private correspondence, personal information, or secrets.
- Keep the initial architecture simple. The public site is plain HTML, CSS and JavaScript in `public/`. Run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` and check the mobile menu, checklist, print view and links.
- GitHub Pages serves the `site-preview` branch, containing only the contents of `public/`. Check the current Pages configuration before publishing. Firebase configuration is available for the custom domain. Always specify an explicit verified project ID for Firebase commands.
- Use Python 3.10+ for the research pilot. Run `python3 -m unittest discover -s tests -v`, `python3 scripts/research.py --demo` and `git diff --check`. See docs/research-pilot.md for paid model runs and replay.
- Synthetic test records and pilot reports are ineligible for release. Keep input files, customer records and model reports outside the repository. Send only approved, de-identified descriptors to external models.
