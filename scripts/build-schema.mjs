/* Compile JSON-LD into source HTML. Only application/ld+json scripts are replaced. */
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {pageGraph, serializeGraph, faqFromHtml, rentalService as rental, rentalNodes, ORIGIN, PUBLISHER_ID, ORGANIZATION_ID} from '../structured-data.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const {models, venues} = JSON.parse(execFileSync('python3', [resolve(root, 'scripts/schema-model.py')], {encoding:'utf8', maxBuffer:16*1024*1024}));
const check = process.argv.includes('--check');
const ld = /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script\s*>/gi;
const ref = id => ({'@id':id});
const masterOffers=models.find(m=>m.path==='index.html').offers;
const facts={venue:venues[0],offers:masterOffers};
const factsPath=resolve(root,'rental-data.mjs');
const factsSource='// Generated from the visible Florentine venue page and rental table.\nexport default '+JSON.stringify(facts,null,2)+';\n';
const factsChanged=readFileSync(factsPath,'utf8')!==factsSource;
if (factsChanged && !check)writeFileSync(factsPath,factsSource);
let changed=0;
const counts={};
for (const model of models) {
  const path = resolve(root,model.path), before=readFileSync(path,'utf8');
  if (model.post) model.faq.push(...faqFromHtml(before.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || ''));
  const extra=[];
  const collection=['index.html','peniches.html'].includes(model.path);
  const dedicated=venues.find(v=>v.url===model.url);
  const commercial=['bar-bat-mitsva-boulogne.html','mariage-peniche-boulogne.html','anniversaire-fete-peniche.html','seminaire-soiree-entreprise-boulogne.html'].includes(model.path);
  const general=model.path==='privatisation.html';
  const related=(collection || general)?venues:dedicated?[dedicated]:commercial?[venues[0]]:[];
  for (const venue of related) extra.push({...venue},rental(venue));
  if (general || collection) extra.push({'@type':'Service','@id':ORIGIN+'/privatisation.html#service',
    name:'Privatisation de péniches',serviceType:'Prestations événementielles',
    description:'Anniversaire, mariage, soirée privée ou événement d’entreprise sur Florentine, Mistinguett ou Alizé.',
    url:ORIGIN+'/privatisation.html',provider:ref(PUBLISHER_ID),brand:ref(ORGANIZATION_ID),
    areaServed:['Paris','Boulogne-Billancourt']});
  if (general || collection) extra.push({
    '@type':'ItemList','@id':model.url+'#peniches',name:'Péniches à Paris et Boulogne-Billancourt',
    itemListElement:venues.map((v,i)=>({'@type':'ListItem',position:i+1,item:ref(v['@id'])}))
  });
  if (commercial) extra.push({'@type':'Service','@id':model.url+'#service',name:model.name,
    description:model.description,url:model.url,provider:ref(PUBLISHER_ID),brand:ref(ORGANIZATION_ID),
    areaServed:'Boulogne-Billancourt',availableChannel:{'@type':'ServiceChannel',serviceUrl:ORIGIN+'/devis-peniche.html',serviceLocation:ref(venues[0]['@id'])}});
  // Options are explicitly provisional and carry no invented price or certification.
  if (model.text.includes('Une prestation avec bartender confirmé')) {
    for (const [slug,name,description] of [
      ['bar-cocktails','Bar à cocktails & bartender','Une prestation avec bartender confirmé peut être étudiée au tarif par personne, en complément de la location.'],
      ['restauration','Restauration & réception','Des propositions de restauration casher peuvent être étudiées selon votre événement. Les formules lactées et carnées sont proposées séparément ; prestataires, disponibilité et certification sont à confirmer.']
    ]) {
      if (!model.text.includes(description)) throw Error('Option text no longer matches visible content');
      extra.push({'@type':'Service','@id':ORIGIN+'/privatisation.html#'+slug,name,description,
        provider:ref(PUBLISHER_ID),brand:ref(ORGANIZATION_ID),url:ORIGIN+'/privatisation.html'});
    }
  }
  if (model.offers.length) {
    for (const n of rentalNodes(model.text,facts)) {
      const index=extra.findIndex(x=>x['@id']===n['@id']);
      if (index<0)extra.push(n);else extra[index]=n;
    }
  }
  const graph=pageGraph(model,extra);
  const page=graph['@graph'].find(n=>n['@id']===model.url+'#webpage');
  if (dedicated) page.about=ref(dedicated['@id']);
  else if (collection) page.about=venues.map(v=>ref(v['@id']));
  for (const n of graph['@graph']) for(const type of [].concat(n['@type']))counts[type]=(counts[type]||0)+1;
  const script='<script id="florentine-structured-data" type="application/ld+json">'+serializeGraph(graph)+'</script>';
  let inserted=false;
  let after=before.replace(ld,()=>{if(inserted)return '';inserted=true;return script});
  if (!inserted) after=after.replace('</head>',script+'</head>');
  if (!after.includes(script))throw Error('Missing head: '+model.path);
  if (after!==before) {
    changed++;
    if (!check) writeFileSync(path,after);
  }
}
console.log(JSON.stringify({pages:models.length,changed,counts}));
if (check && (changed || factsChanged)) {console.error('Run node scripts/build-schema.mjs to update stale JSON-LD.');process.exitCode=1;}
