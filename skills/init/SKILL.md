---
name: init
description: Crée le DESIGN.md du projet (identité, tokens OKLCH vérifiés, règles UI) et branche le CLAUDE.md sur le kit design. À utiliser au démarrage d'un nouveau projet, ou sur un projet existant qui n'a pas encore de DESIGN.md (avant un audit UI). Gère les deux cas : projet vide (questions + palette) et projet existant (extraction des valeurs réelles du code).
---

# Design Kit — Initialisation du projet

Objectif : à la fin, le projet a un `DESIGN.md` à la racine, des contrastes **mesurés**, et un `CLAUDE.md` qui pointe vers le kit.

- Modèle : [assets/DESIGN.template.md](assets/DESIGN.template.md) (structure, noms de tokens, règles). Lis-le en entier avant d'écrire.
- Vérification des couleurs : `node "${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs" <fichier>` — contrastes WCAG sur les 4 surfaces, gamut sRGB, écart de teinte entre rôles, light et dark. Code de sortie 1 s'il y a des échecs.

## Étape 0 — Détecter la situation

1. **`DESIGN.md` existe déjà à la racine** → ne l'écrase pas. Lance le script de contraste dessus, liste ce qui manque par rapport au modèle (sections, tokens) et propose les compléments. Fin.
2. **Le projet contient déjà de l'UI** (fichiers CSS/SCSS, `tailwind.config.*`, `@theme`, composants `.tsx`/`.vue`/`.svelte`, thème de librairie) → **Mode Existant**.
3. **Sinon** → **Mode Nouveau**.

Annonce en une ligne le mode retenu et pourquoi.

## Mode Nouveau

1. **Cadrage en un seul message** — pose toutes les questions d'un coup :
   - nom du projet ;
   - type d'interface : Operate (app/dashboard), Persuade (landing), Read (docs/blog), Experience (portfolio) ;
   - 3 mots de vibe et 1 à 3 références visuelles ;
   - couleur de marque imposée ? (sinon, tu proposes) ;
   - dark mode : oui / non / plus tard ;
   - stack front (CSS natif, Tailwind v3/v4, autre) et police souhaitée si elle existe.
2. **Deux palettes** en OKLCH, construites selon la section 3.1 du modèle (neutres teintés, 90/10, rôles à ≥ 30° de teinte). Pour chacune : la teinte d'accent, la recette d'harmonie, une phrase sur l'effet produit.
   - Appuie-toi sur la bibliothèque de palettes : `node "${CLAUDE_PLUGIN_ROOT}/scripts/palette.mjs" suggest [--brand "<couleur de marque>"] --lib "${CLAUDE_PLUGIN_DATA}/palettes.json"`, puis `tokens --id <id>` donne directement des tokens light + dark vérifiés. Choisis deux familles différentes (par exemple analogue et opposition), en accord avec la vibe.
   - Si l'utilisateur veut voir avant de choisir, ou demande un dégradé ou une texture, bascule sur le skill `design-kit:explore`.
3. Après le choix, **écris `DESIGN.md`** à partir du modèle : section 1 remplie, polices, tokens adaptés à la teinte choisie. Pour adapter, ne bouge que `H` puis corrige `L` jusqu'à ce que le script passe.
4. **Lance le script** sur `DESIGN.md` et itère jusqu'à « Tout passe ». Mets à jour la phrase d'en-tête de la section 3.3 avec les minima réellement mesurés.
5. Si la stack est Tailwind, ajoute dans `DESIGN.md` (section 5) le mapping des variables vers le thème (`@theme` en v4, `theme.extend` en v3), sans valeurs arbitraires.

## Mode Existant

Règle absolue : **tu documentes l'existant, tu ne le redessines pas.** Aucune modification du code de l'app pendant cette étape, et aucune couleur de marque remplacée par celles du modèle.

1. **Inventaire** (lecture seule) :
   - variables CSS et thème (`:root`, `.dark`, `[data-theme]`, `tailwind.config`, `@theme`) ;
   - couleurs en dur : compte les occurrences HEX/RGB/HSL par valeur et note les 10 plus fréquentes avec un exemple de fichier ;
   - polices chargées et tailles réellement utilisées ;
   - rayons, ombres, durées et courbes d'animation ;
   - présence d'un dark mode et son sélecteur.
2. **Mapping** : range chaque valeur réelle sous le nom de token du modèle le plus proche (`--bg-canvas`, `--text-muted`, `--accent-solid`…). Convertis en OKLCH. Si un rôle n'existe pas dans le projet, laisse le token absent et note-le, ne l'invente pas.
3. **Écris `DESIGN.md`** avec la structure du modèle et **les valeurs réelles**. Section 1 : déduis le type d'interface et la vibe du code, marque-les `(à confirmer)`.
4. **Lance le script** sur `DESIGN.md`. Ne corrige rien automatiquement : ajoute à la section 6 (Journal) une entrée « Écarts constatés » qui liste
   - chaque contraste qui échoue, avec une valeur corrigée proposée (seul `L` bouge, la teinte reste) ;
   - les couleurs en dur les plus fréquentes et le token qui devrait les remplacer ;
   - les valeurs hors échelle (espacements, tailles, durées).
5. Termine en proposant la suite : appliquer les corrections de contraste, puis remplacer les couleurs en dur par lots, puis auditer avec `design-kit:ui-audit`.

## Dernière étape (les deux modes) — Brancher `CLAUDE.md`

Si `CLAUDE.md` n'existe pas à la racine, crée-le. S'il existe et ne contient pas déjà ce bloc, ajoute-le à la fin sans toucher au reste :

```markdown
## UI / Design

- Lis `DESIGN.md` avant de créer ou modifier un composant UI. Ne consomme que ses variables CSS : aucune couleur, taille ou durée en dur.
- Audit, nettoyage ou polish d'une interface : utilise le skill `design-kit:ui-audit`, qui charge le bon module à la demande.
- Nouveau produit multi-écrans ou refonte complète de parcours, sur demande explicite uniquement : Plan Mode, puis agent `design-kit:chief-of-staff`.
```

## Compte rendu final

En 5 lignes maximum : mode utilisé, fichiers créés ou modifiés, résultat du script (minimum mesuré ou nombre d'échecs), et la prochaine action conseillée.
