"""Extract facts from existing HTML, without third-party dependencies or rewriting HTML."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin
import json
import re

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = 'https://florentine-sur-seine.fr'
LD_RE = re.compile(r'<script\b[^>]*\btype=[\"\']application/ld\+json[\"\'][^>]*>[\s\S]*?</script\s*>', re.I)
VOID = {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}

class Node:
    def __init__(self, tag='', attrs=(), parent=None):
        self.tag, self.attrs, self.parent, self.children = tag, dict(attrs), parent, []
    def text(self):
        if self.tag in ('script','style') or 'hidden' in self.attrs:
            return ''
        return re.sub(r'\s+', ' ', ' '.join(n if isinstance(n,str) else n.text() for n in self.children)).strip()
    def all(self, tag=None, cls=None):
        for n in self.children:
            if isinstance(n, Node):
                if (not tag or n.tag == tag) and (not cls or cls in n.attrs.get('class','').split()):
                    yield n
                yield from n.all(tag, cls)
    def first(self, tag=None, cls=None):
        return next(self.all(tag, cls), None)

class Document(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.root = Node(); self.current = self.root
        self.feed(html)
    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.current); self.current.children.append(n)
        if tag not in VOID: self.current = n
    def handle_startendtag(self, tag, attrs):
        self.current.children.append(Node(tag, attrs, self.current))
    def handle_endtag(self, tag):
        n = self.current
        while n.parent:
            if n.tag == tag:
                self.current = n.parent; return
            n = n.parent
    def handle_data(self, data):
        self.current.children.append(data)

def nodes_from_html(html):
    result = []
    for b in LD_RE.findall(html):
        data = json.loads(re.sub(r'^<script[^>]*>|</script\s*>$', '', b, flags=re.I))
        result.extend(data.get('@graph', [data]))
    return result

def types(n):
    t = n.get('@type', [])
    return t if isinstance(t, list) else [t]

def inspect(path):
    source = path.read_text()
    doc = Document(source).root
    metas = {n.attrs.get('name', n.attrs.get('property','')): n.attrs.get('content','') for n in doc.all('meta')}
    if 'noindex' in metas.get('robots','') or any(n.attrs.get('http-equiv','').lower()=='refresh' for n in doc.all('meta')):
        return None
    canon = next((n.attrs['href'] for n in doc.all('link') if n.attrs.get('rel')=='canonical'), None)
    if not canon: return None  # verification files, not content pages
    main = doc.first('main')
    if not main: raise ValueError(f'{path}: canonical page without main')
    h1 = main.first('h1')
    title = h1.text() if h1 else doc.first('title').text()
    description = metas.get('description','')
    # Historical 1,500 EUR copy contradicts the current visible rental table.
    # Do not amplify it in new structured data; use another real visible excerpt.
    if re.search(r'1\s?500\s?€',description):
        lead = main.first(cls='lead')
        description = lead.text() if lead and not re.search(r'1\s?500\s?€',lead.text()) else ''
    existing = nodes_from_html(source)
    post = next((n for n in existing if 'BlogPosting' in types(n)), None)
    is_post = path.parent.name == 'blog'
    if is_post and post is None:
        dates = list(main.all('time'))
        post = {'datePublished': dates[0].attrs.get('datetime')} if dates else {}
    if is_post:
        post = {k:post[k] for k in ('datePublished','dateModified','image','articleSection') if post.get(k)}
        # Use an actual image in the article, never an unrelated fallback photograph.
        image = main.first('img')
        if image and image.attrs.get('src'): post['image'] = urljoin(canon, image.attrs['src'])
        if not post.get('image') and metas.get('og:image'):
            post['image'] = urljoin(canon, metas['og:image'])
    trail = next((n for n in existing if 'BreadcrumbList' in types(n)), {})
    crumbs = [{'name':n['name'], 'url':n['item']} for n in trail.get('itemListElement', [])]
    if crumbs and crumbs[-1]['url'] == canon:
        crumbs[-1]['name'] = title
    if not crumbs and canon != ORIGIN + '/':
        crumbs = [{'name':'Accueil','url':ORIGIN + '/'}]
        if is_post: crumbs.append({'name':'Blog','url':ORIGIN + '/blog.html'})
        elif path.name.startswith('privatisation-peniche-'): crumbs.append({'name':'Nos péniches','url':ORIGIN + '/peniches.html'})
        crumbs.append({'name':title,'url':canon})
    faq = []
    for group in main.all(cls='faq-list'):
        for detail in group.all('details'):
            summary = detail.first('summary')
            paras = [p.text() for p in detail.all('p')]
            if summary and paras: faq.append({'name':summary.text(), 'text':' '.join(paras)})
    table = main.first('table', 'price-table')
    offers = []
    if table:
        rows = list(table.all('tr'))
        columns = [n.text() for n in rows[0].all('th')][1:]
        for row in rows[1:]:
            slot = row.first('th').text()
            for col, cell in zip(columns, row.all('td')):
                text = cell.text()
                if not re.fullmatch(r'[\d\s]+ €', text): raise ValueError('Unrecognized price: '+text)
                price = int(re.sub(r'\D','',text))
                offers.append({'slot':slot,'days':col,'price':price})
    return dict(path=str(path.relative_to(ROOT)),url=canon,name=title,description=description,
        breadcrumbs=crumbs,faq=faq,post=post if is_post else None,
        text=main.text(),offers=offers,existing=existing)

def venue(key, path, name, street, locality, postal):
    model = inspect(ROOT/path); text = model['text']
    for fact in [name,street,locality,postal]:
        if fact not in text: raise ValueError(f'Venue fact not visible: {fact}')
    doc = Document((ROOT/path).read_text()).root
    group = doc.first(cls='boat-stats')
    stats = [n for n in group.children if isinstance(n, Node)] if group else []
    props=[]
    for stat in stats:
        value=stat.first('strong').text()
        label=stat.first('span').text()
        props.append({'@type':'PropertyValue','name':label,'value':value,
            'description':'Capacités et configuration indicatives, à confirmer dans votre devis.'})
    image = doc.first('main').first('img')
    return {'@type':'EventVenue','@id':ORIGIN+'/'+path+'#venue','name':name,
        'url':ORIGIN+'/'+path,'description':model['description']+' Les capacités et conditions sont confirmées selon la configuration dans votre devis.',
        'address':{'@type':'PostalAddress','streetAddress':street,'addressLocality':locality,'postalCode':postal,'addressCountry':'FR'},
        **({'additionalProperty':props} if props else {}),
        **({'image':urljoin(model['url'],image.attrs['src'])} if image else {})}

def collect():
    models = [inspect(p) for p in sorted([*ROOT.glob('*.html'), *ROOT.glob('blog/*.html')]) if p.name!='validation-seo.html']
    models = [m for m in models if m]
    # Reuse the verified rental grid on pages that quote its current amounts in
    # prose or starting-price links. Never turn historic 1,500 EUR copy into an offer.
    grid = next(m['offers'] for m in models if m['path']=='index.html')
    for m in models:
        if m['offers']: continue
        for offer in grid:
            digits=str(offer['price'])
            amount=digits[0]+r'\s*'+digits[1:]
            if re.search(r'(?<!\d)'+amount+r'(?!\d)(?=[^€]{0,16}€)', m['text']):
                m['offers'].append(dict(offer))
    venues = [venue('florentine','privatisation-peniche-florentine-boulogne.html','Florentine sur Seine','52 quai du Point du Jour','Boulogne-Billancourt','92100'),
        venue('mistinguett','privatisation-peniche-mistinguett-paris-bercy.html','Mistinguett','Port de la Râpée','Paris','75012'),
        venue('alize','privatisation-peniche-alize-paris-bercy.html','Alizé','Port de la Râpée','Paris','75012')]
    home=(ROOT/'index.html').read_text(); legal=Document((ROOT/'mentions-legales.html').read_text()).root.text()
    assert 'Naelios' in legal and 'Florentine sur Seine' in home and 'https://www.instagram.com/florentine_sur_seine' in home
    return {'models':models,'venues':venues}

if __name__ == '__main__': print(json.dumps(collect(),ensure_ascii=False))
