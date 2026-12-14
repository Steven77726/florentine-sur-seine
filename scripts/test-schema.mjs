import {checkTopic} from '../editorial-review.mjs';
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
const context={checkTopic,articleGraph,serializeGraph,normalizeRentalArticle,formatFrenchDate:x=>x,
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

// Both manual entry points must publish the same theme, with no network in CI.
assert.equal(source,readFileSync(new URL('../validation-seo/index.html',import.meta.url),'utf8'));
for(const marker of ['class="f-header"','class="project-links"','</picture>','wa.me/33663659679','/devis-peniche.html','/florentine.css'])assert(html.includes(marker),marker);
const batch=source.slice(source.indexOf('    async function publishBatch('),source.indexOf("    $('#publishAllTop').onclick"));
const storage={
 'blog.html':readFileSync(new URL('../blog.html',import.meta.url),'utf8'),
 'sitemap.xml':readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8'),
 'editorial-studio/data/editorial-store.json':JSON.stringify({logs:[],articles:[
  {id:'one',slug:'test-local-unique',status:'brouillon',h1Title:'Titre',seoTitle:'Titre',lead:'Texte',metaDescription:'Description'},
  {id:'two',slug:'autre-local',status:'brouillon'}]})
};
let writes=0, items=[],status;
Object.assign(context,{
 isBusy:false, render(){}, showStatus:s=>{status=s}, utf8Decode:x=>x,getParisDateISO:()=> '2026-12-01',
 ghApi:async(path,method,data)=>{
   if(path.startsWith('/contents/'))return {content:storage[path.slice(10).split('?')[0]]};
   if(!method)return {object:{sha:'head'},tree:{sha:'base'}};
   if(path==='/git/trees')items=data.tree;
   if(method==='PATCH'){assert.equal(data.force,false);writes++}
   return {sha:'local'};
 }
});
vm.runInContext(batch,context);
assert.equal(writes,0);
await context.publishBatch(['one']);
assert.equal(writes,1,status);
const files=Object.fromEntries(items.map(i=>[i.path,i.content]));
assert(files['blog/test-local-unique.html'].includes('class="project-links"'));
assert(files['blog.html'].includes('href="/blog/test-local-unique.html"'));
assert(files['sitemap.xml'].includes('<loc>'+ORIGIN+'/blog/test-local-unique.html</loc>'));
assert.equal(JSON.parse(files['editorial-studio/data/editorial-store.json']).articles[1].status,'brouillon');
storage['blog.html']='';
await context.publishBatch(['one']);
assert.equal(writes,1);
console.log('PASS: manual publication, journal, sitemap and draft isolation with mocked GitHub.');

const sample='<h2><a href="/blog/deja.html">Comment préparer le repas de mariage en hiver</a></h2>';
assert.throws(()=>checkTopic({slug:'autre',h1Title:'Comment préparer le repas de mariage en hiver ?'},sample),/déjà publié/);
assert.throws(()=>checkTopic({slug:'nouveau',h1Title:'Préparer le repas de mariage en hiver'},sample,()=>false),/suspendue/);
checkTopic({slug:'deja',h1Title:'Comment préparer le repas de mariage en hiver'},sample);
assert(source.includes(readFileSync(new URL('./intentions.json',import.meta.url),'utf8').trim()));
console.log('PASS: doublon refusé, sujet proche soumis à relecture, URL existante préservée.');
