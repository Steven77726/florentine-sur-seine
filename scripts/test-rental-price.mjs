import assert from 'node:assert/strict';
import {normalizeRentalText,normalizeRentalArticle} from '../rental-price-policy.mjs';
const amounts=['1500 €','1 500 €','1\u202f500 €','1500€','1.500 €','1\u00a0500 €','1&nbsp;500 &euro;','1&#8239;500 €'];
for (const amount of amounts) for (const tax of [' TTC',' HT','']) {
  const text='Location sèche dès '+amount+tax+' sur devis.';
  assert.equal(normalizeRentalText(text),text.replace('500','800'));
}
for (const text of ['Le tarif du DJ est de 1500 € TTC.','Un traiteur à 1 500 € HT.',
  'Location : 2 000 € en journée, 2 500 € et 2 800 € en soirée.','Le délai est de 1500 ms.']) {
  assert.equal(normalizeRentalText(text),text);
}
const article={slug:'prix-location',title:'Privatisation de Florentine',content:'<p>La location sèche débute à 1.500 € TTC.</p>',
  date:'2026-10-25',publishedAt:'2026-10-25T10:00:00Z',status:'published'};
const normalized=normalizeRentalArticle(article);
assert.equal(normalized.content,article.content.replace('500','800'));
for(const key of ['date','publishedAt','status','slug'])assert.equal(normalized[key],article[key]);
assert.equal(article.content.includes('1.500'),true);
console.log('PASS: all currency variants, existing HT/TTC, unrelated costs/rates, historical dates and immutable input.');
