# Exploitation et validation de la phase 2

## Mesure d’audience

La constante florentineMeasurementId de florentine.js reste vide. La page n’importe donc pas audience.mjs. Les événements locaux de contact ne sont pas transmis.

Avant activation, faire valider les mentions cookies et confidentialité, les destinataires, les éventuels transferts, la durée de conservation et les modalités de retrait. Vérifier la propriété et le flux Web officiels. Désactiver les mesures améliorées automatiques des formulaires et clics sortants pour éviter les doubles comptes et les URL WhatsApp. Le réglage le plus restrictif consiste à désactiver la mesure améliorée et n’utiliser que les événements sélectionnés. Tester dans un environnement de recette avec le consentement avant de renseigner la constante en production.

Le module attend un accord avant tout chargement Google, conserve localement le choix 180 jours et permet un retrait en bas de page. Les paramètres publicitaires restent refusés. Aucun contenu saisi ne doit être ajouté aux événements.

| Événement | Ce qu’il établit |
|---|---|
| quote_click | Clic vers le devis |
| email_click | Ouverture demandée du logiciel de messagerie |
| visit_click | Clic de visite, aucun rendez-vous confirmé |
| whatsapp_click | Clic de contact |
| quote_whatsapp_open | Formulaire valide et tentative d’ouverture de WhatsApp, sans confirmation d’envoi |
| quote_email_accepted | Réponse positive du service de formulaire, sans garantie de livraison |

Ne compter une réception réelle qu’après rapprochement côté messagerie ou CRM avec identifiant opaque et dédoublonnage. Ne pas envoyer de nom, téléphone, adresse, message ou date de réception privée à GA4.

## Publication

Les deux interfaces de validation comparent les titres au journal. Un titre normalisé identique sur une autre URL bloque la publication. Un chevauchement lexical important demande confirmation. Relire le contenu et l’intention avant de créer une URL, y compris si aucun avertissement n’apparaît. Conserver le chemin de l’article existant pour une actualisation et vérifier sa date de publication d’origine. Le service privé DOOMSEO doit reprendre cette vérification avant validation. Les contrôles dans GitHub interviennent après l’arrivée des fichiers dans le dépôt.

Les règles dans scripts/intentions.json et les deux modèles doivent être identiques. Pour les exports validés, exécuter python3 scripts/prepare-public.py puis node scripts/build-schema.mjs, les contrôles de découverte, les tests du schéma et des prix et les tests Node. Ne jamais approuver automatiquement un brouillon.

## Indexation

Après mise en ligne, vérifier la nouvelle adresse et le sitemap public dans Search Console. Demander l’indexation de la nouvelle page après lecture du test en direct. Comparer les URL du rapport Pages aux URL canoniques et examiner les exclusions par motif. Si Google sélectionne une autre URL, comparer l’intention, les contenus, les ancres et la canonique retenue. Pour une URL explorée sans indexation, améliorer les éléments utiles avant toute nouvelle demande. Contrôler les requêtes partagées par plusieurs pages sur deux périodes identiques avant de proposer un regroupement. Aucune suppression ni redirection de consolidation sans validation.
