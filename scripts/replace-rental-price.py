"""One-off, reviewed correction of obsolete rental amounts. Does not touch dates or tax text."""
from pathlib import Path
import json
import re

ROOT=Path(__file__).resolve().parent.parent
OLD=re.compile(r'(?<!\d)1(?:[\s\u00a0\u202f.]|&nbsp;|&#160;|&#8239;|&#x0*a0;|&#x0*202f;|\\u00a0|\\u202f)*500(?:[\s\u00a0\u202f]|&nbsp;|&#160;|&#8239;)*(?:€|&euro;|EUR)(?![a-z])',re.I)

def correct(text):
    return OLD.sub(lambda m:m.group(0).replace('500','800',1),text)

if __name__=='__main__':
    paths=[*ROOT.glob('*.html'),*ROOT.glob('blog/*.html'),ROOT/'editorial-studio/data/editorial-store.json']
    rows=[]
    for path in paths:
        before=path.read_text();after=correct(before)
        if before==after:continue
        count=len(OLD.findall(before));path.write_text(after)
        rows.append({'path':str(path.relative_to(ROOT)),'replacements':count})
    print(json.dumps({'files':len(rows),'pages':sum(r['path'].endswith('.html') for r in rows),
        'occurrences':sum(r['replacements'] for r in rows),'details':rows},ensure_ascii=False))
