"""Turn CORD v2 (naver-clova-ix/cord-v2, CC BY 4.0) test receipts into eval cases.

Usage: python -I scripts/cord-import.py eval/private/cord-raw/test.parquet 40
Writes eval/private/cord-NNN.<ext> (image, gitignored) and eval/expected/cord-NNN.json.
Skips receipts whose ground truth is ambiguous for our schema: toppings (sub items),
negative or decimal prices, or a line total that does not divide by its qty.
"""
import json, re, sys
import pyarrow.parquet as pq

def money(s):
    if not isinstance(s, str) or s.strip().startswith('-') or re.search(r'[.,]\d{2}$', s.strip()):
        return None
    digits = re.sub(r'\D', '', s)
    return int(digits) if digits else None

def qty(s):
    if s is None:
        return 1
    m = re.match(r'\s*(\d+)', str(s))
    return int(m.group(1)) if m and int(m.group(1)) > 0 else None

def convert(gt):
    menu = gt.get('menu')
    menu = [menu] if isinstance(menu, dict) else menu
    total = (gt.get('total') or {}).get('total_price') if isinstance(gt.get('total'), dict) else None
    if not menu or not isinstance(total, str) or money(total) is None:
        return None
    items = []
    for m in menu:
        if not isinstance(m, dict) or 'sub' in m or not isinstance(m.get('nm'), str):
            return None
        q, line = qty(m.get('cnt')), money(m.get('price'))
        if q is None or line is None or line % q:
            return None
        items.append({'name': m['nm'].strip(), 'qty': q, 'unitPrice': line // q, 'lineTotal': line})
    sub = (gt.get('sub_total') or {}).get('subtotal_price') if isinstance(gt.get('sub_total'), dict) else None
    return {'source': 'paper', 'platform': None, 'merchant': None, 'items': items,
            'subtotal': money(sub) if isinstance(sub, str) else None, 'adjustments': [], 'totalPaid': money(total)}

rows, want, n = pq.read_table(sys.argv[1]).to_pylist(), int(sys.argv[2]), 0
for i, r in enumerate(rows):
    case = convert(json.loads(r['ground_truth'])['gt_parse'])
    if case is None:
        continue
    ext = (r['image']['path'] or '.png').rsplit('.', 1)[-1].lower()
    open(f'eval/private/cord-{i:03d}.{ext}', 'wb').write(r['image']['bytes'])
    json.dump(case, open(f'eval/expected/cord-{i:03d}.json', 'w'), indent=2, ensure_ascii=False)
    n += 1
    if n == want:
        break
print(f'{n} cases written')
