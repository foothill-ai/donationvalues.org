"""Build the public category index and original, price-free 2026 supplement."""
import argparse
import csv
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'public/data'
# Stable navigation keys are independent of display names and catalog editions.
SECTIONS = {
    'auto': ('Auto & travel gear', ''),
    'baby': ('Baby gear', 'CHA CHC CHD'),
    'linens': ('Bedding & linens', 'TXA TXB TXC TXD TXE'),
    'media': ('Books, movies & music', 'BOA BOB BOC BOD BOE'),
    'cameras': ('Cameras & lenses', 'ELB'),
    'clothing': ('Clothing, shoes & accessories', 'APA APB APC APD APE OWA OWB OWC OWD OWE FWA FWB FWC FWD FWE ACA ACC ACD ACE CHB CHE'),
    'office': ('Computers & office', 'ELA ELE OFA OFB OFC OFD OFE'),
    'home': ('Furniture, lighting & decor', 'FUA FUB FUC FUD FUE DEA DEB DEC DED DEE'),
    'care': ('Health & personal care', ''),
    'home-av': ('Home audio & TV', 'ELC'),
    'cleaning': ('Housekeeping & storage', 'HAD HAE HSA HSB HSC HSD HSE'),
    'kitchen': ('Kitchen & dining', 'KCA KCB KCC KCD KCE DTA DTB DTC DTD DTE HAA HAB'),
    'garden': ('Lawn, garden & patio', 'TLD TLE'),
    'bags': ('Luggage & backpacks', 'ACB'),
    'appliances': ('Major appliances', 'HAC'),
    'instruments': ('Musical instruments', 'CRE'),
    'pets': ('Pet supplies', ''),
    'phones': ('Phones & communication', ''),
    'portable': ('Portable audio & video', ''),
    'sports': ('Sports & outdoors', 'SPA SPB SPC SPD SPE OUA OUB OUC OUD OUE'),
    'tools': ('Tools & hardware', 'TLA TLB TLC'),
    'toys': ('Toys, crafts & games', 'ELD CRA CRB CRC CRD TYA TYB TYC TYD TYE'),
}
# Exceptions use stable numeric DV IDs, never the order of rows in the file.
MOVES = {
    'auto': [691],
    'tools': [*range(687, 691), *range(692, 701)],
    'portable': [47, 48, 53, 54, 55],
    'phones': [12, 94, 97, 98],
    'home-av': [84, 93, 99],
    'appliances': [975, 976, 977, 978, 981, 982],
    'garden': [1090, 1091, 1092, 1093, *range(1096, 1101)],
    'care': [1354, 1355, 1360],
    'baby': [1076, 1077, 1080],
    'sports': [1889, *range(1897, 1901)],
    'bags': [1886, 1888],
    'linens': [997, 1895],
    'kitchen': [947, 950, 951, 952, 953, 956, 1887],
}


def read_csv(name):
    with (ROOT / 'catalog' / name).open(encoding='utf-8', newline='') as src:
        return list(csv.DictReader(src))


def build():
    base = json.loads((DATA / '2026.2/catalog.json').read_text())
    groups = {g: key for key, (_, codes) in SECTIONS.items() for g in codes.split()}
    assert set(groups) == set(base['groups'])
    assert len(groups) == sum(len(v.split()) for _, v in SECTIONS.values())
    extra = {}
    for row in read_csv('browse-groups.csv'):
        g = row.pop('group_id')
        key = row.pop('department')
        assert g not in groups and all(row.values()) and None not in row
        groups[g] = key
        extra[g] = dict(row, category=SECTIONS[key][0])
    exceptions = {f'DV-{i:05d}': key for key, ids in MOVES.items() for i in ids}
    assert len(exceptions) == sum(map(len, MOVES.values()))
    assert exceptions.keys() <= {item['id'] for item in base['items']}
    supplement = read_csv('browse-items.csv')
    assert {r['group_id'] for r in supplement} == set(extra)
    norm = lambda s: re.sub('[^a-z0-9]', '', s.lower())
    known = {norm(t) for item in base['items'] for t in [item['name'], *item['aliases']]}
    for row in supplement:
        assert set(row) == {'id', 'group_id', 'name', 'aliases'}
        assert re.fullmatch('DVX-[0-9]{5}', row['id'])
        row.update(aliases=row['aliases'].split('|') if row['aliases'] else [],
                   status='unpriced', unit_fmv_cents=None)
        for word in [row['name'], *row['aliases']]:
            assert norm(word) and norm(word) not in known, word
            known.add(norm(word))
    items = base['items'] + supplement
    assignments = {i['id']: exceptions.get(i['id'], groups[i['group_id']]) for i in items}
    counts = Counter(assignments.values())
    assert len(assignments) == len(items) and counts.keys() == SECTIONS.keys()
    assert all(i['unit_fmv_cents'] is None and i['status'] == 'unpriced' for i in items)
    return dict(edition='2026-p12', base='2026.2', license='https://creativecommons.org/licenses/by/4.0/',
                attribution='DonationValues.org, 2026 category index and supplement',
                sections={k: name for k, (name, _) in SECTIONS.items()}, counts=counts,
                groupSections=groups, exceptions=exceptions, extraGroups=extra, extraItems=supplement)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    result = build()
    payload = json.dumps(result, ensure_ascii=False, separators=(',', ':'))
    for ext, content in [('json', payload), ('js', 'const browseData = ' + payload + ';')]:
        path = DATA / f"browse-{result['edition']}.{ext}"
        if args.check:
            if path.read_text() != content + '\n':
                raise SystemExit(f'Rebuild {path.name} with scripts/build_browse.py')
        else:
            path.write_text(content + '\n')
    print(len(result['sections']), 'sections,', len(result['extraItems']), 'additions,',
          sum(result['counts'].values()), 'item types, 0 donation values')
