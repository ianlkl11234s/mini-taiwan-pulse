import csv,hashlib,json,math
from pathlib import Path
import pytest
from build_area_comparisons import areas,build,compare
from statistics_artifacts import canonical
HERE=Path(__file__).resolve().parent

@pytest.fixture
def crosswalk(tmp_path):
 rows=csv.DictReader((HERE/'fixtures/township_codes.csv').open(encoding='utf-8'))
 path=tmp_path/'boundary.geojson';path.write_text(json.dumps({'features':[{'properties':r} for r in rows]},ensure_ascii=False));return path

def test_administrative_area_units_and_scope(crosswalk,tmp_path):
 town,county,meta=areas(crosswalk,tmp_path)
 assert len(town)==368 and len(county)==22
 assert county['63000']==pytest.approx(271.7997)
 assert sum(town.values())==pytest.approx(sum(county.values()))
 assert meta['source_url'].endswith('/8410')
 assert meta['cadastral_25070'].startswith('REJECTED')
 assert compare(100,2*100,100)==50 # 100 hectares / 2 km²
 assert compare(0,200,100)==0 and compare(2,0,100) is None

def numerator(root,dataset,indicator,dimensions,rows):
 """放一份假的公開分子檔，回傳清單裡的 selector"""
 body={'values':{'release':{'period_start':'2025-01-01','period_end':'2025-12-31','boundary_version':'TOWN_MOI_1140318'},'observations':rows},
  'sources':{'source':{}},'health':{},'geometry':{'geometry':{'boundary_version':'TOWN_MOI_1140318','level':'township'}}}
 raw=canonical(body);sha=hashlib.sha256(raw).hexdigest();path=root/f'artifacts/{sha}.json';path.parent.mkdir(exist_ok=True);path.write_bytes(raw)
 return {'dataset_id':dataset,'indicator_id':indicator,'dimensions':dimensions,'artifact':{'path':f'artifacts/{sha}.json','sha256':sha,'bytes':len(raw)}}

def test_area_math_integrity_and_missing_stays_missing(crosswalk,tmp_path):
 codes=sorted(areas(crosswalk,tmp_path)[0]);observed=lambda c,v:{'area_code':c,'value':v,'status':'observed'}
 selectors=[numerator(tmp_path,'land_use_township_statistics','paddy_area_hectare',{},[observed(c,float(i)) for i,c in enumerate(codes)]),
  numerator(tmp_path,'medical_resource_statistics','hospital_count',{'roc_year':'114'},[{'area_code':codes[0],'value':None,'status':'missing'}]+[observed(c,3) for c in codes[1:]])]
 manifest={'selectors':selectors,'geometries':[{'boundary_version':'COUNTY_MOI_1140318','level':'county'}],'catalog':{'indicators':[{'indicator_id':s['indicator_id'],'name':s['indicator_id']} for s in selectors]}}
 out=tmp_path/'area';build(out,manifest,crosswalk,tmp_path)
 delta=json.loads((out/'manifest-delta.json').read_text())
 assert {s['indicator_id'] for s in delta['selectors']}=={'paddy_county_area_share_pct','paddy_county_lq','paddy_township_admin_area_share_pct','hospital_count_per_km2_township'}
 missing=0
 for selector in delta['selectors']:
  ref=selector['artifact'];raw=(out/ref['path']).read_bytes()
  assert len(raw)==ref['bytes'] and hashlib.sha256(raw).hexdigest()==ref['sha256']
  body=json.loads(raw)
  for row in body['values']['observations']:
   if row['status']!='observed':assert row['value'] is None;missing+=1;continue
   x=row['inputs']
   if 'local_category_ha' in x:
    expected=(x['local_category_ha']/x['local_admin_ha'])/(x['national_category_ha']/x['national_admin_ha'])
   elif 'numerator_hectares' in x:expected=x['numerator_hectares']/x['denominator_hectares']*100
   else:expected=x['numerator']['value']/x['admin_area_km2']
   assert row['value']==pytest.approx(expected)
   assert math.isfinite(row['value'])
 assert missing==1
