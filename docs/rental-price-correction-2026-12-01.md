# Correction du tarif de privatisation — 1er décembre 2026

Le prix d’appel de privatisation est désormais **1 800 €** dans les 74 anciens articles concernés et l’index du blog, soit **75 pages corrigées**.

| Contrôle | Résultat |
| --- | --- |
| Occurrences corrigées dans les pages publiques | 123 |
| Texte visible | 115 |
| Métadonnées SEO et sociales | 8 |
| Stock éditorial historique | 179 occurrences corrigées |
| Modèles et copies de l’application privée | 31 occurrences dans 11 fichiers |
| Sources éditoriales persistantes | 4 articles normalisés à la lecture et avant publication |
| Pages canoniques intégralement contrôlées | 109, dont 93 articles |

Les espacements ordinaires et insécables, le point de groupement, l’absence d’espace avant la devise et les entités HTML sont pris en charge. La correction conserve les mentions HT/TTC et la présentation des montants.

Tous les autres tarifs, textes, liens, dates de publication/mise à jour, formulaires, ressources de design et comportements publics sont conservés. Une comparaison automatisée vérifie l’égalité exacte du HTML hors JSON-LD après la seule substitution autorisée. Les schémas sont régénérés depuis les contenus corrigés et conservent leurs dates historiques.

Le module partagé `rental-price-policy.mjs` intervient dans les deux circuits de publication et à la lecture des articles conservés par l’application privée. Il empêche le tarif périmé de revenir depuis ces entrées éditoriales. Les montants sans lien avec la location (par exemple le coût d’un DJ ou d’un traiteur) sont testés comme inchangés. Les charges historiques brutes de la base privée sont conservées ; les valeurs exposées et utilisées par la publication sont corrigées, sans modification de statut ni de date.

Le détail des 75 URL, les tests et le résultat du contrôle de production sont consignés dans [le relevé JSON](rental-price-correction-2026-12-01.json). Les montants utilisés uniquement comme cas négatifs dans les tests techniques ne sont pas du contenu commercial du site.

## Contrôle après déploiement

**Déploiement réussi.** Les 120 URL contrôlées répondent HTTP 200 et correspondent exactement aux sources validées : 109 pages canoniques, leurs URL techniques et les fichiers éditoriaux servis. Aucune variante du tarif périmé n’a été retrouvée dans ces réponses, les métadonnées ou le JSON-LD. Les 18 articles de l’application éditoriale ont été relus après son déploiement : les 4 entrées concernées exposent le tarif corrigé, sans autre modification. Les 93 jeux de dates historiques et tous les autres tarifs restent identiques.

[Déploiement public](https://github.com/Steven77726/florentine-sur-seine/actions/runs/46640385515) · [Validation automatique](https://github.com/Steven77726/florentine-sur-seine/actions/runs/46640387130). L’application de publication utilise la version 30 validée et déployée.
