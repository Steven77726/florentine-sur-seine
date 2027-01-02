import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../florentine.js',import.meta.url),'utf8');
function estimator(){
 const events={};const date={value:'',addEventListener(k,v){events['date:'+k]=v},setCustomValidity(v){this.error=v},reportValidity(){this.reported=true}};
 const output={},description={},quote={},error={};let slot='journee';
 const fields={'[name=date]':date,'[data-estimate-price]':output,'[data-estimate-description]':description,'[data-estimate-quote]':quote,'[data-estimate-error]':error};
 const form={querySelector:s=>s==='[name=slot]:checked'?{value:slot}:fields[s],addEventListener:(k,v)=>events[k]=v};
 const document={querySelector:()=>null,querySelectorAll:s=>s==='[data-estimate]'?[form]:[],getElementById:()=>null,createElement:()=>({setAttribute(){}}),head:{appendChild(){}},body:{appendChild(){}}};const location={};
 const NativeDate=Date;class FixedDate extends NativeDate{constructor(...args){super(...(args.length?args:['2026-11-27T12:00:00Z']))}}
 vm.runInNewContext(source,{document,Date:FixedDate,Intl,URLSearchParams,location});
 return {date,output,description,quote,error,events,location,setSlot:v=>slot=v};
}
test('Florentine: base, weekday, Thursday–Saturday and evening rates match the published offer',()=>{
 const e=estimator();assert.match(e.output.textContent,/1\s*800/);
 e.date.value='2026-12-02';e.events.change();assert.match(e.output.textContent,/1\s*800/);
 e.date.value='2026-12-03';e.events.change();assert.match(e.output.textContent,/2\s*000/);
 e.setSlot('soiree');e.events.change();assert.match(e.output.textContent,/3\s*000/);
 e.date.value='2026-12-06';e.events.change();assert.match(e.output.textContent,/2\s*700/);
});
test('the chosen date and slot are carried into the quote, and a past date cannot be submitted',()=>{
 const e=estimator();e.date.value='2026-12-03';e.setSlot('soiree');e.events.input();const url=new URL(e.quote.href,'https://florentine-sur-seine.fr');assert.equal(url.searchParams.get('peniche'),'florentine');assert.equal(url.searchParams.get('date'),'2026-12-03');assert.equal(url.searchParams.get('creneau'),'soiree');
 e.date.value='2026-11-01';e.events.input();assert.match(e.error.textContent,/aujourd’hui/);assert.equal(new URL(e.quote.href,'https://florentine-sur-seine.fr').searchParams.has('date'),false);e.events.submit({preventDefault(){}});assert.equal(e.location.href,undefined);assert.equal(e.date.reported,true);
});
function quoteForm(sourceCode='',search='?peniche=alize&creneau=soiree'){
 const src=fs.readFileSync(new URL('../devis-intelligent.js',import.meta.url),'utf8');
 const fields={'#q-boat':{value:'À conseiller'},'#q-date':{value:'',setCustomValidity(v){this.error=v},addEventListener(){}},'#q-slot':{value:'À définir'},'#q-event':{value:''},'#q-phone':{value:'',setCustomValidity(v){this.error=v},addEventListener(){}},'#q-email':{value:'test@example.invalid',required:false}};
 let valid=false;const events={},requests=[];
 const emailChoice={checked:false,addEventListener(k,fn){this[k]=fn}};
 const phoneChoice={checked:false,addEventListener(k,fn){this[k]=fn}},phoneField={hidden:true};
 const form={querySelector:s=>fields[s],reportValidity:()=>valid&&!fields['#q-date'].error&&!fields['#q-phone'].error&&(!fields['#q-email'].required||Boolean(fields['#q-email'].value)),addEventListener:(k,v)=>events[k]=v};
 const email={href:'mailto:contact@florentine-sur-seine.fr',addEventListener(k,fn){this.click=fn}},status={};
 const location={search,assign(v){this.target=v}};
 const origin={value:'Site Florentine'};
 const document={documentElement:{dataset:{contactSource:sourceCode}},getElementById:id=>({'smart-quote':form,'quote-email-button':email,'quote-status':status,'q-contact-email':emailChoice,'q-contact-phone':phoneChoice,'q-contact-phone-field':phoneField,'quote-origin':origin}[id])};
 class FormData{entries(){return [['Provenance',origin.value],['Nom','Test local'],['email',fields['#q-email'].value],['Événement','Anniversaire'],['Nombre d’invités','80'],['Péniche',fields['#q-boat'].value],['Date souhaitée',fields['#q-date'].value],['Créneau',fields['#q-slot'].value],['Description du projet','Cocktails & DJ ?']][Symbol.iterator]()}}
 const fetch=(...args)=>{requests.push(args);throw Error('Network requests must not be used by the direct email form')};
 vm.runInNewContext(src,{document,location,FormData,Intl,Date,URL,URLSearchParams,encodeURIComponent,fetch});
 const clickEmail=()=>{const e={prevented:false,preventDefault(){this.prevented=true}};email.click(e);return e;};
 return {fields,events,email,status,location,requests,form,emailChoice,phoneChoice,phoneField,clickEmail,setValid:v=>valid=v};
}
test('invalid quote does not open WhatsApp or mail; valid quote prepares both destinations',()=>{
 const q=quoteForm();assert.equal(q.fields['#q-boat'].value,'Alizé');assert.equal(q.fields['#q-slot'].value,'Soirée');
 q.events.submit({preventDefault(){}});assert.equal(q.clickEmail().prevented,true);assert.equal(q.location.target,undefined);
 q.setValid(true);q.events.submit({preventDefault(){}});const target=new URL(q.location.target);assert.equal(target.hostname,'wa.me');assert.equal(target.pathname,'/33781660629');assert.match(target.searchParams.get('text'),/test@example.invalid/);
 assert.equal(q.clickEmail().prevented,false);const mail=new URL(q.email.href);
 assert.equal(mail.protocol,'mailto:');assert.equal(mail.pathname,'contact@florentine-sur-seine.fr');
 assert.equal(mail.searchParams.get('subject'),'Demande de devis Florentine · Alizé');
 const body=mail.searchParams.get('body');assert.match(body,/Nom : Test local/);assert.match(body,/Nombre d’invités : 80/);assert.match(body,/Description du projet : Cocktails & DJ \?/);
 assert.match(body,/Date : à définir/);assert.match(body,/Créneau : Soirée/);assert.match(q.status.textContent,/Il reste à l’envoyer/);
 assert.equal(q.requests.length,0);
});
test('date validation blocks both invalid or past dates and still accepts an optional date',()=>{
 const q=quoteForm();q.setValid(true);const date=q.fields['#q-date'];
 date.value='20026-12-01';assert.equal(q.clickEmail().prevented,true);assert.match(date.error,/année sur 4 chiffres/);
 date.value='2020-12-01';assert.equal(q.clickEmail().prevented,true);assert.match(date.error,/aujourd’hui/);
 const future=new Date();future.setUTCFullYear(future.getUTCFullYear()+1);date.value=future.toISOString().slice(0,10);assert.equal(q.clickEmail().prevented,false);assert.equal(date.error,'');assert.match(new URL(q.email.href).searchParams.get('body'),new RegExp(date.value));
 date.value='';assert.equal(q.clickEmail().prevented,false);assert.equal(date.error,'');assert.equal(date.max,'9999-12-31');
});
test('email can be omitted on both contact channels unless the visitor asks for separate email follow-up',()=>{
 const q=quoteForm();q.setValid(true);q.fields['#q-email'].value='';
 q.events.submit({preventDefault(){}});assert.equal(new URL(q.location.target).hostname,'wa.me');assert.equal(new URL(q.location.target).pathname,'/33781660629');
 assert.equal(q.clickEmail().prevented,false);
 q.emailChoice.checked=true;q.emailChoice.change();assert.equal(q.fields['#q-email'].required,true);assert.equal(q.clickEmail().prevented,true);
 assert.equal(q.requests.length,0);
});
test('public quote links instruct the visitor to send the prepared message and do not load FormSubmit',()=>{
 const html=fs.readFileSync(new URL('../devis-peniche.html',import.meta.url),'utf8');
 assert.match(html,/<a class="btn secondary" id="quote-email-button" href="mailto:contact@florentine-sur-seine\.fr/);
 assert.match(html,/Vérifiez le message puis appuyez sur « Envoyer »/);assert.doesNotMatch(html,/formsubmit\.co/);assert.match(html,/https:\/\/wa\.me\/33781660629/);assert.match(html,/tel:\+33781660629/);
});

function acquisitionPage(search='',referrer=''){
 const location=new URL('https://florentine-sur-seine.fr/'+search);
 const original=['/devis-peniche.html?peniche=florentine','/blog.html','#tarifs','/confidentialite.html','https://wa.me/33781660629?text=Bonjour','https://unrelated.example/path'];
 const links=original.map(href=>({href,getAttribute(name){return name==='href'?this.href:null}}));
 const document={referrer,documentElement:{dataset:{}},getElementById:()=>null,querySelector:()=>null,querySelectorAll:s=>s==='a[href]'?links:[],createElement:()=>({setAttribute(){}}),body:{appendChild(){}}};
 vm.runInNewContext(source,{document,location,URL,URLSearchParams,Intl,Date});
 return {links,source:document.documentElement.dataset.contactSource};
}
test('recognized acquisition channel follows links and can be included in the prepared email without requests',()=>{
 const p=acquisitionPage('?utm_source=instagram','https://www.google.fr/');
 assert.equal(p.source,'instagram');
 assert.equal(p.links[0].href,'/devis-peniche.html?peniche=florentine&utm_source=instagram');
 assert.equal(p.links[1].href,'/blog.html?utm_source=instagram');
 assert.equal(p.links[2].href,'#tarifs');assert.equal(p.links[3].href,'/confidentialite.html');
 assert.match(new URL(p.links[4].href).searchParams.get('text'),/Provenance : Instagram/);
 assert.equal(p.links[5].href,'https://unrelated.example/path');
 const q=quoteForm('instagram');q.setValid(true);q.clickEmail();assert.match(new URL(q.email.href).searchParams.get('body'),/Provenance : Instagram/);
});
test('Google Business links keep their distinct source, recognized search referrals work, unrecognized sources are not copied',()=>{
 assert.equal(acquisitionPage('?utm_source=google-business').source,'google-business');
 assert.equal(acquisitionPage('','https://www.google.fr/search?q=peniche').source,'google');
 assert.equal(acquisitionPage('?utm_source=private-message','https://unrelated.example/abc').source,undefined);
 assert.equal(acquisitionPage('?utm_source=private-message','https://unrelated.example/abc').links[0].href,'/devis-peniche.html?peniche=florentine');
});

test('commercial landing pages can preselect each event without changing the editable selection',()=>{
 const types={anniversaire:'Anniversaire',mariage:'Mariage','bar-mitsva':'Bar-mitsva / Bat-mitsva','soiree-entreprise':"Soirée d'entreprise",seminaire:'Séminaire'};
 for(const [key,value] of Object.entries(types)){
  const q=quoteForm('', '?peniche=florentine&evenement='+key);
  assert.equal(q.fields['#q-event'].value,value);
  assert.equal(q.fields['#q-boat'].value,'Florentine sur Seine');
 }
 assert.equal(quoteForm('', '?evenement=__proto__').fields['#q-event'].value,'');
});
test('a contact callback accepts French and international phone formats and rejects malformed numbers',()=>{
 const q=quoteForm();q.setValid(true);q.phoneChoice.checked=true;q.phoneChoice.change();
 assert.equal(q.phoneField.hidden,false);
 const phone=q.fields['#q-phone'];
 for(const value of ['06 12 34 56 78','+33 6 12 34 56 78','0044 20 7946 0958','+1 (202) 555-0100']){
  phone.value=value;assert.equal(q.clickEmail().prevented,false,value);
 }
 for(const value of ['123','+33 abc','0000000000']){
  phone.value=value;assert.equal(q.clickEmail().prevented,true,value);
 }
});
test('direct phone, WhatsApp and email are available before the quote form',()=>{
 const page=fs.readFileSync(new URL('../devis-peniche.html',import.meta.url),'utf8');
 const intro=page.slice(page.indexOf('<div class="quote-direct"'),page.indexOf('<form id="smart-quote"'));
 assert.match(intro,/href="tel:\+33781660629"/);
 assert.match(intro,/href="https:\/\/wa.me\/33781660629/);
 assert.match(intro,/href="mailto:contact@florentine-sur-seine.fr"/);
});

test('mobile gallery thumbnails declare their actual display width and preserve the original lightbox photos',()=>{
 const gallery=fs.readFileSync(new URL('../photos.html',import.meta.url),'utf8');
 const tiles=[...gallery.matchAll(/<button class="photo-tile"[^>]+data-src="([^"]+)"[^>]*>\s*<picture[^>]*><source[^>]+srcset="([^"]+)" sizes="([^"]+)"/g)];
 assert.equal(tiles.length,7);
 for(const [,original,srcset,sizes] of tiles.slice(1)){
  assert.match(original,/\.jpg$/);assert.match(srcset,/-480\.webp 480w/);
  assert.match(sizes,/50vw - 26px/);
  const local=srcset.split(',')[0].trim().split(' ')[0];
  assert.ok(fs.existsSync(new URL('..'+local,import.meta.url)));
 }
 const home=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(home,/logo-florentine-240\.webp 240w, \/images\/logo-florentine-384\.webp 384w/);
 assert.match(home,/peniche-salon-panoramique-1200\.webp 1200w/);
 assert.match(home,/fetchpriority="high"/);
});
