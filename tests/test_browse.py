"""The browse layer extends the original catalog without supplying price data."""
import json
import unittest

from scripts.build_browse import DATA, build


class BrowseTests(unittest.TestCase):
    def test_published_files_match_and_keep_the_catalog_separate(self):
        expected = build()
        stem = DATA / 'browse-2026-p12'
        self.assertEqual(json.loads(stem.with_suffix('.json').read_text()), expected)
        self.assertEqual(stem.with_suffix('.js').read_text(),
                         'const browseData = ' + stem.with_suffix('.json').read_text().rstrip() + ';\n')
        base = json.loads((DATA / '2026.2/catalog.json').read_text())
        self.assertEqual(len(base['items']), 2011)
        self.assertEqual(len(expected['extraItems']), 393)
        self.assertEqual(len(expected['sections']), 22)
        self.assertEqual(sum(expected['counts'].values()), 2404)
        for row in expected['extraItems']:
            self.assertEqual(row['status'], 'unpriced')
            self.assertIsNone(row['unit_fmv_cents'])
            self.assertIn(row['group_id'], expected['extraGroups'])

    def test_mixed_groups_and_new_items(self):
        index = build()
        base = json.loads((DATA / '2026.2/catalog.json').read_text())
        primary = {r['name']: index['exceptions'].get(r['id'], index['groupSections'][r['group_id']])
                   for r in base['items'] + index['extraItems']}
        for name, section in [('Smartphone', 'phones'), ('Tablet computer', 'office'),
                              ('Sprinkler', 'garden'), ('Multimeter', 'tools'),
                              ('Tire inflator', 'auto'), ('Washing machine', 'appliances'),
                              ('Hair dryer', 'care'), ('Cat tree', 'pets'), ('TV antenna', 'home-av'),
                              ('Portable CD player', 'portable'), ('Toaster', 'kitchen')]:
            self.assertEqual(primary[name], section, name)
