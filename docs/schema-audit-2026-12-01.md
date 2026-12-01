# Audit Schema.org — Florentine sur Seine

Contrôle du 1er décembre 2026. Site : https://florentine-sur-seine.fr/.

## Périmètre et preuves

115 URL publiques téléchargées et comparées octet par octet au dépôt de production `Steven77726/florentine-sur-seine`, révision initiale `d9fc2beb3d6166919b088247068f64253dbdc56e` : 115 réponses HTTP 200, 115 correspondances exactes. L’inventaire regroupe le sitemap et les fichiers HTML publics du dépôt. Les six URL techniques ou alternatives sont l’alias `/index.html`, les redirections `/carte.html` et `/le-concept.html`, le fichier de vérification Google, `robots.txt` et `sitemap.xml`. Le balisage s’applique aux **109 pages canoniques de contenu**, dont **93 articles**. Le validateur privé conserve son exclusion d’indexation et ses règles de publication.

L’inventaire URL par URL avant/après figure dans `schema-inventory-2026-12-01.json`. Les fichiers téléchargés et leurs empreintes sont conservés dans `/private/tmp/florentine-schema-before/manifest.json` pendant cette session.

## Constats et corrections

| Constat initial | Portée | Correction |
| --- | --- | --- |
| Aucune définition globale stable de la marque, de l’éditeur et du site | Ensemble du site | Deux Organization distinctes (Florentine sur Seine et l’éditeur Naelios) et un WebSite, identifiés et reliés par `@id` |
| 8 pages commerciales ne décrivent qu’un WebPage | Accueil, péniches, photos, devis, privatisation et trois fiches | Graphe contextualisé avec lieux, prestations et offres uniquement lorsqu’ils sont concernés |
| Les 3 EventVenue existants représentent Florentine sous trois identités liées aux prestations | Pages mariage, anniversaire et entreprise | Un identifiant canonique par lieu, repris dans les pages pertinentes ; ajout de Mistinguett et Alizé |
| `priceRange` utilisé sur EventVenue alors que cette propriété vise LocalBusiness | 3 pages commerciales | Suppression du champ inadapté ; offres de location séparées, conformes à la grille visible |
| Aucun Service ni Offer | Prestations et grille tarifaire | 9 services distincts ; 4 offres Florentine, reprises sur les 16 pages affichant leurs montants actuels |
| Aucun FAQPage malgré les FAQ affichées | 11 pages : 5 pages commerciales et 6 articles | Questions et réponses extraites du HTML visible ; un seul jeu sans répétition à l’intérieur de chaque page |
| BreadcrumbList présent sur seulement 79 pages | 108 pages internes canoniques | Fil d’Ariane complet sur les 108 pages internes |
| 93 BlogPosting présents mais incomplets et sans identité commune | Tous les articles | Identifiants, relations à la page et au site, éditeur et auteur explicites, descriptions et images existantes lorsqu’elles existent ; dates historiques préservées |

Avant correction, 18 BlogPosting n’avaient pas de description, 20 n’avaient pas d’image et 18 n’avaient pas de langue. Une image n’est ajoutée que si elle existe dans l’article ou ses métadonnées ; les articles sans image vérifiable ne reçoivent pas de photographie inventée ou sans rapport.

## Informations réellement utilisées

- [Florentine](https://florentine-sur-seine.fr/privatisation-peniche-florentine-boulogne.html) : 52 quai du Point du Jour, 92100 Boulogne-Billancourt ; 180 invités en cocktail selon configuration, 80 places en dîner assis, deux salons. Les précisions et réserves sont conservées dans des caractéristiques descriptives, sans transformer les places assises en capacité maximale générale.
- [Mistinguett](https://florentine-sur-seine.fr/privatisation-peniche-mistinguett-paris-bercy.html) : Port de la Râpée, 75012 Paris ; 80 places en dîner assis à confirmer, 340 m² annoncés et deux niveaux. Location sur devis, sans montant numérique inventé.
- [Alizé](https://florentine-sur-seine.fr/privatisation-peniche-alize-paris-bercy.html) : Port de la Râpée, 75012 Paris ; 170 places en dîner assis à confirmer, 450 m² annoncés et rooftop aménagé. Aucune jauge cocktail ni photographie inventée.
- [Grille tarifaire Florentine](https://florentine-sur-seine.fr/privatisation-peniche-florentine-boulogne.html#tarifs) : dimanche–mercredi, 1 800 € journée et 2 500 € soirée ; jeudi–samedi, 2 000 € journée et 2 800 € soirée. Chaque offre précise le créneau, les jours, la devise EUR, la location hors options et la confirmation par devis. Aucun statut `InStock`, aucune date limite et aucune TVA supposée.
- [Mentions légales](https://florentine-sur-seine.fr/mentions-legales.html) : Naelios est l’éditeur du site et un prestataire de services événementiels. La marque, l’éditeur et les trois lieux restent distincts. Aucune adresse de siège n’est attribuée par erreur à une péniche.

## Automatisation

`structured-data.mjs` est le générateur commun. `rental-data.mjs` est généré depuis les informations visibles de Florentine et sa grille de location ; il est partagé avec l’application privée pour les futurs articles mentionnant les prix. Les schémas sont présents directement dans le HTML livré : aucun JavaScript côté visiteur n’est nécessaire pour les créer.

1. Le compilateur `node scripts/build-schema.mjs` lit les pages, les FAQ, la grille tarifaire et les métadonnées existantes ; il remplace uniquement les anciens blocs JSON-LD.
2. `scripts/render-site.py` lance automatiquement ce compilateur après régénération des pages commerciales.
3. Le circuit historique `validation-seo.html` utilise le générateur lors de la publication d’un article.
4. L’application privée Sites utilise le même générateur dans `lib/seo-server.mjs`, avant le commit atomique sur GitHub. Les brouillons restent privés et leur publication reste soumise au processus de validation existant.
5. Le workflow GitHub `Validate structured data` contrôle les nouveaux commits et les pull requests. Il signale les schémas absents ou périmés ; il ne publie pas d’article et ne modifie pas les statuts éditoriaux.

Les nouveaux articles reçoivent BlogPosting, WebPage, Organization, WebSite et BreadcrumbList. Une section explicitement intitulée « FAQ » ou « Questions fréquentes », avec ses questions et réponses, reçoit aussi FAQPage. Les dates correspondent à la publication réelle ; l’audit n’a modifié aucune date historique.

## Validation technique

Contrôles exécutés sur les 109 pages :

- JSON valide et un seul bloc par page ; identifiants uniques et références résolues dans chaque graphe.
- Types, propriétés, domaines et plages de valeurs contrôlés contre le vocabulaire officiel courant Schema.org téléchargé le jour de l’audit.
- FAQ présentes dans le texte visible ; prix identiques à la grille ; absence d’avis, de notes, de stock, de certification ou de capacité maximale non vérifiés.
- Fils d’Ariane ordonnés et destinations locales existantes.
- 93 dates de publication/mise à jour historiques conservées.
- Égalité octet par octet de tout le HTML hors JSON-LD avant/après sur les 109 pages : aucune modification de design, contenu visible, lien, formulaire ou script fonctionnel public.
- Tests du vrai modèle de publication historique et du serveur éditorial : création du graphe des futurs articles, échappement de `</script>`, absence de doublons, autorisation propriétaire, brouillons privés, CSRF, publication atomique et idempotence.

Le nombre d’occurrences d’un lieu ou d’une organisation sur plusieurs pages n’est pas un doublon d’entité : leurs identifiants canoniques restent identiques. Quatre offres distinctes apparaissent sur seize pages, soit 45 occurrences de nœuds Offer. Les articles ou pages qui citent seulement une partie de la grille ne reçoivent que les offres correspondant aux montants visibles. Les conditions exactes sont reprises de la grille canonique, sans créer de tarif supplémentaire.

Ces contrôles ne constituent pas une certification par l’interface Google Rich Results Test ou Schema.org Validator. Aucun résultat Search Console ou Bing Webmaster Tools n’est inventé.

## Incohérence éditoriale restante

**74 anciens articles et l’index du blog affichent encore le tarif historique de 1 500 €**, en contradiction avec la grille commerciale actuelle à partir de 1 800 €. Exemple : [réunion de direction](https://florentine-sur-seine.fr/blog/reunion-direction-peniche-boulogne-proche-paris-2026.html). Ces textes visibles ont été conservés dans cette intervention limitée au balisage ; ils nécessitent une correction éditoriale séparée. Aucun Offer à 1 500 € n’est créé. Lorsqu’une ancienne méta-description contenait ce prix, le nouveau graphe utilise un autre extrait réellement visible et sans prix périmé, ou omet la description si aucun extrait pertinent n’existe.

## Compréhension par les moteurs

Les entités, URL canoniques, relations entre pages, prestations et lieux sont explicites, et le JSON-LD est accessible dans la réponse HTML. `robots.txt` autorise déjà les robots publics et OAI-SearchBot ; ces règles n’ont pas été modifiées.

Le balisage facilite l’interprétation du contenu, sans garantir indexation, position, citation par ChatGPT ni résultat enrichi. Google indique que ses résultats enrichis FAQ ont été retirés : FAQPage reste ici un vocabulaire sémantique répondant à la demande, sans promesse d’affichage dans Google. [Mise à jour officielle Google](https://developers.google.com/search/updates#removing-faq-rich-result). Les règles générales demandent des données cohérentes avec les contenus visibles. [Documentation Google](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data), [Article](https://developers.google.com/search/docs/appearance/structured-data/article), [EventVenue](https://schema.org/EventVenue), [Service](https://schema.org/Service), [Offer](https://schema.org/Offer).

## Reproduction des contrôles

```sh
node scripts/build-schema.mjs --check
python3 scripts/check-schema.py --compare d9fc2beb3d6166919b088247068f64253dbdc56e
node scripts/test-schema.mjs
python3 scripts/check-site.py
```

Le contrôle optionnel `--vocabulary /chemin/schemaorg-current-https.jsonld` vérifie également domaines et plages de valeurs contre le fichier officiel Schema.org. Les preuves de déploiement et du contrôle public final sont consignées dans `schema-deployment-2026-12-01.json` après publication.
