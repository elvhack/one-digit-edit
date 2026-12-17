---
name: browser-testing
description: Reproduire une régression ou écrire un test Playwright de l’éditeur, de la démo autonome ou de la restitution d’une sauvegarde après rechargement.
---

# Vérifier un parcours

Utiliser un contexte navigateur vierge avec les données fictives. Cibler les champs par leur étiquette et les commandes par leur rôle. Attendre le résultat visible de chaque action.

## Chronologie

Garder la date du décès au 12 juin 2024. Vérifier chaque version de la scène de sortie de l’école.

| Jour de juin | Résultat attendu |
| --- | --- |
| 14 | Le personnage réapparaît après sa mort. |
| 10 | La scène précède le décès. |
| 12 | L’heure manque pour trancher. |

Remplacer Paul par Anna. Vérifier les deux extraits, changer de langue puis sauvegarder et recharger. Distinguer le nom courant des noms conservés dans les anciennes versions.

## Stockage

- Sur `/demo`, surveiller les requêtes dès la navigation. La sauvegarde et la remise à zéro doivent fonctionner sans appel à `/api/snapshots`.
- Pour le mode autonome, lancer `npm run build:offline`, couper le réseau du contexte puis ouvrir `dist/index.html` via `file://`. Refaire la correction et le changement de langue.
- Pour la régression automatisée, lancer `npm run test:e2e`. Rapporter la route, la langue et la première différence observable en cas d’échec.
