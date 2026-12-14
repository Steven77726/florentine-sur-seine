// Mode de consentement basique. Aucune balise Google avant accord explicite.
export function setupAudience(id) {
  if (!/^G-[A-Z0-9]{6,20}$/.test(id)) return;
  const key = 'florentine-audience-v1';
  const lifetime = 180 * 86400000;
  const disabled = 'ga-disable-' + id;
  window[disabled] = true;
  let loaded = false;
  let expiry;
  function read() {
    try {
      const choice = JSON.parse(localStorage.getItem(key));
      return choice?.until > Date.now() ? choice : null;
    } catch { return null; }
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'privacy-panel';
  dialog.setAttribute('aria-labelledby', 'audience-title');
  dialog.innerHTML = '<h2 id="audience-title">Mesure d’audience</h2><p>Avec votre accord, Google Analytics utilise des cookies pour mesurer les visites et les démarches de contact. Google reçoit les données de navigation. Le refus ne change rien au devis. Vous pouvez modifier votre choix à tout moment en bas de page.</p><p><a href="/cookies.html">Cookies</a> · <a href="/confidentialite.html">Confidentialité</a></p><div class="button-row"><button type="button" class="btn" value="no">Tout refuser</button><button type="button" class="btn" value="yes">Accepter la mesure</button></div>';
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'audience-settings';
  settings.textContent = 'Gérer mes cookies';
  document.body.append(settings, dialog);
  settings.onclick = () => dialog.showModal();
  function tag(){ window.dataLayer.push(arguments); }
  const denied = {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'};
  function clearCookies(){
    for(const part of document.cookie.split(';')){
      const name = part.split('=')[0].trim();
      if(!/^_ga(?:_|$)/.test(name)) continue;
      for(const domain of ['', ';domain=florentine-sur-seine.fr']){
        document.cookie = name+'=;Max-Age=0;path=/'+domain;
      }
    }
  }
  function apply(choice) {
    clearTimeout(expiry);
    const allowed = choice?.yes === true;
    window[disabled] = !allowed;
    if (!allowed) {
      if(loaded) tag('consent','update',denied);
      clearCookies();
      return;
    }
    expiry = setTimeout(()=>apply(read()),Math.min(86400000,choice.until-Date.now()));
    if(loaded) {tag('consent','update',{analytics_storage:'granted'});return;}
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    tag('consent','default',denied);
    tag('consent','update',{analytics_storage:'granted'});
    tag('js',new Date());
    tag('config',id,{
      page_location:location.origin+location.pathname,page_referrer:'',
      allow_google_signals:false,allow_ad_personalization_signals:false,
      cookie_expires:lifetime/1000,cookie_update:false,send_page_view:true
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.append(script);
  }
  function choose(yes){
    const choice={yes,until:Date.now()+lifetime};
    try { localStorage.setItem(key,JSON.stringify(choice)); } catch { /* choix limité à cette page */ }
    apply(choice);
    dialog.close();
  }
  dialog.querySelectorAll('button').forEach(button=>button.onclick=()=>choose(button.value==='yes'));
  dialog.oncancel=event=>{event.preventDefault();choose(false);};
  window.addEventListener('storage',e=>{if(e.key===key || !e.key)apply(read());});
  const actions=new Set(['visit_click','whatsapp_click','email_click','quote_click','quote_whatsapp_open','quote_email_accepted']);
  document.addEventListener('florentine:contact',({detail})=>{
    if(loaded && !window[disabled] && actions.has(detail?.action))tag('event',detail.action,{send_to:id});
  });
  const choice=read();
  if(choice)apply(choice);
  else if(!['/cookies.html','/confidentialite.html'].includes(location.pathname))dialog.showModal();
}
