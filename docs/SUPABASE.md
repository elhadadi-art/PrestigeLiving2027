# Mise en service de l'administration (Supabase + Cloudflare)

Ce guide se suit une seule fois. Comptez environ 20 minutes.

## 1. Créer le projet Supabase

1. Créez un compte sur [supabase.com](https://supabase.com).
2. Passez l'organisation en offre **Pro** : les projets gratuits sont mis en pause après une semaine
   sans activité, ce qui couperait le site.
3. Créez un projet nommé `prestige-living`, dans une région européenne. Notez le mot de passe de la
   base dans un gestionnaire de mots de passe.

## 2. Créer les tables, le stockage et les règles de sécurité

1. Dans Supabase, ouvrez **SQL Editor**, puis **New query**.
2. Exécutez, dans cet ordre, chaque fichier du dossier `supabase/migrations/` : copiez tout son
   contenu, collez-le dans une nouvelle requête et cliquez sur **Run**.
   - `20261209120000_listings.sql` : tables, stockage et règles de sécurité ;
   - `20261212170000_grants.sql` : droits d'accès aux tables. Sans lui, le site affiche
     « permission denied for table properties ».
3. Vérifiez dans **Table Editor** que les tables `properties`, `property_photos` et `admins`
   existent, et dans **Storage** que le bucket `property-photos` existe.

> Avec la ligne de commande Supabase, l'équivalent est `supabase link` puis `supabase db push`.

## 3. Créer le compte de l'agence (un seul administrateur)

1. **Authentication → Sign In / Providers** : désactivez **Allow new users to sign up**.
   Personne ne pourra créer de compte depuis le site.
2. **Authentication → Users → Add user → Create new user** : saisissez l'email de l'agence et un
   mot de passe solide, et cochez **Auto Confirm User**.
3. Donnez-lui les droits d'administration : dans **SQL Editor**, exécutez (avec le bon email) :

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'agence@prestigeliving.ma';
   ```

Pour changer le mot de passe plus tard : **Authentication → Users**, menu du compte,
**Send password recovery** ou modification directe.

## 4. Brancher le site

1. Dans Supabase, ouvrez **Project Settings → API** (ou le bouton **Connect**). Copiez :
   - l'URL du projet (`https://xxxx.supabase.co`) ;
   - la clé **publishable** (`sb_publishable_…`) ou, sur les anciens projets, la clé **anon**.
2. À la racine du projet, copiez `.env.example` en `.env` et collez-y ces deux valeurs.
3. Relancez `npm run dev`, ouvrez http://localhost:8080/admin et connectez-vous.

⚠️ N'utilisez **jamais** la clé `service_role` / `secret` dans le site, et ne la partagez avec
personne : elle contourne toutes les règles de sécurité.

## 5. Mettre en ligne sur Cloudflare

Les deux variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` sont intégrées au moment
du build. Déclarez-les dans les variables de build de votre projet Cloudflare (Workers & Pages →
votre projet → Settings → Variables), puis relancez un déploiement.

## Comment fonctionne la sécurité

- Les visiteurs ne voient que les biens **publiés** et leurs photos. Ils ne peuvent rien modifier.
- Seuls les comptes listés dans la table `admins` peuvent créer, modifier, publier ou supprimer.
- Ces règles sont appliquées **par la base de données** (Row Level Security), pas seulement par
  l'interface : même une requête fabriquée à la main est refusée.
- Les photos sont dans un bucket public (chargement rapide). Leurs noms de fichier sont aléatoires.
  Une photo d'un bien encore en brouillon n'est visible que par quelqu'un qui connaît son adresse
  exacte.

## Envoi des photos

- Les photos sont compressées dans le navigateur avant l'envoi : 2400 px maximum en WebP (≈ 0,5 à
  1,5 Mo), plus une miniature de 720 px pour les cartes.
- Elles partent une par une, 3 à la fois, directement vers Supabase Storage, avec le protocole
  reprenable TUS : après une coupure, l'envoi reprend où il s'était arrêté.
- Si le réseau tombe, la file se met en pause et repart seule au retour de la connexion.
- Les photos HEIC d'iPhone ne sont lisibles que dans Safari. Ailleurs, un message invite à les
  exporter en JPEG. Depuis un iPhone, Safari convertit automatiquement en JPEG.

## Ajouter un quartier ou un type de bien

La liste est définie à deux endroits, qui doivent rester identiques :

1. `src/lib/properties.ts` (`ZONES`, `PROPERTY_TYPES`) ;
2. la contrainte de la base, via une nouvelle requête SQL, par exemple :

   ```sql
   alter table public.properties drop constraint properties_zone_check;
   alter table public.properties add constraint properties_zone_check check (zone in (
     'Avenue Mohammed VI', 'Guéliz', 'Route d''Amizmiz', 'Route de Casablanca',
     'Route de l''Ourika', 'Route de Ouarzazate', 'Targa', 'Palmeraie'
   ));
   ```
