"""Validate publishable HTML, local assets, fragments and metadata without a server."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json
import re

ROOT = Path(__file__).resolve().parents[1]

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path, self.ids, self.refs, self.errors = path, set(), [], []
        self.h1 = 0
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'h1': self.h1 += 1
        if 'id' in attrs:
            if attrs['id'] in self.ids: self.errors.append(f'Duplicate id: {attrs["id"]}')
            self.ids.add(attrs['id'])
        if tag == 'img' and not attrs.get('alt'): self.errors.append('Image missing alt text')
        for key in ('src', 'href'):
            if attrs.get(key): self.refs.append(attrs[key])
        for key in ('aria-controls', 'aria-labelledby'):
            for target in attrs.get(key, '').split(): self.refs.append('#' + target)

errors = []
for path in ROOT.glob('*.html'):
    source = path.read_text()
    page = Page(path); page.feed(source)
    errors += [f'{path.name}: {e}' for e in page.errors]
    if page.h1 != 1: errors.append(f'{path.name}: expected exactly one h1')
    for ref in page.refs:
        parsed = urlsplit(ref)
        if parsed.scheme or parsed.netloc: continue
        if not parsed.path:
            if parsed.fragment and parsed.fragment not in page.ids:
                errors.append(f'{path.name}: missing fragment {ref}')
        else:
            target = (path.parent / unquote(parsed.path)).resolve()
            if not target.is_relative_to(ROOT) or not target.is_file():
                errors.append(f'{path.name}: missing local asset {ref}')
    for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S):
        json.loads(raw)
for name in ('index.html', 'script.js', 'robots.txt', 'sitemap.xml'):
    source = (ROOT / name).read_text()
    if 'x5cgntw49w-cell.github.io' in source or 'github.com/x5cgntw49w-cell/' in source:
        errors.append(f'{name}: outdated GitHub account URL')
if errors: raise SystemExit('\n'.join(errors))
print('HTML, assets, anchors, ARIA references, structured data and account URLs: passed')
