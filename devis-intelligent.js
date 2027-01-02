(()=>{'use strict';
const form=document.getElementById('smart-quote');if(!form)return;
const boat=form.querySelector('#q-boat'),date=form.querySelector('#q-date'),slot=form.querySelector('#q-slot');
const contactPhone=document.getElementById('q-contact-phone'),phoneField=document.getElementById('q-contact-phone-field'),phoneInput=form.querySelector('#q-phone');
const emailInput=form.querySelector('#q-email'),contactEmail=document.getElementById('q-contact-email');
const recipient='contact@florentine-sur-seine.fr';
if(contactPhone&&phoneField&&phoneInput){
 const updateContact=()=>{phoneField.hidden=!contactPhone.checked;phoneInput.required=contactPhone.checked;phoneInput.disabled=!contactPhone.checked;phoneInput.setCustomValidity('');};
 contactPhone.addEventListener('change',updateContact);phoneInput.addEventListener('input',()=>phoneInput.setCustomValidity(''));phoneInput.addEventListener('invalid',validatePhone);updateContact();
}
const params=new URLSearchParams(location.search),known={florentine:'Florentine sur Seine',mistinguett:'Mistinguett',alize:'Alizé'};
if(known[params.get('peniche')])boat.value=known[params.get('peniche')];
const eventField=form.querySelector('#q-event');
const eventTypes={anniversaire:'Anniversaire',mariage:'Mariage','bar-mitsva':'Bar-mitsva / Bat-mitsva','soiree-privee':'Soirée privée','soiree-entreprise':"Soirée d'entreprise",seminaire:'Séminaire'};
const selectedEvent=params.get('evenement');
if(eventField && Object.hasOwn(eventTypes,selectedEvent))eventField.value=eventTypes[selectedEvent];
// Attribute received requests without cookies, analytics calls or arbitrary parameter values.
const originField=document.getElementById('quote-origin');
if(originField){
 const sources={google:'Google','google-business':'Google Business',instagram:'Instagram',facebook:'Facebook',shotgun:'Shotgun',privateaser:'Privateaser','abc-salles':'ABC Salles',funbooker:'Funbooker',kactus:'Kactus','1001salles':'1001Salles',pagesjaunes:'PagesJaunes',bing:'Bing',chatgpt:'ChatGPT'};
 const raw=(params.get('utm_source')||'').trim().toLowerCase();
 const explicit=['gmb','gbp','google_business'].includes(raw)?'google-business':raw;
 const source=Object.hasOwn(sources,explicit)?explicit:(document.documentElement?.dataset.contactSource||'');
 const pages={'/':'Accueil','/privatisation.html':'Privatisation','/privatisation-peniche-florentine-boulogne.html':'Florentine Boulogne','/anniversaire-fete-peniche.html':'Anniversaire / bar-mitsva','/mariage-peniche-boulogne.html':'Mariage','/seminaire-soiree-entreprise-boulogne.html':'Entreprise','/peniches.html':'Nos péniches','/blog.html':'Journal'};
 let fromPage='';
 try{const ref=new URL(document.referrer);if(ref.origin===location.origin)fromPage=pages[ref.pathname]||(ref.pathname.startsWith('/blog/')?'Article du journal':'Autre page du site');}catch{}
 originField.value=[Object.hasOwn(sources,source)?sources[source]:'Site Florentine',fromPage].filter(Boolean).join(' · ');
}
const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const d=Object.fromEntries(parts.map(p=>[p.type,p.value]));const today=d.year+'-'+d.month+'-'+d.day;date.min=today;date.max='9999-12-31';
if(/^\d{4}-\d{2}-\d{2}$/.test(params.get('date')||'')&&params.get('date')>=today)date.value=params.get('date');
if(params.get('creneau')==='journee')slot.value='Journée';else if(params.get('creneau')==='soiree')slot.value='Soirée';
function validateDate(){
 const value=date.value;
 let error='';
 if(value&&!/^\d{4}-\d{2}-\d{2}$/.test(value))error='Indiquez une année sur 4 chiffres, par exemple 2027.';
 else if(date.validity?.badInput)error='Complétez la date au format jour / mois / année (4 chiffres).';
 else if(value&&Date.parse(value+'T00:00:00Z')<Date.parse(today+'T00:00:00Z'))error='Choisissez une date à partir d’aujourd’hui.';
 date.setCustomValidity(error);
}
function validatePhone(){
 if(!phoneInput)return;
 const value=phoneInput.value.trim();
 const compact=value.replace(/[\s.()\-]/g,'');
 const validNumber=/^0[1-9]\d{8}$/.test(compact)||/^\+[1-9]\d{7,14}$/.test(compact)||/^00[1-9]\d{7,14}$/.test(compact);
 phoneInput.setCustomValidity(contactPhone?.checked&&!validNumber?'Indiquez un numéro français à 10 chiffres ou international avec indicatif, par exemple +33 6 12 34 56 78.':'');
}
function valid(){
 validateDate();validatePhone();
 if(emailInput)emailInput.required=Boolean(contactEmail?.checked);
 const ok=form.reportValidity();
 return ok;
}
if(contactEmail&&emailInput)contactEmail.addEventListener('change',()=>{emailInput.required=contactEmail.checked;});
date.addEventListener('invalid',validateDate);
date.addEventListener('input',()=>date.setCustomValidity(''));
function message(){const entries=Array.from(new FormData(form).entries()).filter(([k,v])=>!k.startsWith('_')&&String(v).trim()).map(([k,v])=>k+' : '+String(v).trim());if(!date.value)entries.push('Date : à définir');return 'Bonjour, je souhaite un devis de privatisation.\n\n'+entries.join('\n')+'\n\nMerci de me confirmer les disponibilités et les prestations.'}
function signal(action){
 if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('florentine:contact',{detail:{action}}));
}
const status=document.getElementById('quote-status');
form.addEventListener('submit',e=>{
 e.preventDefault();if(!valid())return;
 status.textContent='Votre message est prêt. Relisez-le et envoyez-le dans WhatsApp.';
 signal('quote_whatsapp_open');
 location.assign('https://wa.me/33781660629?text='+encodeURIComponent(message()));
});
const emailButton=document.getElementById('quote-email-button');
emailButton?.addEventListener('click',e=>{
 if(!valid()){e.preventDefault();return;}
 // Prepare the message directly in the customer's own mail client, without an external form service.
 const subject='Demande de devis Florentine · '+boat.value;
 emailButton.href='mailto:'+recipient+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message().replace(/\n/g,'\r\n'));
 status.textContent='Votre e-mail est préparé. Il reste à l’envoyer depuis votre messagerie.';
 signal('quote_email_open');
});
})();
