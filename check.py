"""Local fixture checks only. Run with Python 3 from any directory."""
import json
from pathlib import Path
def read(file): return json.loads((Path(__file__).parent/file).read_text())
v=read('venue.json')
show=read('show.json')
a,b=show['acts']
limit=v['page2']['wedgeMixLimit']
ids=[e['id'] for act in [a,b] for k in ['performers','sources','equipment'] for e in act[k]]
assert len(ids)==len(set(ids))
for act in [a,b]:
    assert all(s['performer'] in {p['id'] for p in act['performers']} for s in act['sources'])
    assert all(not e['sharingApproved'] for e in act['equipment'])
mix=lambda act:{p['id']:p['mix'] for p in act['performers']}
m=mix(b)
assert len(set(mix(a).values()))==limit==4
assert len(set(m.values()))==5
m['B-drums']=m['B-bass']
assert len(m)==5 and len(set(m.values()))==4
assert len(set(m.values())|{'B-sax-independent'})==5
assert [len(act['sources']) for act in [a,b]]==[8,10]
assert v['page2']['physicalWedgeCount'] is None
def assets(act):return {e['candidate']:e for e in act['equipment']}
left,right=assets(a),assets(b)
assert {k for k in left.keys() & right.keys() if left[k]['zone']!=right[k]['zone']}=={'house-stand-candidate'}
assert right['B-cymbals']['owner']=='unknown' and 'cymbals' in v['page3']['artistRequired']
assert 'A-guitar-amp' not in right and 'house-Deluxe' not in left
tests=read('evaluation.json')
assert len(tests)==30 and all(t['input'] and t['expected'] for t in tests)
print('Fixture assertions passed. No Agentplace or Luna tests executed.')
