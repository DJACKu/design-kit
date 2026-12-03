# 00 — Catalogue des Skills, MCP & Prompts Prêts à Copier

> **Règle fondamentale :** décrire un style ou une animation dans un `.md` ne remplace **jamais** l'installation du vrai skill open-source dans ton environnement (Claude Code, Cursor, Codex). Ce fichier référence les **8 outils** à installer (7 skills + 1 MCP) et les 5 prompts les plus efficaces issus des 3 vidéos.

---

## 1. Catalogue des 8 Outils à Installer (7 skills + 1 MCP)

| # | Outil | Rôle exact | Lien d'installation / référence |
| :--- | :--- | :--- | :--- |
| 1 | **Impeccable** | Audit & polish ciblé via commandes (`quieter`, `colorize`, `layout`, `distill`, `clarify`, `typeset`, `bolder`) | `https://impeccable.style/` |
| 2 | **Unslop** | Nettoyage express des dashboards et cartes de données générés par IA | `https://github.com/heydamir/unslop` |
| 3 | **Better Colors** | Génération de systèmes de couleurs et tokens sémantiques cohérents | `https://github.com/jakubkrehel/skills/blob/main/skills/better-colors/SKILL.md` |
| 4 | **Color Expert** | Science chromatique (OKLCH), harmonies et contrastes WCAG/APCA réels | `https://github.com/meodai/skill.color-expert` |
| 5 | **Animate** *(Emil Kowalski)* | Séquences d'apparition échelonnées (*stagger*) au chargement | `https://github.com/emilkowalski/skills/blob/main/skills/animate/SKILL.md` |
| 6 | **Apple Design** *(Emil Kowalski)* | Physique d'interaction iOS (drawers, momentum, taps, décélération) | `https://github.com/emilkowalski/skills/tree/main/skills/apple-design` |
| 7 | **Stageshow** *(Benji Taylor)* | Visuels animés, Hero d'onboarding, mise en scène de Bento Grids / cartes produit | Annonce (tweet, pas un lien d'installation) : `https://x.com/benjitaylor/status/2116593247854453244` |
| 8 | **Mobbin MCP** | Accès à 600k+ écrans d'apps réelles pour générer des *Pattern Reports* | Serveur MCP Mobbin à activer dans Claude Code / Codex |

---

## 2. Quel Outil Invoquer Selon Ton Besoin ?

- **Tu démarres un layout ou un flow (onboarding, pricing, dashboard)** → `Mobbin MCP` (Pattern Report)
- **Ta typo semble plate ou générique** → Prompt *3 Échelles Typo* (ci-dessous) + `Impeccable` (`typeset`)
- **Tes couleurs manquent de cohérence ou de contraste** → `Better Colors` + `Color Expert`
- **Ton dashboard / tes cartes sont surchargés d'AI slop** → `Unslop` + `Impeccable` (`distill`, `quieter`)
- **Tes Bento Grids ou Hero manquent de niveau** → `Stageshow` (toujours vérifier le rendu visuel)
- **Tes animations au chargement ou tes modales font « robotiques »** → `Animate` (entrées) + `Apple Design` (interactions)

---

## 3. Les 5 Prompts Prêts à Copier

### Prompt 1 — Explorer 3 Échelles Typographiques (avec bouton *Copy Specs*)
> *"Génère une page HTML de comparaison côte à côte avec 3 propositions d'échelles typographiques adaptées à `DESIGN.md` (Option A : Technique/Dense, Option B : Éditoriale/Aérée, Option C : Moderne/Contrastée). Affiche H1, H2, H3, Body (`16px`), Caption et chiffres en `tabular-nums`. Ajoute un bouton 'Copy Specs for AI' sous chaque option qui copie les variables CSS exactes."*

### Prompt 2 — Mobbin Pattern Report (avant tout layout)
> *"Utilise le MCP Mobbin pour analyser 5 apps de référence dans la catégorie `[ex: SaaS Analytics / Onboarding Fintech]`. Produis un Pattern Report court : structure de navigation, nombre d'actions par écran, densité d'information et erreurs à éviter. Propose ensuite le layout de notre écran `[nom]` en t'appuyant dessus."*

### Prompt 3 — Méthode « Rant + Commande » (Impeccable / Unslop)
> *"Voici ce qui me dérange sur `[composant/carte]` : [liste tes frictions brutes : trop de texte, la description passe sur 3 lignes, le mini-graphique coupe la lecture, les bordures sont trop dures]. Utilise `Unslop` / `Impeccable` (`distill` + `quieter`) pour corriger ces points précis sans toucher au reste de la page. Garde une version Avant/Après côte à côte."*

### Prompt 4 — Stageshow en Contexte (Bento Grid / Carte Produit)
> *"Utilise le skill `Stageshow` pour créer 2 variantes visuelles de `[nom de la carte / Bento]`. Mets en avant un seul point focal avec une ombre calibrée et passe les éléments secondaires en style skeleton discret. Vérifie que le rendu correspond bien au standard Stageshow et affiche les variantes côte à côte."*

### Prompt 5 — Démarrage Complexe en Plan Mode (Subagents)
> *"Passe en Plan Mode et invoque l'agent `design-kit:chief-of-staff` pour concevoir `[nom de la feature/app]` en respectant `DESIGN.md`. Commence par me poser toutes tes questions de cadrage en une seule fois, puis propose le plan d'exécution (`ux-designer` avec `flows.mmd` → `design-system` → `ui-designer` → `qa-reviewer`)."*
