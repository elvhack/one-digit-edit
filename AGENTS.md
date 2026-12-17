# One Digit Edit

Travailler en français. Lire les règles de `.cursor/rules/` qui concernent les fichiers modifiés.

L’application est déclarée `portfolio` dans `package.json`. Avec `npm run dev`, les modifications restent dans le navigateur. Avec `npm run dev:local`, la page `/` enregistre les versions dans PostgreSQL et `/demo` reste autonome.

## Organisation

- `src/app` contient les routes Next.js. Garder les accès PostgreSQL dans `src/lib/server`.
- `src/components` sert à la fois à l’application et à la version hors ligne. Garder les composants partagés indépendants du routeur Next.js.
- `src/lib/demo` fournit les données fictives et le stockage du navigateur. La démo doit fonctionner sans serveur de données.
- Garder les dates de l’histoire au format `YYYY-MM-DD`. La langue et le fuseau horaire du lecteur ne changent ni le jour ni le résultat de la comparaison.
- Limiter chaque fichier source écrit à la main à 300 lignes. Extraire une responsabilité cohérente au besoin. Régénérer les fichiers produits par les outils.

## Interventions

| Changement | Guide |
| --- | --- |
| Composant, texte ou interaction bilingue | [Interface](.cursor/skills/add-ui-component/SKILL.md) |
| Parcours dans le navigateur ou hors ligne | [Tests Playwright](.cursor/skills/browser-testing/SKILL.md) |
| Sauvegarde, requête SQL ou politique d’accès | [Isolation des données](.agents/skills/check-snapshot-isolation/SKILL.md) |

## Vérification

Installer les dépendances avec `npm ci`. Lancer `npm run check` pour contrôler le code, les types, les tests et les deux builds. Pour une modification de parcours, ajouter `npm run test:e2e`. Pour une modification de la persistance, ajouter `npm run test:postgres`.

Vérifier le diff et les fichiers non suivis. Garder les données locales, les identifiants et les artefacts de compilation hors de Git.

Pour les conventions Next.js, consulter les guides de la version installée dans `node_modules/next/dist/docs/`.
