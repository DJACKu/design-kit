# 06 — Exploration de palette, dégradés et textures

> **Statut : optionnel.** Ce module sert quand l'utilisateur veut aller plus loin que « corriger les contrastes » : voir d'autres combinaisons de couleurs, ou une proposition de DA complète avec dégradé signature et texture. On le propose une fois, on ne l'impose jamais. Le skill `design-kit:explore` l'exécute de bout en bout.

## 1. D'où viennent les règles

Le kit contient une **bibliothèque de palettes** (`data/palettes.seed.json` : 20 dégradés à 5 arrêts, chacun avec un effet de texture) et chaque utilisateur peut y ajouter les siennes. Les règles ci-dessous sont **recalculées à partir de toute la bibliothèque** par :

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/palette.mjs" rules --lib <bibliothèque utilisateur>
```

Les chiffres cités ici sont ceux de la bibliothèque de départ ; s'ils divergent de la sortie de la commande, c'est la commande qui fait foi. **La bibliothèque est une source de règles, pas un catalogue** : on n'impose jamais une de ses palettes telle quelle.

## 2. Les 8 règles observées

| # | Règle | Valeur de départ | Traduction UI |
| :--- | :--- | :--- | :--- |
| 1 | **Chroma retenue** | pic médian `0.096`, 90 % sous `0.160`, max `0.170` | Un accent à `C ≈ 0.10–0.16` lit « éditorial » ; au-delà, c'est un choix assumé (SaaS vif), pas un défaut. |
| 2 | **Une extrémité calme** | 70 % ont une extrémité à `C < 0.03` | Les fonds restent quasi neutres ; la couleur vit dans l'accent. C'est la règle 90/10 de `DESIGN.md`. |
| 3 | **Grande amplitude de clarté** | ΔL médian `0.61` | Hiérarchie lisible : texte foncé, fonds très clairs. Un ΔL faible = interface plate. |
| 4 | **Deux familles, rien entre les deux** | 7 analogues (≤ 60°), 8 oppositions (≥ 120°), 3 neutres, 2 intermédiaires | Soit les teintes se suivent, soit elles s'opposent franchement. Un écart de 60–120° « hésite ». |
| 5 | **Opposition de température** | 45 % ; 7 en « ombres froides / lumières chaudes » | Neutres foncés (texte, dark mode) froids, fonds clairs chauds — ou l'inverse. Effet « lumière naturelle ». |
| 6 | **Pont neutre** | 5 oppositions sur 8 passent par un arrêt presque gris | Entre deux teintes opposées, passer par un gris teinté ; interpoler les dégradés `in oklab`, jamais `in oklch`. |
| 7 | **Clarté en arche** | 30 % | Le point le plus lumineux d'un dégradé peut être au milieu (horizon) : utile pour un hero, pas pour une rampe de tokens. |
| 8 | **Pic de chroma intérieur** | 60 % | La couleur la plus vive est au milieu de la rampe : c'est elle qui devient l'accent. |

Ces règles décrivent un **registre** (dégradés naturels, plutôt poussiéreux), pas une loi pour tout produit. Le type de produit (section 2 bis) dit jusqu'où les appliquer.

## 2 bis. Le type de produit passe avant la bibliothèque

`data/product-types.json` décrit 10 types (SaaS, voyage, réseau social, cuisine et bar, e-commerce, finance, éditorial, portfolio, santé, éducation). Pour chacun : mode par défaut, bornes de clarté des dégradés, clarté du fond sombre, plage de chroma de l'accent, teintes à privilégier ou à éviter (avec la raison), température des fonds clairs, textures autorisées, et des principes en clair.

Ordre de raisonnement :

1. **Le métier** : qu'est-ce que les couleurs doivent faire pour ce produit ? (faire ressortir des photos de voyage, rendre un accent reconnaissable dans un fil chargé, rassurer sur de l'argent…)
2. **Les directions** : 2 à 4 idées en une phrase, tirées des principes du type et du public.
3. **Les structures** : la bibliothèque fournit la charpente (rapports de clarté, opposition ou analogie) qui porte chaque direction.
4. **L'adaptation** : `palette.mjs --type` transpose la charpente au métier (teinte, clarté, chroma, fonds, texture), puis vérifie les contrastes.

Ce que l'adaptation garantit :

- **Pas de quasi-noir** : les dégradés restent au-dessus de la borne basse du type (0,30 à 0,50 selon le métier ; 0,20 seulement pour un portfolio) et les fonds sombres sont teintés, à L 0,17–0,20.
- **Rotation de teinte plafonnée** (45° pour une fidèle, 30° pour une rupture) : au-delà, la logique de lumière d'origine (ombres froides, lumières chaudes) se casse, et il vaut mieux partir d'une autre palette.
- **Textures du métier** : une texture d'origine hors sujet est remplacée (lignes d'écran CRT → bandes de contour pour un site de voyage).

## 3. D'une rampe aux tokens UI

`palette.mjs tokens` fait cette traduction et **vérifie tous les contrastes** (light et dark) avant de rendre la main :

| Token | Pris dans la rampe | Ajustement |
| :--- | :--- | :--- |
| `--bg-canvas`, `--bg-surface-subtle` (light) | teinte de l'arrêt **le plus clair** | `L` 0.985 / 0.955, `C` ≤ 0.01 |
| `--text-*`, `--border-control` (light) | teinte de l'arrêt **le plus foncé** | `L` résolu pour ≥ 4.5:1 (3:1 pour le contour) |
| `--bg-*` (dark) | teinte de l'arrêt **le plus foncé** | `L` 0.14 → 0.23 |
| `--text-*` (dark) | teinte de l'arrêt **le plus clair** | `L` résolu pour ≥ 4.5:1 |
| `--accent-solid` | arrêt **le plus chromatique** (ou la couleur de marque) | seul `L` bouge ; `C` réduit si hors gamut |
| `--status-*` | — | teintes à ≥ 35° de l'accent, dans leur plage sémantique |
| accent secondaire (optionnel) | arrêt chromatique de température opposée | réservé aux badges et mises en avant, jamais au texte courant |

Conséquence directe de la règle 5 : en light mode les fonds prennent la température de l'extrémité claire et le texte celle de l'extrémité foncée. Une palette « opposition » donne donc naturellement des fonds chauds et un texte froid.

## 4. Dégradé signature

- Token : `--gradient-<nom>` (et `--gradient-<nom>-banded` pour l'effet bandes de contour), généré par `palette.mjs tokens`.
- **Surfaces décoratives uniquement** : hero, écran de connexion, empty state, en-tête de carte « produit », séparateur de section. Jamais sous du texte courant, jamais sur un composant interactif.
- **Un seul dégradé signature par produit.** Le reste de l'interface reste en neutres + accent (règle 90/10).
- Texte posé dessus : uniquement des titres courts, sur la zone la plus calme du dégradé, avec un voile (`scrim`) si le contraste mesuré contre l'arrêt le plus défavorable sous le texte est < 4.5:1.

## 5. Textures

Toutes les textures de la bibliothèque obéissent aux mêmes principes, que `assets/effects.css` applique :

1. **Elles ne changent que la clarté** (± 4 à 10 %) de la couleur dessous, sans ajouter de teinte (`mix-blend-mode: soft-light` ou `overlay`). Exception volontaire : `crt-scanlines`.
2. **Elles s'estompent aux deux extrémités** (masque de fondu).
3. **Cellule de 5 à 18 px.** En dessous, moiré ; au-dessus, motif décoratif qui attire l'œil.
4. **Une seule texture par produit**, liée au dégradé signature.
5. **Désactivées** avec `prefers-reduced-transparency`, `prefers-contrast: more`, `forced-colors` et à l'impression (déjà dans `effects.css`).
6. **Statiques.** Pas d'animation de texture ; si l'utilisateur en veut une, elle doit respecter `prefers-reduced-motion` et rester sous 1 % de CPU.

Selon l'intention de la page :

| Intention | Texture conseillée |
| :--- | :--- |
| **Operate** (app, dashboard) | Aucune, ou grain ≤ 4 % sur l'écran de connexion et les empty states. |
| **Read** (docs, blog) | Lignes ou grain discrets dans l'en-tête uniquement. |
| **Persuade** (landing) | Dégradé + texture sur le hero et une section de transition. |
| **Experience** (portfolio) | Libre, mais toujours une seule famille de texture. |

### Catalogue (`assets/effects.css`)

| Famille | Classes CSS natives | Rendu |
| :--- | :--- | :--- |
| Lignes | `fx-hatching`, `fx-engraving`, `fx-wave-lines`, `fx-flow-lines`, `fx-fluted-glass`, `fx-crt-scanlines` | gravure, papier, verre, écran |
| Trames | `fx-halftone`, `fx-ring-halftone`, `fx-led-matrix`, `fx-hex-dots`, `fx-diamond-dots`, `fx-triangle-dots` | impression, signalétique, technique |
| Grain | `fx-film-grain`, `fx-mezzotint` | argentique, papier, poussière |
| Paliers | `fx-contour-bands` + `--gradient-<nom>-banded` | carte topographique |
| Canvas requis | `digits`, `ascii`, `braille`, `pixel-dither`, `bayer-dither` | non fournis en CSS ; `palette.mjs` propose l'équivalent CSS le plus proche |

Usage :

```html
<section class="fx fx-hatching" style="--fx-gradient: var(--gradient-indigo-hour)">…</section>
```

Sur un fond clair, ajouter `fx--ink-dark`. Pour ajuster : `--fx-ink` (couleur et intensité des marques), `--fx-size` ou `--fx-period` (taille de cellule).

## 6. Anti-patterns

- Dégradé ou texture **derrière du texte courant**.
- **Plusieurs** dégradés signature ou plusieurs familles de texture dans le même produit.
- Opposition de teintes **sans pont neutre** (milieu boueux) ou interpolée `in oklch` (arc-en-ciel parasite).
- Écart de teinte « intermédiaire » (60–120°) entre l'accent et la teinte secondaire.
- Palette copiée telle quelle de la bibliothèque **sans** passer par `palette.mjs tokens` (contrastes non vérifiés).
- Imposer l'exploration à quelqu'un qui a seulement demandé un correctif.
