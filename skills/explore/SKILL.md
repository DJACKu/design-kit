---
name: explore
description: Exploration de direction artistique couleur, optionnelle. Après lecture du DESIGN.md, compare la palette actuelle à une bibliothèque de palettes (règles apprises), propose des variantes ou une refonte complète avec dégradé signature et texture (hachures, trame, grain…), dans un aperçu HTML avec contrastes vérifiés. Sert aussi à ajouter ses propres palettes ou images de référence à la bibliothèque. À utiliser quand l'utilisateur veut d'autres combinaisons de couleurs, « une DA plus forte », un dégradé ou une texture, ou nourrir la bibliothèque.
---

# Design Kit — Exploration DA couleurs

**Optionnel.** Ne lance jamais ce parcours si l'utilisateur a seulement demandé un audit ou un correctif : propose-le une fois en fin d'audit couleur, en une ligne, et n'insiste pas.

Référence : [../ui-audit/references/06_PALETTE_AND_TEXTURE.md](../ui-audit/references/06_PALETTE_AND_TEXTURE.md) (règles, traduction rampe → tokens, textures, anti-patterns). Lis-la avant l'étape 2.

## Outils

```bash
P="${CLAUDE_PLUGIN_ROOT}/scripts/palette.mjs"
LIBS=(--lib "${CLAUDE_PLUGIN_DATA}/palettes.json")      # bibliothèque personnelle (survit aux mises à jour du kit)
# + --lib design/palettes.json si le projet a sa propre bibliothèque (partagée via git)
```

| Commande | Rôle |
| :--- | :--- |
| `node "$P" rules "${LIBS[@]}"` | Règles recalculées sur toute la bibliothèque |
| `node "$P" analyse --design DESIGN.md "${LIBS[@]}"` | Écarts entre la palette du projet et ces règles |
| `node "$P" suggest [--brand "<couleur>"] --n 3 "${LIBS[@]}"` | Palettes les plus pertinentes, de familles variées |
| `node "$P" preview --out .design-kit/explore.html --current DESIGN.md [--ids a,b,c] [--brand "<couleur>"] "${LIBS[@]}"` | Aperçu HTML : actuel + propositions, light et dark, dégradé + texture |
| `node "$P" tokens --id <id> [--brand "<couleur>"] "${LIBS[@]}"` | Tokens light + dark vérifiés, dégradé, effet |
| `node "$P" add --lib <fichier> --name "…" --stops "#…,#…" [--effect type] [--tags a,b] [--source "…"]` | Ajouter une palette |

Les variables `${CLAUDE_PLUGIN_ROOT}` et `${CLAUDE_PLUGIN_DATA}` sont déjà remplacées par leur chemin réel dans ce texte : recopie les chemins tels quels dans tes commandes. Sur Windows sans bash, appelle `node` avec les chemins entre guillemets, sans la syntaxe `"${LIBS[@]}"`.

## Étape 1 — Diagnostic DA (lecture seule)

1. Pas de `DESIGN.md` → propose `/design-kit:init` et arrête-toi.
2. Lance `contrast.mjs` sur `DESIGN.md`, puis `palette.mjs analyse --design DESIGN.md`.
3. Résume en 3 à 5 lignes : ce qui est solide, ce qui s'écarte des règles et pourquoi c'est (ou non) un problème pour **ce** produit (section 1 de `DESIGN.md` : type d'interface, vibe).

## Étape 2 — Une seule question

Demande, en un seul message :

- **Niveau** :
  - **Ajuster** : garder la DA, corriger seulement les écarts (contrastes, chroma, température des neutres) ;
  - **Variantes** : 3 palettes qui gardent la couleur de marque (`--brand` = accent actuel) mais changent neutres, température et dégradé ;
  - **Refonte DA** : 3 directions libres, chacune avec dégradé signature et texture.
- **Références** : a-t-il des images, des codes hex ou des sites à ajouter à la bibliothèque avant de proposer ? (étape 5)

## Étape 3 — Proposer, montrer, faire choisir

1. Choisis les palettes :
   - commence par `suggest` (avec `--brand` pour **Variantes**) ;
   - puis corrige ce choix avec ton jugement : noms, tags et ambiance des palettes contre la vibe de la section 1. Garde des familles différentes (analogue, opposition, neutre) pour que le choix soit réel.
2. Pour **Ajuster**, pas d'aperçu de palettes : propose les modifications de tokens (seul `L` ou `C` bouge, la teinte reste), vérifie-les avec `contrast.mjs`, et passe à l'étape 4.
3. Pour **Variantes** et **Refonte DA**, génère l'aperçu avec `preview` dans `.design-kit/explore.html`. Si un navigateur est disponible (navigateur intégré, Playwright, Chrome), ouvre-le et regarde-le toi-même avant de le montrer ; sinon donne le chemin du fichier.
4. Présente chaque proposition en 2 lignes : ce qu'elle change, pour quel ressenti. Laisse l'utilisateur choisir, mélanger (« la palette B avec la texture de C ») ou refuser. **Rien n'est écrit dans le projet avant son choix.**

## Étape 4 — Appliquer le choix

1. Génère les tokens finaux avec `tokens` (avec `--brand` si la marque est conservée). Le script refuse de rendre un jeu qui échoue aux contrastes : en cas d'échec, ajuste et relance, ne contourne pas.
2. Remplace les blocs de la section 3.3 de `DESIGN.md`. Si un dégradé ou une texture a été choisi, ajoute une section **3.4 Dégradé signature & texture** : le token `--gradient-…`, la classe d'effet, les surfaces autorisées et interdites (module 06, sections 4 et 5).
3. Si une texture est retenue, copie `${CLAUDE_PLUGIN_ROOT}/assets/effects.css` dans le dossier de styles du projet (garde seulement l'effet choisi et le socle `.fx`) et importe-le là où les autres styles globaux le sont.
4. Relance `contrast.mjs` sur `DESIGN.md`, puis ajoute une entrée au Journal (section 6) : palette d'origine, niveau choisi, date.
5. Ne modifie aucun composant au-delà de l'import des styles, sauf demande explicite. Propose ensuite un audit `design-kit:ui-audit` des écrans principaux avec les nouveaux tokens.
6. Si `.design-kit/` n'est pas ignoré par git, propose de l'ajouter au `.gitignore`.

## Étape 5 — Nourrir la bibliothèque

Les palettes de la bibliothèque sont des données : plus il y en a, plus les règles et les suggestions collent aux goûts de l'utilisateur.

- **Codes fournis** : `add` directement.
- **Image fournie** (capture, moodboard, photo, nuancier) : lis-la. Si des codes hex y sont écrits, recopie-les exactement. Sinon, relève 3 à 7 couleurs dans l'ordre de lecture (du haut vers le bas, ou du plus foncé au plus clair), et **dis qu'il s'agit d'estimations** à faire confirmer avant l'ajout. Nomme l'effet de texture si l'image en montre un (types : ceux du module 06).
- **Où l'enregistrer** :
  - bibliothèque personnelle, par défaut : `${CLAUDE_PLUGIN_DATA}/palettes.json` ;
  - bibliothèque du projet, si l'utilisateur veut la partager avec son équipe : `design/palettes.json`, versionnée avec le projet.
- Après l'ajout, relance `rules` et signale en une ligne si une règle a bougé.
- Ne jamais ajouter une palette à la bibliothèque de départ du kit (`data/palettes.seed.json`) : elle est remplacée à chaque mise à jour.
