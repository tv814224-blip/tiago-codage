# Tiago Codage

Site vitrine + formulaire avec connexion Discord OAuth2 et traitement des demandes dans Discord.

## 1. Déploiement Netlify

- Dépôt GitHub relié à Netlify.
- Build command : laisser vide.
- Publish directory : `public`.
- Functions directory : `netlify/functions`.
- Node 20 ou plus récent recommandé.

## 2. Variables d'environnement Netlify

Dans Site configuration → Environment variables, ajouter :

- `DISCORD_CLIENT_ID` : Client ID de l'application Discord.
- `DISCORD_CLIENT_SECRET` : Client Secret OAuth2 (secret).
- `DISCORD_BOT_TOKEN` : token du bot (secret).
- `DISCORD_PUBLIC_KEY` : Public Key visible dans General Information de l'application.
- `DISCORD_REDIRECT_URI` : `https://tiago-codage.netlify.app/.netlify/functions/discord-callback`
- `DISCORD_APPLICATION_ID` : ID de l'application Discord (même valeur que Client ID).
- `DISCORD_GUILD_ID` : `1580983611639996508`
- `DISCORD_REQUEST_CHANNEL_ID` : `1580983991710781450`
- `DISCORD_CATEGORY_ID` : `1580984084665082098`
- `DISCORD_ALLOWED_ROLE_ID` : `1580984180567834644`
- `SESSION_SECRET` : chaîne aléatoire longue (32 caractères minimum).

Après avoir ajouté/modifié les variables, déclencher un nouveau déploiement.

## 3. OAuth2 Discord

Dans Developer Portal → OAuth2 → General → Redirects, enregistrer exactement :
`https://tiago-codage.netlify.app/.netlify/functions/discord-callback`

Scopes utilisés : `identify`.

## 4. Endpoint Interactions Discord

Dans Developer Portal → General Information → Interactions Endpoint URL, enregistrer :
`https://tiago-codage.netlify.app/.netlify/functions/discord-interactions`

Discord validera l'endpoint lors de l'enregistrement. Le `DISCORD_PUBLIC_KEY` doit être configuré dans Netlify avant cette étape.

## 5. Permissions du bot

Le bot doit être dans le serveur et disposer au minimum de :
- View Channels
- Send Messages
- Embed Links
- Read Message History
- Manage Channels
- Manage Roles (uniquement si nécessaire pour les permissions de salon)

Le rôle du bot doit être placé suffisamment haut dans la hiérarchie. Les permissions de salon sont définies par overwrites. Le rôle autorisé et le membre sélectionné auront accès au salon. Le bot doit aussi pouvoir envoyer des messages et gérer les salons.

## 6. Important

- Ne jamais publier le Bot Token, Client Secret ou SESSION_SECRET dans GitHub ou dans le navigateur.
- Les demandes sont stockées dans Netlify Blobs.
- Les boutons d'interaction doivent être publiés via Discord et l'endpoint doit réussir la validation Discord.
- Vérifier les permissions et les overwrites sur un serveur de test avant utilisation publique.
