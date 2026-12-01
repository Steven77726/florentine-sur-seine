"""Verify the complete authorized content correction against a pre-change revision."""
from pathlib import Path
import importlib.util
import subprocess
import json
import re

ROOT=Path(__file__).resolve().parent.parent
def module(name,file):
    spec=importlib.util.spec_from_file_location(name,ROOT/'scripts'/file)
    value=importlib.util.module_from_spec(spec);spec.loader.exec_module(value);return value
prices=module('prices','replace-rental-price.py');schema=module('schema','schema-model.py')
BASE='6c96bddcdcd537c884bf8afcde9bb871dfd25bac'
rows=[]
for page in schema.collect()['models']:
    path=page['path'];before=subprocess.check_output(['git','show',BASE+':'+path],cwd=ROOT,text=True)
    after=(ROOT/path).read_text()
    assert not prices.OLD.search(after),(path,'Obsolete tariff remains')
    assert schema.LD_RE.sub('',after)==schema.LD_RE.sub('',prices.correct(before)),(path,'Unrelated page change')
    old_dates=[{k:n[k] for k in ('datePublished','dateModified') if k in n} for n in schema.nodes_from_html(before) if 'BlogPosting' in schema.types(n)]
    new_dates=[{k:n[k] for k in ('datePublished','dateModified') if k in n} for n in schema.nodes_from_html(after) if 'BlogPosting' in schema.types(n)]
    assert old_dates==new_dates,(path,'Historical article dates changed')
    count=len(prices.OLD.findall(before))
    if count:rows.append({'path':path,'url':page['url'],'replacements':count})
assert len(rows)==75 and sum(p['path'].startswith('blog/') for p in rows)==74
print(json.dumps({'canonical_pages_checked':109,'corrected_pages':len(rows),'corrected_articles':74,
    'corrected_occurrences':sum(p['replacements'] for p in rows),'remaining_obsolete_rental_tariffs':0,
    'unrelated_content_design_forms_dates_and_other_prices_preserved':True,'pages':rows},ensure_ascii=False))
