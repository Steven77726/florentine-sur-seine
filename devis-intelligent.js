(()=>{'use strict';
const form=document.getElementById('smart-quote');if(!form)return;
const boat=form.querySelector('#q-boat'),date=form.querySelector('#q-date'),slot=form.querySelector('#q-slot');
const contactPhone=document.getElementById('q-contact-phone'),phoneField=document.getElementById('q-contact-phone-field'),phoneInput=form.querySelector('#q-phone');
const emailInput=form.querySelector('#q-email'),contactEmail=document.getElementById('q-contact-email'),fallback=document.getElementById('quote-email-fallback');
const recipient='contact@florentine-sur-seine.fr';
if(contactPhone&&phoneField&&phoneInput){
 const updateContact=()=>{phoneField.hidden=!contactPhone.checked;phoneInput.required=contactPhone.checked;phoneInput.disabled=!contactPhone.checked;phoneInput.setCustomValidity('');};
 contactPhone.addEventListener('change',updateContact);phoneInput.addEventListener('input',()=>phoneInput.setCustomValidity(''));phoneInput.addEventListener('invalid',validatePhone);updateContact();
}
const params=new URLSearchParams(location.search),known={florentine:'Florentine sur Seine',mistinguett:'Mistinguett',alize:'Alizé'};
if(known[params.get('peniche')])boat.value=known[params.get('peniche')];
const eventField=form.querySelector('#q-event');
if(eventField && params.get('evenement')==='mariage')eventField.value='Mariage';
// Attribute received requests without cookies, analytics calls or arbitrary parameter values.
const originField=document.getElementById('quote-origin');
if(originField){
 const sources={google:'Google',instagram:'Instagram',facebook:'Facebook',shotgun:'Shotgun',privateaser:'Privateaser','abc-salles':'ABC Salles',funbooker:'Funbooker',kactus:'Kactus','1001salles':'1001Salles'};
 const source=(params.get('utm_source')||'').trim().toLowerCase();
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
 const validNumber=/^[0-9\s.\-]+$/.test(value)&&value.replace(/\D/g,'').length===10;
 phoneInput.setCustomValidity(contactPhone?.checked&&!validNumber?'Indiquez un numéro à 10 chiffres, par exemple 06 12 34 56 78.':'');
}
function valid(channel){
 validateDate();validatePhone();
 if(emailInput)emailInput.required=channel==='email'||Boolean(contactEmail?.checked);
 const ok=form.reportValidity();
 if(emailInput)emailInput.required=Boolean(contactEmail?.checked);
 return ok;
}
if(contactEmail&&emailInput)contactEmail.addEventListener('change',()=>{emailInput.required=contactEmail.checked;});
date.addEventListener('invalid',validateDate);
date.addEventListener('input',()=>date.setCustomValidity(''));
function message(){const entries=Array.from(new FormData(form).entries()).filter(([k,v])=>!k.startsWith('_')&&String(v).trim()).map(([k,v])=>k+' : '+String(v).trim());if(!date.value)entries.push('Date : à définir');return 'Bonjour, je souhaite un devis de privatisation.\n\n'+entries.join('\n')+'\n\nMerci de me confirmer les disponibilités et les prestations.'}
function signal(action){
 if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('florentine:contact',{detail:{action}}));
}
let sending=false;
form.addEventListener('submit',e=>{e.preventDefault();if(sending||!valid('whatsapp'))return;document.getElementById('quote-status').textContent='Votre message est prêt. Relisez-le et envoyez-le dans WhatsApp.';signal('quote_whatsapp_open');location.assign('https://wa.me/33663659679?text='+encodeURIComponent(message()))});
// Direct mail is always available, including after a failed automatic send.
if(fallback)fallback.addEventListener('click',()=>{
 fallback.href='mailto:'+recipient+'?subject='+encodeURIComponent('Demande de devis Florentine · '+boat.value)+'&body='+encodeURIComponent(message());
 signal('quote_email_fallback_open');
});
const emailButton=document.getElementById('quote-email-button');
emailButton?.addEventListener('click',async()=>{
 if(sending||!valid('email'))return;
 const data=Object.fromEntries(new FormData(form).entries());
 if(String(data._honey||'').trim())return;
 const status=document.getElementById('quote-status');
 const originalLabel=emailButton.textContent;
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),20000);
 sending=true;emailButton.disabled=true;emailButton.textContent='Envoi en cours…';form.setAttribute('aria-busy','true');
 status.textContent='Envoi en cours…';
 try{
  const response=await fetch('https://formsubmit.co/ajax/'+recipient,{
   method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},signal:controller.signal,
   body:JSON.stringify({...data,_subject:'Demande de devis Florentine · '+boat.value,_template:'table',_url:'https://florentine-sur-seine.fr/devis-peniche.html',message:message()})
  });
  const result=await response.json();
  if(!response.ok||!(result.success===true||result.success==='true')){
   if(/activat/i.test(String(result.message||''))){
    status.textContent='L’envoi par e-mail est temporairement indisponible. Cliquez sur « Ouvrir mon application e-mail » ou continuez sur WhatsApp : vos informations restent dans le formulaire.';
    signal('quote_email_unavailable');
    return;
   }
   throw new Error('Email submission not confirmed');
  }
  status.textContent='Demande transmise au service e-mail. Notre équipe vous répondra dès réception.';
  signal('quote_email_accepted');
 }catch(error){
  status.textContent='L’envoi n’a pas pu être confirmé. Utilisez « Ouvrir mon application e-mail » ou continuez sur WhatsApp : vos informations restent dans le formulaire.';
  signal('quote_email_unconfirmed');
 }finally{
  clearTimeout(timeout);sending=false;emailButton.disabled=false;emailButton.textContent=originalLabel;form.setAttribute('aria-busy','false');
 }
});
})();
