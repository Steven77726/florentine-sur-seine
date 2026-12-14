"""Check the published sitemap and internal navigation without network access."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1]
origin = 'https://florentine-sur-seine.fr/'
urls = [e.text for e in ElementTree.parse(root / 'sitemap.xml').iterfind('.//{*}loc')]
assert len(urls) == len(set(urls)), 'URL en double'
assert 'Sitemap: ' + origin + 'sitemap.xml' in (root / 'robots.txt').read_text()


class Page(HTMLParser):
    def __init__(self, url):
        super().__init__()
        self.ids = set()
        self.links = []
        self.canonicals = []
        self.url = url
        assert url.startswith(origin)
        self.feed((root / (url[len(origin):] or 'index.html')).read_text())
        assert self.canonicals == [url], url

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids.add(a['id'])
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonicals.append(a['href'])
        if tag == 'meta' and a.get('name') == 'robots':
            assert 'noindex' not in a['content'].lower(), self.url
        if tag == 'a' and a.get('href'):
            self.links.append(urljoin(self.url, a['href']))


pages = {url: Page(url) for url in urls}
pending = [origin]
seen = set()
while pending:
    url = pending.pop()
    if url in seen:
        continue
    seen.add(url)
    for link in pages[url].links:
        if not link.startswith(origin):
            continue
        parts = urlsplit(link)
        path = parts.path.lstrip('/') or 'index.html'
        assert (root / path).exists(), (url, link)
        target = origin + ('' if path == 'index.html' else path)
        if target in pages:
            if parts.fragment:
                assert parts.fragment in pages[target].ids, (url, link)
            pending.append(target)
assert seen == set(urls), set(urls) - seen
print(len(seen), 'pages accessibles depuis l’accueil, canoniques et ancres vérifiées.')

# Compare all three inventories independently of links from other pages.
articles = {origin + 'blog/' + f.name for f in (root / 'blog').glob('*.html')}
journal = {link for link in pages[origin + 'blog.html'].links if link.startswith(origin + 'blog/')}
assert articles == journal, articles ^ journal
assert articles == {u for u in urls if u.startswith(origin + 'blog/')}
for url in articles:
    source = (root / url[len(origin):]).read_text()
    main = source.split('<main', 1)[1].split('</main>', 1)[0]
    assert 'class="f-header"' in source and 'class="project-links"' in main, url
    assert '/devis-peniche.html' in main and 'wa.me/33663659679' in main, url
print(len(articles), 'articles au journal, dans le sitemap et avec liens de contact.')

# Compare the primary link in the article itself, independently of the global menu.
import json, re
rules = json.loads((root / 'scripts/intentions.json').read_text())
for url in articles:
    file = root / url[len(origin):]
    main = file.read_text().split('<main',1)[1].split('</main>',1)[0]
    primary = next(path for pattern,path,_ in rules if re.search(pattern,file.stem))
    assert f'href="/{primary}.html"' in main, (url, primary)
for url in urls:
    file = root / (url[len(origin):] or 'index.html')
    for srcset in re.findall(r'srcset="([^"]+)"',file.read_text()):
        for value in srcset.split(','):
            src = value.strip().split()[0]
            if src.startswith('/images/'):
                assert (root/src[1:]).is_file(), (url,src)
print("Liens thématiques et variantes d’images vérifiés.")
