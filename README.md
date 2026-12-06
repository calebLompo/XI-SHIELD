# Ξ-SHIELD

Première version web responsive de Ξ-SHIELD, en français. Elle permet d'examiner un SMS, un message ou un lien et d'afficher les signaux de risque repérés ainsi que des conseils de prudence.

## Lancer le projet

Pour essayer l'interface, ouvrez `index.html` dans un navigateur récent. Aucun paquet à installer n'est nécessaire.

Pour activer l'installation et le mode hors connexion, servez le dossier depuis `localhost` (ou déployez-le en HTTPS). Avec Python, depuis la racine du projet :

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Ouvrez ensuite `http://127.0.0.1:8000`. La première visite met en cache les fichiers de l'application ; rechargez la page une fois pour confirmer que le mode hors connexion est prêt. L'installation est ensuite proposée par le navigateur compatible, ou via son menu « Ajouter à l'écran d'accueil ».

## Publier sur GitHub Pages

Le dépôt contient déjà l'origine GitHub `calebLompo/XI-SHIELD`. Le workflow `.github/workflows/deploy-pages.yml` exécute les tests puis publie uniquement les fichiers nécessaires au site. Il se lance à chaque `push` sur la branche `main`, ou manuellement depuis l'onglet **Actions** de GitHub.

1. Dans GitHub, ouvrez **Settings → Pages** et sélectionnez **GitHub Actions** comme source de publication.
2. Vérifiez que la branche à publier est `main`, puis envoyez vos changements :

   ```powershell
   git add .
   git commit -m "Update Ξ-SHIELD"
   git push origin main
   ```

3. Attendez la réussite du workflow dans l'onglet **Actions**. L'adresse du site apparaît dans le déploiement GitHub Pages, généralement sous la forme `https://<compte>.github.io/<depot>/`.

Si vous utilisez une copie indépendante, ajoutez votre dépôt avec `git remote add origin https://github.com/<compte>/<depot>.git` avant l'envoi.

## Fonctionnement actuel

- L'analyse s'effectue dans le navigateur ; le texte n'est pas envoyé à un serveur.
- Le service worker met en cache uniquement les fichiers statiques de l'application et ne met pas en cache de requête externe ni de message analysé.
- Le mode hors connexion et l'installation exigent `localhost` ou HTTPS ; l'ouverture directe du fichier HTML ne les active pas.
- Des règles locales repèrent quelques indices (urgence, demande d'argent ou de code, références à Orange Money/Moov Money, promesses de gains, demandes de documents d'identité, liens raccourcis et certaines formes d'adresse).
- Les tests couvrent des scénarios fictifs de demande de code, faux gain, faux blocage de compte et demande de CNIB, ainsi que des messages ordinaires qui ne doivent pas déclencher d'alerte.
- Six exemples fictifs permettent d'essayer l'interface, dont une fausse livraison, une promesse de gain et une demande de CNIB.
- Les règles d'analyse sont séparées de l'interface et disposent de tests automatisés couvrant les codes secrets, les documents d'identité, les liens suspects et les mises en garde. Pour les lancer, exécutez `node --test` à la racine du projet (Node.js 18 ou plus récent).
- Les résultats sont indicatifs : un message risqué peut passer inaperçu, et un message légitime peut déclencher une alerte. Les liens ne sont pas ouverts ni vérifiés en ligne.

Cette version est un prototype de démonstration, pas un service de cybersécurité certifié. Elle ne remplace ni une vérification auprès de l'organisme concerné, ni les autorités compétentes.

## Fichiers

- `index.html` : structure et contenu de l'interface.
- `styles.css` : présentation responsive et styles accessibles.
- `app.js` : analyse locale par règles et interactions.
- `security-analysis.js` : règles locales d'analyse, réutilisées par le navigateur et les tests.
- `test/security-analysis.test.js` : tests des principaux scénarios de détection.
- `manifest.webmanifest` et `icons/shield.svg` : métadonnées et icône de l'application installable.
- `service-worker.js` : mise en cache des fichiers statiques pour une utilisation hors connexion.
- `.github/workflows/deploy-pages.yml` : tests et déploiement automatisés sur GitHub Pages.
