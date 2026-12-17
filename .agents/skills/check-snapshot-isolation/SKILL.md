---
name: check-snapshot-isolation
description: Vérifier l’isolation des sauvegardes PostgreSQL après une modification de schéma, de rôle, de transaction ou de la route locale de l’historique.
---

# Vérifier l’isolation d’une sauvegarde

1. Lire les politiques de `db/schema.sql` et `db/snapshots.sql`. Les livres sont partagés dans l’espace de travail. Une sauvegarde appartient au compte qui l’a créée.
2. Suivre une requête depuis `/api/snapshots` jusqu’à la transaction. Vérifier que le serveur choisit l’identité, applique `SET LOCAL ROLE manuscript_app` et limite `app.user_id` à la transaction sur la même connexion.
3. Dans `test/isolation.test.mjs`, effectuer une lecture sans filtre applicatif sous le rôle restreint. Réutiliser la connexion avec un autre membre du même espace, un compte extérieur puis sans identité. Vérifier que la sauvegarde reste invisible et que chaque suppression affecte zéro ligne.
4. Vérifier qu’une écriture sous un autre compte échoue et que le propriétaire retrouve sa sauvegarde. Tester aussi le retour de la connexion au pool après une erreur.
5. Lancer `npm test` pour les politiques avec PGlite puis `npm run test:postgres` pour l’intégration sur une base de test dédiée. Préserver les données de développement.
