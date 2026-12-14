// Les titres publiés sont lus depuis le journal, y compris les exports externes.
export function checkTopic(article, journal, ask = message => window.confirm(message)) {
  const clean = text => text.replace(/<[^>]+>/g,' ').replace(/&amp;/g,' et ')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,' ').trim();
  const tokens = text => new Set(clean(text).split(' ').filter(x =>
    !/^(?:a|le|la|une?|les|sur|de|du|des|pour|et|votre|en|son|sa|ses|dans|organiser|peniche|florentine|seine|boulogne|billancourt|paris)$/.test(x)));
  const title = article.h1Title || article.seoTitle || '';
  if(!clean(title))throw new Error('Titre manquant.');
  const words = tokens(title);
  let best=0, similar;
  for (const match of journal.matchAll(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs)) {
    const [,path,existing] = match;
    if(path.endsWith('/blog/'+article.slug+'.html'))continue;
    if(clean(title)===clean(existing))throw new Error('Titre déjà publié. Actualisez la page existante '+path);
    const other=tokens(existing);
    const common=[...words].filter(x=>other.has(x)).length;
    const score=common/new Set([...words,...other]).size;
    if(common>=3 && score>=0.65 && score>best){best=score;similar=path;}
  }
  if(similar && !ask('Sujet proche de '+similar+'. Privilégiez sa mise à jour. Confirmez-vous une intention distincte pour ce nouvel article ?')){
    throw new Error('Validation suspendue pour relecture.');
  }
}
