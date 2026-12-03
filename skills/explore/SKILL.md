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
| `node "$P" types` | Les types de produit connus et leurs bornes (`data/product-types.json`) |
| `node "$P" rules "${LIBS[@]}"` | Règles recalculées sur toute la bibliothèque |
| `node "$P" analyse --design DESIGN.md "${LIBS[@]}"` | Écarts entre la palette du projet et ces règles |
| `node "$P" suggest --type <type> [--brand "<couleur>"] --n 5 "${LIBS[@]}"` | Palettes classées par adéquation au métier, avec la raison |
| `node "$P" preview --out .design-kit/explore.html --type <type> --current <DESIGN.md ou CSS des thèmes> --brand "<accent>" [--keep a,b --break c,d] --notes notes.json "${LIBS[@]}"` | Aperçu HTML : DA actuelle (tous ses thèmes) + **fidèles** (accent = marque) + **ruptures**, toutes **adaptées au type** ; sombre d'abord si le projet est sombre. `--custom creations.json` ajoute tes **créations** : `[{ "name", "stops": [3 à 7 couleurs], "group": "fidele" \| "rupture", "effect" }]` |
| `node "$P" tokens --id <id> --type <type> [--brand "<couleur>" \| --hue <0-360>] "${LIBS[@]}"` | Tokens light + dark vérifiés, dégradé et texture, après adaptation au type |

**`--type` est obligatoire dans la pratique.** Sans lui, les palettes de la bibliothèque sont reprises telles quelles, avec leurs noirs et leurs teintes d'origine. Avec lui, chaque palette est **adaptée** au métier :
- **teinte** : rotation d'ensemble limitée (45° pour une fidèle, 30° pour une rupture) qui garde la logique de lumière de la palette ; au-delà, le script choisit une autre palette plutôt que de la tordre ;
- **clarté** : ramenée dans les bornes du type (un site de voyage ne descend pas sous L 0,42, un réseau social sous 0,38) ;
- **chroma** : l'accent est ramené dans la plage du type (un réseau social veut un accent franc, un outil de santé un accent doux) ;
- **fonds** : chauds et peu saturés quand le métier le demande (voyage, cuisine, éditorial) ; mode sombre **teinté**, à L 0,17–0,20 selon le type, jamais noir ;
- **texture** : remplacée par une texture du métier quand celle d'origine n'a pas de sens (pas de lignes CRT sur un site de voyage).
| `node "$P" add --lib <fichier> --name "…" --stops "#…,#…" [--effect type] [--tags a,b] [--source "…"]` | Ajouter une palette |

Les variables `${CLAUDE_PLUGIN_ROOT}` et `${CLAUDE_PLUGIN_DATA}` sont déjà remplacées par leur chemin réel dans ce texte : recopie les chemins tels quels dans tes commandes. Sur Windows sans bash, appelle `node` avec les chemins entre guillemets, sans la syntaxe `"${LIBS[@]}"`.

## Étape 1 — Diagnostic DA (lecture seule)

1. Pas de `DESIGN.md` → propose `/design-kit:init` et arrête-toi.
2. **Détermine le type de produit** avant tout choix de couleur : section 1 de `DESIGN.md`, README, routes et écrans du code. Choisis le type principal dans `palette.mjs types` (et note un type secondaire s'il y en a un : un carnet de cocktails partagé est un réseau social **et** un produit de bar). Lis les `principles` du type : ce sont eux qui guident tes choix, pas les noms des palettes. Si aucun type ne colle, prends le plus proche et dis en quoi il diffère.
3. Lance `contrast.mjs` puis `palette.mjs analyse --design` sur `DESIGN.md`. Si les thèmes (nuit / jour, light / dark) sont définis dans le CSS plutôt que dans `DESIGN.md`, lance-les aussi sur ce fichier CSS : les deux scripts lisent tous les thèmes (`.dark`, `[data-theme="…"]`, `prefers-color-scheme`), suivent les alias `var(--…)` et composent les surfaces translucides.
4. Résume en 3 à 5 lignes : ce qui est solide, ce qui s'écarte des règles et pourquoi c'est (ou non) un problème pour **ce** produit (section 1 de `DESIGN.md` : type d'interface, vibe, couleurs de marque déclarées fixes).
5. **Projet déjà conforme** (le cas le plus fréquent après un audit) : dis-le franchement. L'exploration ne doit alors pas inventer de défauts ; elle sert à montrer d'autres directions.

## Étape 2 — Une seule question

Demande, en un seul message :

- **Ce qu'il veut voir** :
  - **Tout montrer** *(par défaut)* : des propositions **fidèles** (sa couleur de marque garde son rôle, le reste bouge : neutres, température, dégradé, texture) **et** des **ruptures** (palettes complètes, nouvelles directions) ;
  - **Fidèles seulement** : il ne veut pas sortir de son identité ;
  - **Ajuster** : seulement corriger les écarts, sans aperçu.
- **Type de produit** : annonce celui que tu as retenu à l'étape 1, en une ligne, pour qu'il puisse le corriger.
- **Références** : a-t-il des images, des codes hex ou des sites à ajouter à la bibliothèque avant de proposer ? (étape 5)

Même quand `DESIGN.md` déclare des couleurs de marque « fixes », montre les ruptures si l'utilisateur ne les a pas exclues : elles sont étiquetées comme telles, rien n'est appliqué, et c'est souvent ce qu'il attend d'une exploration. Seul **Ajuster** ou **Fidèles seulement** les retire.

## Étape 3 — Proposer, montrer, faire choisir

1. **Raisonne d'abord en métier, ensuite en palettes.** Pour le type retenu, écris pour toi 2 à 4 directions possibles en une phrase chacune, à partir des `principles` du type, du public et des écrans clés (exemple voyage : « lumière de fin de journée, mer froide contre soleil chaud » ; « carnet de route papier, encre et terre »). La bibliothèque ne sert qu'ensuite, à trouver la **structure** (rapport de clarté, opposition ou analogie, place de la couleur) qui porte chaque direction. Ne propose jamais une palette parce que son nom est joli.
2. **Choisis les palettes toi-même** ; `suggest --type` et la sélection automatique de `preview --type` ne sont qu'un point de départ :
   - **fidèles (2 à 3)** : la marque garde son rôle ; la structure choisie la met en valeur (même température, même opposition, ou un contrepoint qui la fait ressortir) ;
   - **ruptures (2 à 3)** : directions loin de **toute** la DA actuelle (accent, fond teinté, couleurs de rôle), de familles différentes, chacune défendable pour ce métier ;
   - évite deux propositions qui se ressemblent : le choix doit être réel.
   - Une palette de la bibliothèque est une base, pas une réponse : `--type` l'adapte. Si l'adaptation la tord trop (le script plafonne la rotation de teinte), choisis une autre base.
   - **Au moins une création par exploration** : une palette que tu composes toi-même pour ce projet (3 à 7 arrêts en OKLCH), avec des couleurs et un combo que ni le projet ni la bibliothèque n'ont encore. Elle suit les règles du module 06 (une extrémité calme, opposition franche ou vraie analogie, pont neutre entre teintes opposées) et les principes du type. Passe-la par `--custom` : elle est bornée au type et ses contrastes sont vérifiés comme les autres. Si l'utilisateur l'aime, propose de l'ajouter à sa bibliothèque (étape 5).
3. Écris un fichier de notes (`.design-kit/notes.json`) : `{ "current": "…", "<id>": "…" }`. Pour chaque proposition, 2 à 3 phrases : la direction et **pourquoi elle sert ce type de produit**, le ressenti, **et où elle irait dans l'app** (écrans et tokens précis : hero, fonds de photo absente, encarts, onboarding…), en respectant l'intention de chaque écran (module 06, section 5 : pas de texture sur un écran *Operate*).
4. Pour **Ajuster**, pas d'aperçu : propose les modifications de tokens (seul `L` ou `C` bouge, la teinte reste), vérifie-les avec `contrast.mjs`, et passe à l'étape 4.
5. Sinon, génère l'aperçu avec `preview --type … --keep … --break … --notes …` dans `.design-kit/explore.html`. `--current` pointe sur le fichier qui contient **tous** les thèmes du projet. Si un navigateur est disponible (navigateur intégré, Playwright, Chrome), ouvre l'aperçu et regarde-le toi-même avant de le montrer ; sinon donne le chemin du fichier.
6. Présente les propositions en deux groupes, fidèles puis ruptures, une ligne chacune. Laisse l'utilisateur choisir, mélanger (« la palette B avec la texture de C ») ou refuser. **Rien n'est écrit dans le projet avant son choix.**

## Étape 4 — Appliquer le choix

1. Génère les tokens finaux avec `tokens --type …` (avec `--brand` si la marque est conservée, sinon `--hue` avec la teinte d'accent montrée dans l'aperçu). Le script refuse de rendre un jeu qui échoue aux contrastes : en cas d'échec, ajuste et relance, ne contourne pas.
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
