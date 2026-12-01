/* Rental-price correction only; preserve spacing, currency and existing tax wording. */
const obsolete = /(?<!\d)1(?:[\s\u00a0\u202f.]|&nbsp;|&#160;|&#8239;|&#x0*a0;|&#x0*202f;)*500(?:[\s\u00a0\u202f]|&nbsp;|&#160;|&#8239;)*(?:€|&euro;|EUR)(?![a-z])/giu;
const rentalContext = /location|privatis|(?:tarifs?|prix)[^.!?]{0,45}(?:péniche|Florentine)/iu;

export function normalizeRentalText(value, context = '') {
  if (typeof value !== 'string') return value;
  return value.replace(obsolete, (amount, offset) => {
    const prefix=value.slice(Math.max(0,offset-220),offset).replace(/<[^>]*>/g,' ');
    const nearby=prefix+value.slice(offset+amount.length,offset+amount.length+130).replace(/<[^>]*>/g,' ');
    const otherCost=/\b(?:DJ|traiteur|sécurité|décoration|bartender)\b[^.!?]{0,45}$/iu.test(prefix);
    const belongsToRental=rentalContext.test(nearby) || (value.length<280 && rentalContext.test(context));
    return belongsToRental && !otherCost ? amount.replace('500','800') : amount;
  });
}

export function normalizeRentalArticle(article) {
  if (!article || typeof article !== 'object') return article;
  const context=[article.title,article.metaTitle,article.h1Title,article.seoTitle].filter(Boolean).join(' ');
  const visit=value=>Array.isArray(value)?value.map(visit):value&&typeof value==='object'
    ?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,visit(v)]))
    :normalizeRentalText(value,context);
  return visit(article);
}
