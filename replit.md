# Netgest

Application web mobile-first de gestion pour les tenanciers de maquis en Côte d'Ivoire. Remplace le comptage manuel de fin de soirée et le suivi papier des crédits clients.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API server (port 8080)
- `pnpm --filter @workspace/netgest run dev` — Frontend Netgest (PWA mobile-first)
- `pnpm run typecheck` — vérification TypeScript complète
- `pnpm --filter @workspace/api-spec run codegen` — régénérer les hooks React Query et schémas Zod
- `pnpm --filter @workspace/db run push` — pousser le schéma DB (dev seulement)
- Required env: `DATABASE_URL` — PostgreSQL connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Wouter (routing) + TanStack Query
- Backend: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod v3, drizzle-zod
- API codegen: Orval (depuis OpenAPI spec)
- Offline: localStorage queue + sync automatique via useSyncVentes

## Where things live

- `lib/api-spec/openapi.yaml` — contrat API (source de vérité)
- `lib/db/src/schema/` — schémas Drizzle (maquis, employes, produits, ventes, ardoises, cloture_caisse)
- `artifacts/api-server/src/routes/` — routes Express (maquis, employes, produits, ventes, ardoises, cloture, dashboard)
- `artifacts/netgest/src/` — frontend React
- `lib/api-client-react/src/generated/` — hooks générés (NE PAS modifier)
- `lib/api-zod/src/generated/` — schémas Zod générés (NE PAS modifier)

## Architecture decisions

- **Offline-first** : les ventes sont stockées en localStorage si hors-ligne, puis synchronisées via POST /ventes/sync quand la connexion revient
- **type: number dans l'OpenAPI** (pas integer) pour éviter la collision `zod.int()` avec Zod v3 — Orval 8.x génère `zod.int()` non disponible en v3
- **Query params supprimés** du spec pour les opérations list — évite la collision TS2308 entre `generated/api.ts` et `generated/types/` en mode split Orval
- **Session localStorage** : `netgest_role`, `netgest_maquis_id`, `netgest_employe_id` etc. — pas d'auth serveur, accès par code unique 6 chiffres pour les employés
- **seuilAlerte** = 10% du stockDepart par défaut (calculé côté serveur)

## Product

- **Écran d'accueil** : choix patron / employé
- **Onboarding patron** : nom du maquis + nombre d'employés → génération code unique 6 chiffres
- **Connexion employé** : code maquis + prénom
- **Scan de vente** : caméra via @zxing/browser, fallback manuel, queue hors-ligne
- **Ardoises** : carnet de crédits clients, marquer comme remboursé (patron uniquement)
- **Stock** : liste produits avec alertes stock bas, édition prix/code-barres
- **Tableau de bord** : CA du jour, écart de caisse, stats par employé (patron uniquement)
- **15 boissons pré-chargées** : Flag, Bock, Beaufort, Castel, Guinness, Ivoire, Ivoire Black, Number One, Gold 5.5, Doppel Munich, Chill Citron, Heineken, Desperados, Youki, World Cola

## User preferences

- Langue française dans l'interface
- Pas d'emojis dans l'UI
- Mobile-first (conçu pour téléphones)

## Gotchas

- Après modification du schéma OpenAPI, toujours relancer `codegen` avant de modifier les routes
- Ne pas utiliser `type: integer` dans le spec — utilise `type: number` (incompatibilité Orval 8.x + Zod v3)
- Le codegen génère déjà un typecheck:libs — ne pas le relancer manuellement après codegen
- `lib/db` est composite — après changement de schéma, relancer `pnpm run typecheck:libs` pour mettre à jour les déclarations

## Pointers

- Voir le skill `pnpm-workspace` pour la structure du monorepo
- Voir `lib/api-spec/openapi.yaml` pour le contrat API complet
