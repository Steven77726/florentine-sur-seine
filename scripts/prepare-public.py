"""Normalise les exports validés du journal et les photos, sans publier de brouillon."""
from pathlib import Path
import re, json
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
journal = ROOT / 'blog.html'
header = re.search(r'<header class="f-header".*?</header>', journal.read_text(), re.S)[0]
assets = '<link rel="stylesheet" href="/florentine.css?v=geo1"><script defer src="/florentine.js?v=geo1"></script>'
venues = {
    'mistinguett': ('mistinguett-paris-bercy', 'Mistinguett à Paris-Bercy'),
    'alize': ('alize-paris-bercy', 'Alizé à Paris-Bercy'),
    'florentine': ('florentine-boulogne', 'Florentine à Boulogne-Billancourt')
}


rules = json.loads((ROOT / "scripts/intentions.json").read_text())

def primary(slug):
    return next((f'/{path}.html', label) for pattern,path,label in rules if re.search(pattern,slug))


def actions(slug):
    key = next((k for k in venues if k in slug), None)
    if not key and 'boulogne' in slug and 'bercy' not in slug:
        key = 'florentine'
    if key:
        path, label = venues[key]
        target = '/privatisation-peniche-' + path + '.html'
        visit = 'Bonjour, je souhaite organiser une visite de la péniche ' + label + '.'
    else:
        target, label = '/peniches.html', 'Comparer les trois péniches'
        visit = 'Bonjour, je souhaite organiser une visite. Quels créneaux pouvez-vous me proposer ?'
    query = '?peniche=' + key if key else ''
    return (f'<nav class="project-links" aria-label="Préparer votre événement"><a href="{target}">{label}</a>'
            f'<a class="btn" href="/devis-peniche.html{query}">Demander un devis</a>'
            f'<a href="https://wa.me/33663659679?text={quote(visit)}">Demander une visite sur WhatsApp</a></nav>')


def article(s, slug):
    if 'class="f-header"' not in s:
        if 'name="doomseo-id"' in s and '<main>' in s:
            s = re.sub(r'<style>body\{font:18px/1.75 system-ui;.*?</style>', '', s, flags=re.S)
            s = s.replace('<main>', '<main class="content-page">')
            s = re.sub(r'<body>\s*<nav>.*?</nav>', '<body>', s, count=1, flags=re.S)
            s = s.replace('</head>', '<link rel="stylesheet" href="/site.css"></head>')
            s = re.sub(r'(<h1>(.*?)</h1>)\s*<h2>\2</h2>', r'\1', s)
            s = s.replace('<footer>', '<footer class="document-footer">')
        s = re.sub(r'<header class="document-header">.*?</header>', '', s, count=1, flags=re.S)
        s = s.replace('<main class="content-page">','<main class="content-page" id="contenu">')
        s = s.replace('</head>', assets+'</head>').replace('<body>', '<body class="f-legacy"><a class="skip-link" href="#contenu">Aller au contenu</a>'+header)
    if 'class="project-links"' not in s:
        # Keep the original occasion link and message, make its destination clear.
        labels = {'anniversaire-fete-peniche':'Anniversaires et bar-mitsva',
                  'mariage-peniche-boulogne':'Mariages à Boulogne',
                  'seminaire-soiree-entreprise-boulogne':'Séminaires et soirées d’entreprise',
                  'privatisation':'Conditions de privatisation'}
        for name, label in labels.items():
            a = f'<a class="content-button" href="/{name}.html">'
            s = re.sub(re.escape(a)+r'[^<]*</a>', a+label+'</a>', s)
        s = s.replace('</main>', actions(slug)+'</main>')
    target, label = primary(slug)
    if target.endswith('mitsva-boulogne.html'):
        s = s.replace('href="/anniversaire-fete-peniche.html">Anniversaires et bar-mitsva',f'href="{target}">{label}')
        s = s.replace('href="/devis-peniche.html?peniche=florentine">Demander un devis', 'href="/devis-peniche.html?peniche=florentine&amp;occasion=mitsva">Demander un devis')
    main = s.split('<main',1)[1].split('</main>',1)[0]
    if f'href="{target}"' not in main:
        s = s.replace('<nav class="project-links"',f'<p class="related-occasion"><a href="{target}">{label}</a></p><nav class="project-links"')
    return s


def picture(match):
    img, stem = match[0], match[1]
    if not (ROOT / (stem+'.webp')).exists():
        return img
    base = re.sub(r'-(900|1600)$','',stem)
    small = base+'-900.webp'
    src = '/'+small+' 900w, ' if (ROOT / small).exists() else ''
    if (ROOT / (base+'-1600.webp')).exists():
        src += '/'+base+'-1600.webp 1600w, '
    src += '/'+base+'.webp '+('2160' if base.endswith('vue-du-quai') else '2048')+'w'
    if base.endswith('vue-du-quai'):
        img = img.replace('width="2048" height="1366"', 'width="2160" height="3840"')
    return f'<picture class="responsive-photo"><source type="image/webp" srcset="{src}" sizes="100vw">{img}</picture>'


def prepare(p):
    s = original = p.read_text()
    if p.parent.name == 'blog':
        s = article(s,p.stem)
    if p == journal:
        s = s.replace('<article><h2><a href="https://florentine-sur-seine.fr/blog/', '<article class="blog-entry"><h2><a href="/blog/')
    s = re.sub(r'(<a class="skip-link"[^>]*>Aller au contenu</a>)\s*\1',r'\1',s)
    s = s.replace('florentine.css?v=20261128-contact-prive','florentine.css?v=geo1')
    s = s.replace('devis-intelligent.js?v=20261128-no-public-phone','devis-intelligent.js?v=geo1')
    s = re.sub(r'(?<!sizes="100vw">)<img src="/(images/[^"]+)\.jpg"[^>]*>',picture,s)
    s = s.replace('florentine.js?v=20261128-contact-prive','florentine.js?v=geo1')
    if p.parent.name == 'blog' and 'class="project-links"' in s:
        # The contextual visit link already provides this action.
        s = re.sub(r'<a id="florentine-whatsapp".*?</a>', '', s, flags=re.S)
    if p.name.startswith('privatisation-peniche-'):
        for key, (slug, label) in venues.items():
            if slug in p.name:
                msg = quote('Bonjour, je souhaite organiser une visite de la péniche '+label+'.')
                s = re.sub(r'(<a id="florentine-whatsapp"[^>]+href="https://wa.me/33663659679[?]text=)[^"]+',lambda m:m[1]+msg,s)
    if 'class="f-header"' in s:
        s = s.replace('florentine.css?v=geo1','florentine.css?v=p2').replace('florentine.js?v=geo1','florentine.js?v=p2').replace('devis-intelligent.js?v=geo1','devis-intelligent.js?v=p2')
        s = s.replace('src="/logo-florentine.png?v=transparent-20261127" width=', 'src="/logo-florentine.png?v=transparent-20261127" srcset="/images/logo-160.webp 1x, /images/logo-256.webp 2x" width=')
    if p.name in ('index.html','peniches.html','privatisation.html'):
        # Keep the wide hero source intact. Smaller candidates for cards lower on the page.
        def card(m):
            return m[1]+m[2]+'-540.webp 540w, '+m[2]+'-900.webp 900w'
        s = re.sub(r'((?:<div class="venue-photo"><a [^>]+>|<figure class="feature-picture">)<picture class="responsive-photo"><source type="image/webp" srcset=")(/images/peniche-(?:salon-panoramique|grand-salon))-900.webp 900w',card,s)
    if p.name == 'bar-bat-mitsva-boulogne.html' or (p.parent.name == 'blog' and 'mitsva' in p.stem):
        s = s.replace('href="/devis-peniche.html"', 'href="/devis-peniche.html?peniche=florentine&amp;occasion=mitsva"')
        s = re.sub(r'<a href="/anniversaire-fete-peniche.html">[^<]*[Mm]itsva[^<]*</a>',
                   '<a href="/bar-bat-mitsva-boulogne.html">Bar et bat-mitsva sur la Seine</a>', s)
    if s != original:
        p.write_text(s)


if __name__ == '__main__':
    for file in [*ROOT.glob('*.html'), *(ROOT/'blog').glob('*.html')]:
        if file.name != 'validation-seo.html':
            prepare(file)
