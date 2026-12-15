# Publier CSO Raphaelle pour que ta fille et ses amis jouent

Le jeu est un **site statique** : de simples fichiers, sans serveur, sans compte, sans base de données. N'importe quel hébergement gratuit de fichiers convient. Deux méthodes, de la plus simple à la plus durable.

> ⚠️ Publier met le jeu **en ligne, accessible à toute personne qui a le lien**. Il ne contient aucune donnée personnelle (la progression reste dans la tablette de chaque joueur), mais ne partage le lien qu'aux personnes de ton choix.

## Méthode A — Netlify Drop (la plus simple, 2 minutes, sans rien installer)

1. Ouvre https://app.netlify.com/drop (un compte gratuit peut être demandé pour garder le site).
2. Décompresse `cso-raphaelle-site.zip` (fourni à la racine du projet) et **glisse le dossier obtenu** dans la page.
3. Netlify te donne une adresse du type `https://nom-au-hasard.netlify.app`. Tu peux la renommer dans *Site configuration → Change site name*.
4. Pour mettre à jour le jeu plus tard : *Deploys* → glisser le nouveau dossier.

## Méthode B — GitHub Pages (gratuit, mise à jour automatique)

1. Crée un compte sur https://github.com puis un dépôt (*New repository*), par exemple `cso-raphaelle`. Public ou privé selon ton offre (Pages gratuit = dépôt public).
2. Envoie-y le contenu du projet (bouton *Add file → Upload files* ou `git push`). Ne mets pas `node_modules` ni `dist` : ils sont ignorés.
3. Dans le dépôt : *Settings → Pages → Build and deployment → Source : **GitHub Actions***.
4. À chaque envoi sur la branche `main`, le fichier `.github/workflows/pages.yml` lance les tests, fabrique le jeu et le publie.
5. L'adresse sera `https://TON-PSEUDO.github.io/cso-raphaelle/`.

## Installer le jeu sur la tablette ou le téléphone (PWA)

Une fois en ligne (le lien doit commencer par `https://`) :
- **iPad / iPhone (Safari)** : bouton *Partager* → **Sur l'écran d'accueil**.
- **Android (Chrome)** : menu ⋮ → **Installer l'application** (ou *Ajouter à l'écran d'accueil*).
- **Ordinateur (Chrome / Edge)** : icône d'installation dans la barre d'adresse.

Le jeu s'ouvre alors en plein écran, comme une vraie appli, et **fonctionne sans internet** après la première visite. Place la tablette en **mode paysage**.

## Jouer à plusieurs (défis)

Chaque joueur joue sur son propre appareil. Pour un défi : terminer un parcours, toucher **📨 Défier**, envoyer le **code** ou le **lien** (message, mail…). L'ami ouvre le lien ou saisit le code dans **⚔️ Défis**. Rien ne passe par un serveur ; le code ne contient que le pseudo, le score et le parcours.

## Bon à savoir

- **La progression** (pièces, poneys, parcours créés) est stockée dans la tablette : si on efface les données du navigateur ou qu'on change d'appareil, elle disparaît. Réglages → *Effacer ma progression* fait la même chose volontairement.
- **Mise à jour** : le jeu se met à jour tout seul à l'ouverture suivante quand il y a du réseau.
- **Droits** : toutes les images et sons sont créés par le code du jeu ; seules la police Baloo 2 (OFL) et Phaser (MIT) sont externes. Détails dans `CREDITS.md`.
- **Sécurité des enfants** : aucun chat, aucune publicité, aucun achat, aucun classement en ligne, aucune donnée personnelle collectée. Rappelle à ta fille de choisir un **pseudo** et de ne jamais écrire son vrai nom dans les défis.
- **Changer les dessins** : un illustrateur peut remplacer les dessins générés par ses propres images (voir `README.md`).

## Si quelque chose ne marche pas

- *Page blanche* : vérifier que le lien commence par `https://` et vider le cache du navigateur.
- *Pas de son* : toucher l'écran une fois (les navigateurs l'exigent) et vérifier ⚙️ Réglages.
- *Le bouton « Copier » ne copie rien* : sélectionner le code à la main ; certains navigateurs bloquent la copie dans des fenêtres intégrées.
