---
name: add-ui-component
description: Ajouter ou modifier un composant bilingue de l’éditeur partagé entre Next.js et la version HTML hors ligne. Utiliser pour un champ, une commande, un extrait ou un message de validation.
---

# Modifier l’éditeur

1. Repérer le composant qui porte déjà la valeur dans `src/components`. Faire dériver le champ et les deux extraits du même brouillon. Une suggestion de correction ne doit apparaître dans le texte qu’après son application.
2. Garder les appels au stockage hors du composant de présentation. Remonter les changements au parent par des propriétés typées.
3. Appliquer `.cursor/rules/i18n.mdc`. Associer une étiquette à chaque champ. Rendre le résultat de la vérification accessible au clavier et aux lecteurs d’écran.
4. Changer de langue pendant une modification. Vérifier que le personnage et les deux dates restent inchangés et que la traduction ne crée aucune sauvegarde.
5. Tester en français à largeur mobile avec un nom composé et des accents. Confirmer que le texte reste lisible et les actions accessibles.
