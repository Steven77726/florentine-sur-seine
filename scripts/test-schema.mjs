import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {articleGraph, serializeGraph, faqFromHtml, ORIGIN} from '../structured-data.mjs';
import {normalizeRentalArticle} from '../rental-price-policy.mjs';

const title='Un titre </script><script>alert(1)</script> & réel';
const graph=articleGraph({url:ORIGIN+'/blog/test.html',title,description:'Description',
  datePublished:'2026-12-01',content:'<h2>Questions fréquentes</h2><h3>Peut-on visiter ?</h3><p>Sur rendez-vous.</p>'});
const serialized=serializeGraph(graph);
assert(!serialized.includes('</script>'));
assert.equal(JSON.parse(serialized)['@graph'].find(n=>n['@type']==='BlogPosting').headline,title);
assert(graph['@graph'].find(n=>[].concat(n['@type']).includes('FAQPage')));
assert.equal(faqFromHtml('<h2>Préparer son événement</h2><h3>Pourquoi visiter ?</h3><p>Un conseil.</p>').length,0);
assert(!('dateModified' in graph['@graph'].find(n=>n['@type']==='BlogPosting')));
const priced=articleGraph({url:ORIGIN+'/blog/test-prices.html',title:'Tarifs',description:'Location',
  content:'<p>Le tarif de location commence à 1 800 € en journée et 2 500 € en soirée, hors options, sur devis.</p>'});
assert.deepEqual(priced['@graph'].filter(n=>n['@type']==='Offer').map(n=>n.price),[1800,2500]);
assert.equal(articleGraph({url:ORIGIN+'/blog/historical.html',title:'Historique',
  content:'<p>Un ancien prix de 1 500 €.</p>'})['@graph'].filter(n=>n['@type']==='Offer').length,0);

// Exercise the real historical publisher template, without network or publication.
const source=readFileSync(new URL('../validation-seo.html',import.meta.url),'utf8');
assert(source.includes('import {articleGraph, serializeGraph} from "/structured-data.mjs"'));
const build=source.slice(source.indexOf('    function buildArticleHtml('),source.indexOf('    async function loadStoreFromGitHub'));
const context={articleGraph,serializeGraph,normalizeRentalArticle,formatFrenchDate:x=>x,
  choosePhotoForCategory:()=>'/images/peniche-grand-salon.jpg',
  esc:x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')};
vm.createContext(context);vm.runInContext(build,context);
const html=context.buildArticleHtml({slug:'test',h1Title:title,metaDescription:'Description',seoTitle:'Test',lead:'Un test',sections:[]},'2026-12-01');
const blocks=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
assert.equal(blocks.length,1);
const generated=JSON.parse(blocks[0][1]);
for(const type of ['Organization','WebSite','WebPage','BlogPosting','BreadcrumbList'])assert(generated['@graph'].some(n=>n['@type']===type));
assert.equal(generated['@graph'].find(n=>n['@type']==='BlogPosting').datePublished,'2026-12-01');
assert.equal(generated['@graph'].find(n=>n['@type']==='BlogPosting').dateModified,'2026-12-01');
console.log('PASS: shared graph, safe JSON-LD serialization, factual FAQ extraction, real future-article template.');
