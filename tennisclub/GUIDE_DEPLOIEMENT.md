# 🎾 Guide de déploiement TennisClub

Temps estimé : **30 minutes**. Aucune ligne de commande nécessaire.

---

## Étape 1 — Créer la base de données (Supabase)

### 1.1 Créer un compte
1. Allez sur **https://supabase.com**
2. Cliquez **Start your project** → **Sign up with GitHub** (ou email)
3. Une fois connecté, cliquez **New project**

### 1.2 Configurer le projet
- **Name** : `tennis-club`
- **Database Password** : choisissez un mot de passe fort (notez-le)
- **Region** : `West EU (Ireland)` (le plus proche)
- Cliquez **Create new project** — attendre ~2 minutes

### 1.3 Créer les tables
1. Dans le menu gauche, cliquez **SQL Editor**
2. Cliquez **New query**
3. Ouvrez le fichier `supabase_schema.sql` depuis ce dossier
4. Copiez **tout le contenu** et collez-le dans l'éditeur
5. Cliquez **Run** (bouton vert)
6. Vous devez voir `Success. No rows returned`

### 1.4 Récupérer vos clés API
1. Dans le menu gauche, cliquez **Settings** (⚙️) → **API**
2. Notez les deux valeurs :
   - **Project URL** → ressemble à `https://abcdefgh.supabase.co`
   - **anon public key** → longue chaîne de caractères

---

## Étape 2 — Mettre le code sur GitHub

### 2.1 Créer un compte GitHub
1. Allez sur **https://github.com**
2. Cliquez **Sign up** et créez un compte

### 2.2 Créer un repository
1. Cliquez le **+** en haut à droite → **New repository**
2. **Repository name** : `tennis-club`
3. Laissez en **Public** (nécessaire pour Vercel gratuit)
4. Cliquez **Create repository**

### 2.3 Uploader les fichiers
1. Sur la page du repo, cliquez **uploading an existing file**
2. **Glissez-déposez tout le contenu du dossier** `tennis-club` (sauf le dossier `node_modules` s'il existe)
3. En bas, cliquez **Commit changes**

> ⚠️ Structure attendue dans GitHub :
> ```
> tennis-club/
> ├── src/
> │   ├── App.jsx
> │   ├── main.jsx
> │   └── supabase.js
> ├── public/
> │   └── manifest.json
> ├── index.html
> ├── package.json
> ├── vite.config.js
> └── .env.example
> ```

---

## Étape 3 — Déployer sur Vercel

### 3.1 Créer un compte Vercel
1. Allez sur **https://vercel.com**
2. Cliquez **Sign Up** → **Continue with GitHub**
3. Autorisez Vercel à accéder à GitHub

### 3.2 Importer le projet
1. Sur le dashboard Vercel, cliquez **Add New… → Project**
2. Vous voyez votre repo `tennis-club` → cliquez **Import**
3. **Framework Preset** : sélectionnez `Vite`
4. Ne touchez pas aux autres paramètres pour l'instant

### 3.3 Ajouter les variables d'environnement ⚠️ IMPORTANT
Avant de cliquer Deploy, déroulez **Environment Variables** et ajoutez :

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | Votre Project URL Supabase (ex: `https://abcde.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Votre anon public key Supabase |
| `VITE_ADMIN_PASSWORD` | Le mot de passe admin de votre choix |

### 3.4 Déployer
1. Cliquez **Deploy**
2. Attendez ~2 minutes
3. 🎉 Votre app est en ligne ! Vercel vous donne une URL du type :
   **`https://tennis-club-xxx.vercel.app`**

---

## Étape 4 — Tester et partager

### 4.1 Tester l'accès admin
1. Ouvrez votre URL Vercel
2. Entrez le mot de passe admin que vous avez défini
3. Allez dans **Joueurs** → vous devriez voir les 6 joueurs de démo

### 4.2 Distribuer les codes aux joueurs
Dans l'onglet **Joueurs** (en mode admin), chaque joueur a son code affiché.
Envoyez à chaque joueur :
- L'URL de l'app
- Son code personnel

### 4.3 Ajouter un vrai joueur
1. Connectez-vous en admin
2. Onglet **Joueurs** → **+ Ajouter**
3. Remplissez nom, téléphone, niveau
4. Le code est généré automatiquement

---

## En cas de problème

**"Invalid API key"** → Vérifiez les variables d'environnement dans Vercel  
**Page blanche** → Vérifiez que le Framework Preset est bien `Vite`  
**Les données ne s'affichent pas** → Vérifiez que le SQL a bien été exécuté dans Supabase

### Mettre à jour l'app après modification
Sur GitHub, modifiez un fichier → Vercel redéploie automatiquement en 2 minutes.

---

## Résumé des URLs importantes

| Service | URL |
|---------|-----|
| Votre app | `https://tennis-club-xxx.vercel.app` |
| Supabase dashboard | `https://supabase.com/dashboard` |
| Vercel dashboard | `https://vercel.com/dashboard` |
| Premier Service | `https://www.premier-service.fr/_start/index.php?club=57920428` |
