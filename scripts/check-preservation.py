"""Comparer le lot optimisé à la version publique sauvegardée."""
from pathlib import Path
import json, re, subprocess, sys
from collections import Counter

root = Path(__file__).resolve().parents[1]
base = sys.argv[1]
def before(name):
    return subprocess.check_output(['git', 'show', base + ':' + name], cwd=root).decode()
def facts(source):
    graph = json.loads(re.search(r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>',source,re.S)[1])['@graph']
    return [(n.get('@id'), n.get('datePublished'), n.get('dateModified'), n.get('price'), n.get('priceCurrency'))
            for n in graph if n['@type'] in ('BlogPosting','Offer')]
def prices(source):
    return Counter(re.findall(r'\d[\d \u00a0\u202f]*€',source))
for name in ['editorial-studio/data/editorial-store.json','rental-data.mjs','rental-price-policy.mjs']:
    assert before(name) == (root/name).read_text(), name
urls = re.findall('<loc>(.*?)</loc>',before('sitemap.xml'))
for url in urls:
    name = url.split('.fr/')[1] or 'index.html'
    old, new = before(name), (root/name).read_text()
    assert facts(old) == facts(new), name
    assert prices(old) == prices(new), name
    assert url in (root/'sitemap.xml').read_text(), url
print(len(urls), 'URL, dates des articles, offres, montants en euros et stock éditorial préservés.')
