# Prestige Living

Site vitrine de Prestige Living, agence immobilière de prestige à Marrakech : villas de luxe, penthouses, appartements, riads et résidences d'exception, à la vente, à la location et en investissement.

Villas, appartements, riads et terrains sélectionnés avec soin pour un investissement sûr et durable à Marrakech.

## Stack technique

- [TanStack Start](https://tanstack.com/start) (React 19, SSR, routage fichier)
- TypeScript (mode strict)
- Vite 8
- Tailwind CSS 4 + composants [shadcn/ui](https://ui.shadcn.com) (Radix UI)
- Supabase (base de données, authentification, stockage des photos)
- Déploiement serveur via Nitro (cible Cloudflare Workers par défaut)
- Vitest + Testing Library pour les tests

## Démarrage

Prérequis : Node.js 22+ (ou [Bun](https://bun.sh)).

```sh
git clone <url-du-depot>
cd prestige-living
bun install        # ou : npm install
bun run dev        # ou : npm run dev
```

## Scripts

| Commande          | Rôle                      |
| ----------------- | ------------------------- |
| `npm run dev`     | Serveur de développement  |
| `npm run build`   | Build de production       |
| `npm run preview` | Prévisualisation du build |
| `npm run lint`    | Analyse ESLint            |
| `npm run format`  | Formatage Prettier        |
| `npm test`        | Tests unitaires (Vitest)  |

## Administration des biens

L'agence gère ses biens sur **`/admin`** : ajout, modification, suppression, publication, coups de
cœur, et envoi des photos en lot (compressées, reprenables après une coupure réseau).

- Données et photos : [Supabase](https://supabase.com) (PostgreSQL + Storage + Auth).
- Mise en service : voir **[docs/SUPABASE.md](docs/SUPABASE.md)**.
- Tant que Supabase n'est pas configuré (pas de fichier `.env`), le site affiche des biens
  d'exemple (`src/lib/properties.ts`).

## Contenu

- Les formulaires de contact ouvrent WhatsApp avec un message prérempli (pas de stockage serveur).

## Licence

Projet privé. Tous droits réservés.
