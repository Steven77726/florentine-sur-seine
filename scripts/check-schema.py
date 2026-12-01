"""Validate complete site graphs, visible facts, references and unchanged page content."""
import argparse
from collections import Counter
import importlib.util
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit
from datetime import datetime

ROOT=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('schema_model',ROOT/'scripts/schema-model.py')
model=importlib.util.module_from_spec(spec);spec.loader.exec_module(model)
parser=argparse.ArgumentParser();parser.add_argument('--vocabulary',type=Path);parser.add_argument('--compare',default='HEAD');parser.add_argument('--allow-price-correction',action='store_true')
args=parser.parse_args()
price_spec=importlib.util.spec_from_file_location('rental_price',ROOT/'scripts/replace-rental-price.py')
price_module=importlib.util.module_from_spec(price_spec);price_spec.loader.exec_module(price_module)
counts=Counter();dates=0;unchanged=0
vocab={}
if args.vocabulary:
    vocab={n['@id']:n for n in json.loads(args.vocabulary.read_text())['@graph']}
def arr(x):return x if isinstance(x,list) else [x]
def parents(t):
    result={t};todo=[t]
    while todo:
        for parent in arr(vocab.get(todo.pop(),{}).get('rdfs:subClassOf',[])):
            key=parent.get('@id')
            if key and key not in result:result.add(key);todo.append(key)
    return result
def walk(value,ids):
    if isinstance(value,list):
        for n in value:walk(n,ids)
    elif isinstance(value,dict):
        if set(value)=={'@id'}:
            assert value['@id'] in ids,('Unresolved reference',value)
        types=model.types(value)
        if types and vocab:
            ancestry=set().union(*(parents('schema:'+t) for t in types))
            for t in types:assert 'schema:'+t in vocab,('Unknown type',t)
            for prop,contents in value.items():
                if prop.startswith('@'):continue
                definition=vocab.get('schema:'+prop)
                assert definition,('Unknown Schema.org property',prop)
                domains={d['@id'] for d in arr(definition.get('schema:domainIncludes',[]))}
                assert not domains or ancestry & domains,(types,prop,'Invalid domain')
                ranges={r['@id'] for r in arr(definition.get('schema:rangeIncludes',[]))}
                for content in arr(contents):
                    if not isinstance(content,dict):continue
                    target=ids.get(content.get('@id'),content)
                    child_types=model.types(target)
                    if child_types:
                        child_ancestry=set().union(*(parents('schema:'+t) for t in child_types))
                        assert not ranges or child_ancestry & ranges,(types,prop,child_types,'Invalid range')
        for key,n in value.items():
            assert key not in ('aggregateRating','review','priceRange'),('Unsupported/unverified claim',key)
            if not key.startswith('@'):walk(n,ids)

for m in model.collect()['models']:
    path=ROOT/m['path'];html=path.read_text();blocks=model.LD_RE.findall(html)
    assert len(blocks)==1,(m['path'],'Duplicate JSON-LD script')
    graph=model.nodes_from_html(html)
    assert not re.search(r'1\s?500\s?€',json.dumps(graph,ensure_ascii=False)),(m['path'],'Obsolete tariff in JSON-LD')
    ids={n['@id']:n for n in graph}
    assert len(ids)==len(graph),(m['path'],'Duplicate entity IDs')
    for node in graph:counts.update(model.types(node));walk(node,ids)
    bytype=lambda t:[n for n in graph if t in model.types(n)]
    assert len(bytype('WebSite'))==1 and len(bytype('WebPage'))==1
    assert len(bytype('Organization'))==2
    assert len(bytype('BreadcrumbList'))==int(m['url']!=model.ORIGIN+'/')
    for trail in bytype('BreadcrumbList'):
        items=trail['itemListElement']
        assert [i['position'] for i in items]==list(range(1,len(items)+1))
        assert items[0]['item']==model.ORIGIN+'/' and items[-1]['item']==m['url']
        for item in items:
            target=urlsplit(item['item']).path.lstrip('/') or 'index.html'
            assert (ROOT/target).is_file(),(m['path'],'Broken breadcrumb',item)
    if m['post'] is not None:
        posts=bytype('BlogPosting');assert len(posts)==1
        assert posts[0]['headline']==m['name']
        for k in ('datePublished','dateModified'):
            if k in posts[0]:datetime.fromisoformat(posts[0][k].replace('Z','+00:00'))
    for faq in bytype('FAQPage'):
        qs=faq['mainEntity'];assert qs
        assert len({q['name'] for q in qs})==len(qs)
        for q in qs:
            assert q['name'] in m['text'],(m['path'],'Invisible FAQ question',q['name'])
            assert q['acceptedAnswer']['text'] in m['text'],(m['path'],'Invisible FAQ answer')
    assert len(bytype('Offer'))==len(m['offers'])
    for offer,visible in zip(bytype('Offer'),m['offers']):
        assert offer['price']==visible['price'] and offer['priceCurrency']=='EUR'
        assert visible['slot'] in offer['name'] and visible['days'] in offer['name']
        assert 'hors options' in offer['description']
        assert 'availability' not in offer and 'priceValidUntil' not in offer
    for venue in bytype('EventVenue'):
        assert venue['@id']==venue['url']+'#venue'
        assert venue['name'] in ('Florentine sur Seine','Mistinguett','Alizé')
        assert venue['address']['postalCode']==('92100' if venue['name']=='Florentine sur Seine' else '75012')
        assert 'maximumAttendeeCapacity' not in venue # no unconditional or guessed maximum
    old=subprocess.run(['git','show',args.compare+':'+m['path']],cwd=ROOT,text=True,capture_output=True)
    if old.returncode==0:
        strip=lambda text:model.LD_RE.sub('',text)
        expected=price_module.correct(old.stdout) if args.allow_price_correction else old.stdout
        assert strip(html)==strip(expected),(m['path'],'Change outside authorized price correction/JSON-LD')
        unchanged+=1
        previous={k:n[k] for n in model.nodes_from_html(old.stdout) if 'BlogPosting' in model.types(n) for k in ('datePublished','dateModified') if k in n}
        if previous:
            for k,v in previous.items():assert bytype('BlogPosting')[0].get(k)==v,(m['path'],'Historical date changed',k)
            dates+=1
print(json.dumps(dict(pages=unchanged,preserved_article_dates=dates,types=dict(counts),official_vocabulary_checked=bool(vocab)),ensure_ascii=False))
