# Design Kit

Plugin Claude Code pour démarrer une interface sur de bonnes bases et auditer celles qui existent, sans « AI slop » : palettes génériques, cartes dans des cartes, contrastes au hasard, animations robotiques.

Il contient :

| Élément | Nom dans Claude Code | Rôle |
| :--- | :--- | :--- |
| Skill | `/design-kit:init` | Crée le `DESIGN.md` du projet (identité, tokens OKLCH, règles) et branche le `CLAUDE.md`. Projet neuf ou existant. |
| Skill | `/design-kit:ui-audit` | Audit d'interface en 5 modules (typo, couleurs, layout, polish, motion), score /100, plan P0/P1/P2. Se déclenche aussi tout seul quand tu demandes un audit. |
| Skill | `/design-kit:explore` | *Optionnel.* Exploration DA couleur : compare ta palette à une bibliothèque de palettes, propose des variantes ou une refonte avec dégradé signature et texture, dans un aperçu HTML aux contrastes vérifiés. |
| Agents | `design-kit:chief-of-staff` et 4 spécialistes | Équipe design (UX, design system, UI, QA) pour les gros chantiers multi-écrans. |
| Scripts | `scripts/contrast.mjs`, `scripts/palette.mjs` | Mesure des contrastes, du gamut et des écarts de teinte ; règles apprises, suggestions, tokens vérifiés et aperçu des palettes. Utilisés par les skills. |
| Styles | `assets/effects.css` | 15 textures en CSS natif (hachures, trames, grain, lignes, bandes) pour un dégradé signature. |

## Installation

Prérequis : [Claude Code](https://code.claude.com) et Node.js (pour le script de contraste).

Dans Claude Code :

```text
/plugin marketplace add DJACKu/design-kit
/plugin install design-kit@design-kit
```

Ou depuis un terminal :

```bash
claude plugin marketplace add DJACKu/design-kit
claude plugin install design-kit@design-kit
```

Redémarre Claude Code (ou tape `/reload-plugins`) pour que le plugin soit pris en compte.

## Nouveau projet

1. Ouvre Claude Code à la racine du projet et tape `/design-kit:init`.
2. Réponds aux questions en une fois (nom, type d'interface, vibe, couleur de marque, dark mode, stack). Claude propose deux palettes, tu choisis, il écrit `DESIGN.md` et vérifie chaque contraste avec le script.
3. Construis normalement. Claude lit `DESIGN.md` avant chaque composant grâce au bloc ajouté dans `CLAUDE.md`.
4. À la fin de chaque écran, lance un audit :

   ```text
   Audite [page] avec le skill design-kit:ui-audit. Ce qui me gêne : [2-3 points]. Diagnostic d'abord, aucune modification.
   ```

## Projet existant

1. Tape `/design-kit:init`. En mode « existant », Claude **documente ton design actuel sans le changer** : il extrait couleurs, polices, rayons et durées du code, les range sous les noms de tokens du kit et liste dans `DESIGN.md` ce qui échoue (contrastes, couleurs en dur, valeurs hors échelle).
2. Audite écran par écran avec le prompt ci-dessus.
3. Corrige lot par lot (P0, puis P1, puis P2) en testant entre chaque.

Tu peux aussi lancer l'audit sans `DESIGN.md` : le skill le signalera et proposera `/design-kit:init`.

## Aller plus loin sur les couleurs (optionnel)

Une fois `DESIGN.md` en place, tape `/design-kit:explore`. Claude :

1. identifie le type de ton produit (SaaS, voyage, réseau social, cuisine et bar, e-commerce, finance, éditorial, portfolio, santé, éducation) et compare ta palette aux règles apprises sur une bibliothèque de palettes ;
   les propositions partent du métier : la bibliothèque fournit des structures, que Claude **adapte** au type (teintes, clarté sans quasi-noir, chroma, fonds, texture) au lieu de les copier, et Claude **compose au moins une palette nouvelle** pour ton projet ;
2. te demande ce que tu veux voir : **Tout** (par défaut), **Fidèles seulement** ou **Ajuster** (corriger sans rien proposer) ;
3. génère un aperçu HTML avec ta DA actuelle (tous ses thèmes), des propositions **fidèles** (ta couleur de marque garde son rôle, neutres, dégradé et texture changent) et des **ruptures** (nouvelles directions complètes), chacune avec l'endroit de l'app où elle irait, en clair et en sombre, contrastes calculés ;
4. n'écrit rien dans ton projet avant que tu aies choisi.

La bibliothèque de départ contient 20 dégradés. **Ajoute les tiens** : donne des codes hex ou une image (moodboard, capture, photo) et demande à Claude de l'ajouter à ta bibliothèque. Elle est stockée dans ton dossier de données du plugin et survit aux mises à jour ; pour la partager avec une équipe, enregistre-la dans `design/palettes.json` du projet. Les règles et les suggestions sont recalculées avec tes palettes.

## Gros chantier (nouvelle app multi-écrans, refonte de parcours)

```text
Passe en Plan Mode et lance l'agent design-kit:chief-of-staff pour concevoir [feature] en respectant DESIGN.md.
```

Il pose ses questions en une fois, fait valider un plan, puis enchaîne UX → design system → UI → QA, avec au plus deux boucles de correction. C'est nettement plus long et plus coûteux en tokens qu'un audit : garde-le pour les vrais gros chantiers.

Pour une QA sur le rendu réel (et pas seulement sur le code), donne à Claude un navigateur : le navigateur intégré de l'app de bureau, Claude in Chrome ou un MCP Playwright. Sans navigateur, l'agent QA l'annonce dans son verdict.

## Mettre à jour

```text
/plugin marketplace update design-kit
```

Puis `/reload-plugins`. Pour que ce soit automatique : `/plugin` → Marketplaces → `design-kit` → activer la mise à jour auto.

## Outils externes (optionnels)

Le module `references/00_SKILLS_AND_PROMPTS.md` cite des skills open source qui vont plus loin (Impeccable, Unslop, Better Colors, Color Expert, Animate, Apple Design, Stageshow, Mobbin MCP). Le kit fonctionne sans eux ; ils ne sont pas installés par le plugin.

## Limites connues

- Les valeurs par défaut des tokens sont vérifiées pour les teintes du modèle (neutres 250, accent 260). Dès que tu changes une teinte, le script doit repasser.
- Les ratios de coût (« ×20 tokens » pour les agents) viennent de la source et n'ont pas été mesurés.
