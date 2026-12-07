"""Add each form's name ("Alolan", "Paldean Combat Breed", ...) to data/dex_roster.json as `l`,
taken from the living form dex in data/dex_tracker.json, so other pages can match a form by its name."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
tracker = json.loads((root / 'data/dex_tracker.json').read_text())
labels = {}
for r in tracker['tabs']['lf']:
    if len(r) > 21 and r[21].strip():
        form = r[11].strip()
        if form and form.lower() != 'original':
            labels[r[21].strip().lower()] = form
path = root / 'data/dex_roster.json'
roster = json.loads(path.read_text())
for row in roster:
    row.pop('l', None)
    if row['k'] in labels:
        row['l'] = labels[row['k']]
path.write_text(json.dumps(roster, ensure_ascii=False, separators=(',', ':')))
print(sum('l' in r for r in roster), 'of', len(roster), 'rows have a form name')
