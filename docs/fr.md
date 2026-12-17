# One Digit Edit

[**Essayer la démo interactive**](https://one-digit-edit.vercel.app/demo) · [English](../README.md)

Paul meurt le 12 juin. Deux jours plus tard, il va chercher sa fille à la sortie de l’école. Dans le deuxième tome, remplacer le **14** par le **10** suffit à lever l’alerte.

## Démarrer

Installer les dépendances avec `npm ci` sous Node.js 22.14 ou plus récent. Choisir ensuite un mode.

| Commande | Accès | Historique |
| --- | --- | --- |
| `npm run dev` | [Démo navigateur](http://127.0.0.1:3000/demo) | Navigateur courant |
| `npm run dev:local` | [Éditeur local](http://127.0.0.1:3032) | PostgreSQL sur cette machine |
| `npm run build:offline` | Ouvrir directement `dist/index.html` | Selon les autorisations du navigateur |

La version hors ligne tient dans un seul fichier HTML. La vérification fonctionne aussi lorsque le navigateur interdit le stockage. Sur un hébergement Next.js, garder la configuration par défaut. Les pages `/` et `/demo` utilisent alors les données fictives et la route de sauvegarde serveur renvoie 404.

## Essayer la correction

1. Choisir **FR**. Les deux tomes placent la sortie de l’école deux jours après le décès.
2. Choisir **Essayer le 10 juin 2024** puis **Vérifier et enregistrer**. Seul le deuxième tome est relu.
3. Choisir **Vérifier à nouveau**. Le lecteur réutilise les deux lectures. Avec le 12 juin pour les deux dates, l’ordre des événements reste indéterminé.
4. Choisir **Remplacer par Anna**. Le prénom change dans les deux tomes. Un autre prénom peut être saisi librement. La langue peut changer en cours de correction.

L’historique conserve les 20 dernières versions, sans doublons consécutifs. Restaurer une version permet de la modifier avant de l’enregistrer. Effacer l’historique rétablit les extraits d’origine.

## Fonctionnement

Le [lecteur](../src/lib/continuity.ts) compare deux événements structurés. Chaque lecture simule l’extraction d’une date. Le cache associe un tome, un nom et une date pendant la durée d’ouverture de la page. Les contrôles simultanés peuvent partager une lecture. Une lecture en échec peut être relancée. Le projet ne lit aucun manuscrit libre et ne facture aucun appel à un modèle.

La commande locale initialise PostgreSQL 18 dans `.local/`, avec un compte applicatif restreint. Lancer la commande sous un compte utilisateur ordinaire. Garder ce dossier privé. Arrêter avec Ctrl+C. Les versions restent disponibles au prochain démarrage. La [démo](http://127.0.0.1:3032/demo) conserve son propre historique côté navigateur.

Le serveur local représente un seul éditeur. Les [politiques SQL](../db/snapshots.sql) séparent les historiques de deux membres d’un même espace. Le [schéma des livres](../db/schema.sql) sert également à tester l’isolation des manuscrits entre espaces. Seuls le nom et les deux dates sont enregistrés avec les métadonnées de version. Ce mode local ne fournit ni authentification ni stockage de fichiers.

## Vérifier

Lancer `npm run check`, puis `npm run test:postgres` et `npm run test:e2e`. Les deux dernières commandes créent chacune une base temporaire distincte. Playwright utilise Edge sous Windows. Sur Linux ou macOS, installer Chromium avec `npx playwright install chromium`. Les tests ouvrent les deux versions de l’application compilée sur les ports 3031 et 3034, puis le fichier autonome avec le réseau coupé.
