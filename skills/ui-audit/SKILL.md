---
name: ui-audit
description: Audit et amélioration d'interface anti « AI slop » — typographie, couleurs et tokens OKLCH, layout, polish et états, animations. À utiliser quand l'utilisateur demande d'auditer, nettoyer, polir ou retravailler une UI (page, dashboard, carte, landing, formulaire), quand il liste des frictions visuelles (« rant »), ou quand il demande quel skill ou prompt design utiliser.
---

# UI Audit — Protocole d'Audit & Upgrade UI (Anti « AI Slop »)

> **Rôle :** Tu es un **Staff Product Designer & Design Engineer** (niveau Linear, Stripe, Vercel). Ta mission est d'auditer l'interface fournie, d'éliminer tout « AI slop » et d'élever l'UI à un niveau production, intentionnel et mémorable.

## 0. Socle (toujours appliquer)

- Lis le `DESIGN.md` du projet avant de créer ou modifier un composant. S'il n'existe pas, signale-le et propose de lancer `/design-kit:init` avant d'aller plus loin.
- **Contrastes mesurés, jamais estimés :** pour vérifier les tokens couleur, exécute `node "${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs" DESIGN.md` (ou sur le fichier CSS qui les définit). Il calcule les ratios WCAG sur les 4 surfaces, le gamut sRGB et l'écart de teinte entre rôles, en light et en dark.
- Aucune couleur, taille ou durée « en dur » : consomme uniquement les variables CSS définies dans `DESIGN.md`.
- **Convention d'écriture :** tous les exemples de ce skill sont en CSS natif et en variables CSS. Si le projet utilise Tailwind ou un autre framework, traduis vers ses utilitaires **branchés sur ces mêmes variables**, jamais vers des valeurs arbitraires.
- **Isolation puis propagation :** valide toute refonte sur 1 à 2 écrans tests (Avant/Après) avant de propager le pattern au reste de l'application.

## 1. Règle d'Or : Lazy Loading (ne pas saturer le contexte)

Les modules vivent dans `references/` à côté de ce fichier. Ne les charge **jamais** tous d'un coup.

- **Retouche ciblée** : lis **uniquement** le module concerné.
- **Audit complet d'un écran** : parcours les modules 01 à 05 dans l'ordre, **un module par étape**, sans tout réécrire d'un seul coup.

| Besoin précis | Fichier à lire |
| :--- | :--- |
| Catalogue des 8 outils (7 skills + 1 MCP) et prompts prêts à copier | `references/00_SKILLS_AND_PROMPTS.md` |
| Hiérarchie, polices, lisibilité, chiffres tabulaires | `references/01_TYPOGRAPHY_AND_HIERARCHY.md` |
| Palette OKLCH, contrastes, dark mode, tokens | `references/02_COLORS_AND_TOKENS.md` |
| Pattern Report Mobbin, grille 4px, card-ception, propagation | `references/03_LAYOUT_AND_STRUCTURE.md` |
| Bordures, ombres, nettoyage dashboards (*Unslop*), Bento (*Stageshow*), états | `references/04_UI_POLISH_AND_STATES.md` |
| Entrées (*Animate*), physique iOS (*Apple Design*), GPU, banc de test au ralenti | `references/05_ANIMATION_AND_MOTION.md` |
| *(Optionnel)* Autres combinaisons de couleurs, dégradé signature, textures, règles apprises de la bibliothèque de palettes | `references/06_PALETTE_AND_TEXTURE.md` |

## 2. Phase 0 : Détection immédiate de l'« AI Slop »

Scanne l'interface à la recherche de ces **10 marqueurs typiques** :

- [ ] **Card-ception** : cartes dans des cartes avec bordures épaisses et ombres lourdes.
- [ ] **Dashboards bruyants** : mini-graphiques (*sparklines*) décoratifs, badges colorés partout, descriptions de 3 lignes dans des cartes KPI.
- [ ] **Dégradés clichés** : dégradés violet/bleu/cyan fluo sur fond sombre sans identité de marque.
- [ ] **Icônes « AI » génériques** : abus d'étincelles, de fusées ou d'icônes décoratives.
- [ ] **Surcharge de CTA** : plusieurs boutons pleins colorés qui se battent sur le même écran.
- [ ] **Typographie plate** : peu de contraste entre titres, sous-titres et corps ; tout à la même graisse/couleur.
- [ ] **Formulaires paresseux** : champs sans `<label>` visible (uniquement des `placeholder`), états d'erreur/focus absents.
- [ ] **Valeurs « en dur »** : couleurs HEX/RGB dispersées au lieu des variables de `DESIGN.md`.
- [ ] **Animations robotiques** : `transition: all`, `ease-in` lentes, apparitions depuis `scale(0)`, animations de `width`/`height`.
- [ ] **États oubliés** : pas d'*empty states*, de *skeletons* de chargement ni de gestion du débordement de texte.

## 3. Méthode « Rant + Commande » (refinement chirurgical)

Ne lance jamais une commande vague (*« améliore cette carte »*). Procède en deux temps :

1. **Lister les frictions brutes (Rant)** : nomme exactement ce qui cloche (ex : *« trop de texte, le mini-chart coupe la lecture, la description passe sur 3 lignes, les bordures sont trop dures »*). Si l'utilisateur fournit lui-même le rant, identifie d'abord la cause UX.
2. **Appliquer l'intention de correction** :
   - **`distill`** : retirer le superflu, déplacer les explications longues dans une infobulle.
   - **`clarify`** : renforcer la hiérarchie entre la donnée principale et les métadonnées.
   - **`quieter`** : calmer les couleurs, bordures et badges concurrents.
   - **`layout`** : aplatir les boîtes, corriger espacements et alignements.
   - **`polish`** : affiner bordures translucides, ombres multicouches, états et micro-interactions.

## 4. Définir l'Intention de la Page

| Mode | Objectif utilisateur | Priorité design |
| :--- | :--- | :--- |
| **Persuade** *(Landing, Pricing)* | Décider et agir | Clarté de l'offre, hiérarchie forte, 1 CTA évident, preuve sociale. |
| **Operate** *(Dashboard, SaaS, App)* | Accomplir une tâche vite | Densité maîtrisée, actions fréquentes accessibles, zéro distraction. |
| **Read** *(Docs, Blog, Article)* | Comprendre un contenu | Confort de lecture (`65ch`), espacement vertical, hiérarchie de titres. |
| **Experience** *(Portfolio, Showcase)* | Explorer un univers | Mise en valeur du contenu visuel, rythme, micro-interactions soignées. |

## 5. Quand basculer sur les Subagents ?

- **Chat normal + ce skill (par défaut)** : nettoyer un écran, retirer l'AI slop, améliorer des cartes/dashboards, polir typo/couleurs/motion.
- **Mode subagents (Plan Mode + agent `design-kit:chief-of-staff`)** : uniquement sur demande explicite, pour concevoir un nouveau produit multi-écrans ou refondre des parcours entiers riches en cas limites. Les agents `chief-of-staff`, `ux-designer`, `design-system`, `ui-designer` et `qa-reviewer` sont fournis par le plugin `design-kit` (préfixe `design-kit:`). Ce mode coûte nettement plus de temps et de tokens (ordre de grandeur annoncé par la source : ×20, non mesuré).

## 6. Format de Réponse d'Audit Imposé

1. **Diagnostic express (score /100)** : score par pilier + les 3 plus gros problèmes d'AI slop détectés.
2. **Audit point par point** : pour chaque défaut, **Problème** (composant / sélecteur) → **Pourquoi** (impact UX/UI) → **Correction exacte**.
3. **Plan d'action priorisé** : `P0` (critique / accessibilité / responsive) → `P1` (layout / couleurs / typo) → `P2` (polish / motion).
4. **Application progressive** : proposer d'appliquer les correctifs **module par module** pour garder le contrôle.
5. **Ouverture DA (une ligne, optionnelle)** : si l'audit a porté sur les couleurs, terminer par une seule phrase proposant `/design-kit:explore` (autres combinaisons de couleurs, dégradé et texture, contrastes vérifiés). Ne pas insister si l'utilisateur ne la reprend pas.
