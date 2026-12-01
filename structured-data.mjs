/* Shared by the static compiler and both SEO publication paths. No DOM mutation. */
export const ORIGIN = 'https://florentine-sur-seine.fr';
export const ORGANIZATION_ID = ORIGIN + '/#organization';
export const PUBLISHER_ID = ORIGIN + '/#publisher';
export const WEBSITE_ID = ORIGIN + '/#website';
const ref = id => ({'@id': id});

export function identityNodes() {
  return [
    {'@type': 'Organization', '@id': ORGANIZATION_ID, name: 'Florentine sur Seine',
      url: ORIGIN + '/', logo: {'@type': 'ImageObject', '@id': ORIGIN + '/#logo',
        url: ORIGIN + '/logo-florentine.png', contentUrl: ORIGIN + '/logo-florentine.png'},
      sameAs: ['https://www.instagram.com/florentine_sur_seine']},
    {'@type': 'Organization', '@id': PUBLISHER_ID, name: 'Naelios',
      url: ORIGIN + '/mentions-legales.html'},
    {'@type': 'WebSite', '@id': WEBSITE_ID, name: 'Florentine sur Seine',
      url: ORIGIN + '/', inLanguage: 'fr-FR', publisher: ref(PUBLISHER_ID),
      about: ref(ORGANIZATION_ID)}
  ];
}

export function pageGraph(model, extra = []) {
  const {url, name, description = '', breadcrumbs = [], faq = [], post} = model;
  if (!url?.startsWith(ORIGIN + '/')) throw Error('Canonical Florentine URL required');
  const page = {'@type': faq.length ? ['WebPage', 'FAQPage'] : 'WebPage',
    '@id': url + '#webpage', url, name, inLanguage: 'fr-FR', isPartOf: ref(WEBSITE_ID),
    publisher: ref(PUBLISHER_ID), ...(description ? {description} : {})};
  const nodes = [...identityNodes(), page];
  if (breadcrumbs.length) {
    page.breadcrumb = ref(url + '#breadcrumb');
    nodes.push({'@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
      itemListElement: breadcrumbs.map((b, i) => ({'@type': 'ListItem', position: i + 1,
        name: b.name, item: b.url}))});
  }
  if (faq.length) {
    const seen = new Set();
    page.mainEntity = faq.filter(q => {
      const key = q.name + '\n' + q.text;
      if (!q.name || !q.text || seen.has(key)) return false;
      seen.add(key); return true;
    }).map((q, i) => ({'@type': 'Question', '@id': url + '#question-' + (i + 1), name: q.name,
      acceptedAnswer: {'@type': 'Answer', text: q.text}}));
  }
  if (post) {
    const article = {'@type': 'BlogPosting', '@id': url + '#article', url,
      headline: name, description, inLanguage: 'fr-FR',
      mainEntityOfPage: ref(page['@id']), isPartOf: ref(WEBSITE_ID),
      author: ref(ORGANIZATION_ID), publisher: ref(PUBLISHER_ID)};
    // Schema-only maintenance must never manufacture a publication/update date.
    for (const key of ['datePublished', 'dateModified', 'image', 'articleSection']) {
      if (post[key]) article[key] = post[key];
    }
    page[faq.length ? 'about' : 'mainEntity'] = ref(article['@id']);
    nodes.push(article);
  }
  nodes.push(...extra);
  const ids = nodes.map(n => n['@id']);
  if (new Set(ids).size !== ids.length) throw Error('Duplicate JSON-LD entity');
  return {'@context': 'https://schema.org', '@graph': nodes};
}

const clean = html => html.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// Only explicitly labelled FAQ sections; ordinary article headings are not FAQs.
export function faqFromHtml(html = '') {
  const result = [];
  for (const match of html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2\b|$)/gi)) {
    if (!/^(?:FAQ\b|questions? fréquentes?\b|foire aux questions\b)/i.test(clean(match[1]))) continue;
    for (const q of match[2].matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3\b|$)/gi)) {
      const answer = [...q[2].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(p => clean(p[1])).join(' ');
      if (answer) result.push({name: clean(q[1]), text: answer});
    }
  }
  return result;
}

export function articleGraph({url, title, description, datePublished, dateModified,
  image, category, content = ''}) {
  return pageGraph({url, name: title, description,
    breadcrumbs: [{name: 'Accueil', url: ORIGIN + '/'},
      {name: 'Blog', url: ORIGIN + '/blog.html'}, {name: title, url}],
    faq: faqFromHtml(content),
    post: {datePublished, dateModified, image, articleSection: category}});
}

export function serializeGraph(graph) {
  // Safe inside an HTML script element, including titles containing </script>.
  return JSON.stringify(graph).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}
