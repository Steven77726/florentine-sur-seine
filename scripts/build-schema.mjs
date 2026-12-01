/* Compile JSON-LD into source HTML. Only application/ld+json scripts are replaced. */
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {pageGraph, serializeGraph, faqFromHtml, ORIGIN, PUBLISHER_ID, ORGANIZATION_ID} from '../structured-data.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const {models, venues} = JSON.parse(execFileSync('python3', [resolve(root, 'scripts/schema-model.py')], {encoding:'utf8', maxBuffer:16*1024*1024}));
const check = process.argv.includes('--check');
const ld = /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script\s*>/gi;
const ref = id => ({'@id':id});
const rentalID = ORIGIN + '/privatisation-peniche-florentine-boulogne.html#service';
const rental = v => ({'@type':'Service','@id':v.url+'#service',name:'Privatisation de '+v.name,
  serviceType:'Location de péniche pour événement privé ou professionnel',url:v.url,
  description:v.description,provider:ref(PUBLISHER_ID),brand:ref(ORGANIZATION_ID),
  availableChannel:{'@type':'ServiceChannel',serviceUrl:ORIGIN+'/devis-peniche.html',serviceLocation:ref(v['@id'])}});
let changed=0;
const counts={};
for (const model of models) {
  const path = resolve(root,model.path), before=readFileSync(path,'utf8');
  if (model.post) model.faq.push(...faqFromHtml(before.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || ''));
  const extra=[];
  const collection=['index.html','peniches.html'].includes(model.path);
  const dedicated=venues.find(v=>v.url===model.url);
  const commercial=['mariage-peniche-boulogne.html','anniversaire-fete-peniche.html','seminaire-soiree-entreprise-boulogne.html'].includes(model.path);
  const general=model.path==='privatisation.html';
  const related=collection?venues:dedicated?[dedicated]:commercial||general?[venues[0]]:[];
  for (const venue of related) extra.push({...venue},rental(venue));
  if (general || collection) extra.push({'@type':'Service','@id':ORIGIN+'/privatisation.html#service',
    name:'Privatisation de péniches',serviceType:'Prestations événementielles',
    description:'Anniversaire, mariage, soirée privée ou événement d’entreprise sur Florentine, Mistinguett ou Alizé.',
    url:ORIGIN+'/privatisation.html',provider:ref(PUBLISHER_ID),brand:ref(ORGANIZATION_ID),
    areaServed:['Paris','Boulogne-Billancourt']});
  if (commercial) extra.push({'@type':'Service','@id':model.url+'#service',name:model.name,
    description:model.description,url:model.url,provider:ref(PUBLISHER_ID),brand:ref(ORGANIZATION_ID),
    availableChannel:{'@type':'ServiceChannel',serviceUrl:ORIGIN+'/devis-peniche.html',serviceLocation:ref(venues[0]['@id'])}});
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
    if (!extra.some(n=>n['@id']===rentalID)) extra.push(rental(venues[0]));
    const rentalNode=extra.find(n=>n['@id']===rentalID);
    rentalNode.offers=[];
    model.offers.forEach((offer,i)=>{
      const id=venues[0].url+'#offer-'+(i+1);
      rentalNode.offers.push(ref(id));
      extra.push({'@type':'Offer','@id':id,name:'Location Florentine · '+offer.slot+' · '+offer.days,
        description:offer.slot+' · '+offer.days+'. Location de la péniche, hors options. Disponibilité, horaires et conditions à confirmer par devis.',
        url:venues[0].url+'#tarifs',price:offer.price,priceCurrency:'EUR',itemOffered:ref(rentalID)});
    });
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
if (check && changed) {console.error('Run node scripts/build-schema.mjs to update stale JSON-LD.');process.exitCode=1;}
