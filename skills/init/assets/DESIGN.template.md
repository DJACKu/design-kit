# DESIGN.md — Source de Vérité UI/UX du Projet

> **Instruction pour l'IA :** ce fichier définit l'identité visuelle, les tokens et les règles d'interface de ce projet. **Tu DOIS le consulter avant de créer ou modifier n'importe quel composant UI.** Pour tout audit ou refactoring, utilise le skill `design-kit:ui-audit`.
>
> **Convention :** les règles sont exprimées en CSS natif et en variables CSS. Les composants ne consomment **que** ces variables. Si le projet utilise Tailwind ou un autre framework, mappe ces variables dans son thème au lieu d'écrire des valeurs arbitraires.

## 1. Identité & Intention du Produit

* **Nom du projet :** `[À compléter]`
* **Type d'interface principal :** `[Choisir : Operate (SaaS/Dashboard) | Persuade (Landing) | Read (Docs/Blog) | Experience (Portfolio)]`
* **Direction artistique / Vibe (3 mots max) :** `[Ex: Précis, Minimaliste, Technique — ou Chaleureux, Éditorial, Aéré]`
* **Références visuelles :** `[Ex: Linear, Stripe, Vercel, Notion]`
* **Ce qu'on refuse absolument (anti-patterns) :**
  * Pas de « card-ception » (cartes dans des cartes).
  * Pas de dégradés néon/violet génériques.
  * Pas de couleurs en dur dans les composants (uniquement les tokens ci-dessous).
  * Pas d'icônes décoratives gratuites (étincelles, fusées, emojis).

## 2. Typographie

**2 polices maximum + 1 mono optionnelle** (titres et corps peuvent partager la même famille).

* **Police Titres / Display :** `[Ex: Geist Sans, Plus Jakarta Sans, Instrument Sans]`
* **Police Corps / UI :** `[Ex: Geist Sans, Inter]`
* **Police Mono (optionnelle — code et données chiffrées) :** `[Ex: Geist Mono, JetBrains Mono — ou aucune]`
* **Règles strictes :**
  * `font-variant-numeric: tabular-nums` obligatoire sur tous les chiffres, prix, KPIs et tableaux.
  * Titres (`h1`–`h3`) : `letter-spacing: -0.02em` à `-0.03em`, `line-height: 1.05` à `1.2`, `text-wrap: balance`.
  * Paragraphes : `max-width: 65ch`, `line-height: 1.5` à `1.65`.
  * Tailles : corps à `16px` par défaut (`14px` minimum en UI dense), `12px` minimum absolu pour les métadonnées.

## 3. Stratégie & Système de Couleurs (Protocole Anti-AI Slop)

> **Règle d'or pour l'IA :** ne choisis JAMAIS une palette « au hasard » ou en utilisant des codes HEX génériques (ex : indigo/violet/cyan par défaut). Construis toujours la palette en **OKLCH** en suivant strictement les règles ci-dessous.

### 3.1 Comment choisir le combo de couleurs du projet
1. **La règle du 90 / 10 (discipline chromatique) :**
   * **90 % de l'interface** repose sur la **ramp Neutre** (fonds, surfaces, textes, bordures).
   * **10 % maximum** utilise la **couleur d'Accent** (CTA primaire, focus, état actif).
2. **Neutres teintés (le secret d'un design « cohésif ») :**
   * Ne jamais utiliser de gris purs (chroma `0`) ni de noir pur sur blanc pur.
   * Injecter la teinte (`H`) de la marque (ou une teinte froide/chaude choisie) dans les neutres avec une **chroma très faible (`0.005` à `0.015`)**.
3. **Recette d'harmonie (choisir 1 modèle au démarrage) :**
   * `[ ]` **Monochrome + 1 Accent (recommandé SaaS/App)** : neutres teintés + 1 seule couleur d'accent franche. Zéro risque de faute de goût.
   * `[ ]` **Analogue (éditorial / marque douce)** : 1 accent principal + 1 teinte secondaire décalée de 30° à 45° en Hue.
   * `[ ]` **Complémentaire / contraste fort (landing / produit énergique)** : 1 accent principal + 1 couleur de highlight rare (badges, promos) décalée de 150° à 180°.
4. **Séparation sémantique stricte :**
   * Deux couleurs ayant des rôles différents (accent, success, warning, danger) sont séparées d'**au moins 30° de Hue** en OKLCH.
   * Si la couleur de marque est rouge ou verte, décaler la teinte du statut voisin pour conserver ces 30°.

### 3.2 Contraste & Accessibilité (non négociable)
* **Tout texte :** ratio minimum **4.5:1** (WCAG AA) ou **Lc ≥ 60** (APCA), sur **chacune** des quatre surfaces.
* **Grands titres (≥ `24px`, ou ≥ `18.66px` gras), icônes et contours de champs (`--border-control`) :** ratio minimum **3:1**.
* **Bordures décoratives** (`--border-subtle`, `--border-default`, `--border-strong`) : pas de seuil, elles ne portent pas d'information.
* **Ajustement propre :** si un contraste échoue, modifier uniquement la **luminosité (`L`)** sans dénaturer la teinte (`H`).
* **Revérifier après tout changement de teinte :** à `L` égal, la luminance réelle dépend de la teinte. Les valeurs ci-dessous sont vérifiées pour les teintes par défaut uniquement.
* **Règles Dark Mode :**
  * Ne jamais inverser bêtement le Light Mode.
  * L'élévation se fait par des **surfaces progressivement plus claires** + bordures translucides, pas par des ombres noires.
  * Réduire légèrement la **chroma (`C`)** des couleurs d'accent pour éviter qu'elles ne « vibrent » sur fond sombre.
  * L'accent étant plus clair, `--text-on-accent` devient **foncé** (du blanc sur l'accent ne passe pas 4.5:1).

### 3.3 Tokens Sémantiques (à adapter au projet)

> *Remplacer la teinte de base (`250` pour les neutres, `260` pour l'accent) par celles du projet, puis revérifier les contrastes. Avec les valeurs par défaut, tous les textes, l'accent et les statuts atteignent au moins 4.8:1 sur les quatre surfaces, dans les deux modes ; `--text-on-accent` atteint au moins 6:1 sur `--accent-solid` et `--accent-hover` ; `--border-control` atteint 3:1.*

#### Light Mode (par défaut)
```css
:root {
  /* Surfaces (neutres légèrement teintés) */
  --bg-canvas: oklch(0.99 0.005 250);            /* Fond de page */
  --bg-surface: oklch(1 0 0);                    /* Cartes / panneaux */
  --bg-surface-subtle: oklch(0.96 0.005 250);    /* Zones secondaires / hover */
  --bg-surface-elevated: oklch(1 0 0);           /* Popovers / menus (détachés par l'ombre) */

  /* Textes */
  --text-primary: oklch(0.18 0.01 250);          /* Titres & valeurs clés */
  --text-secondary: oklch(0.42 0.01 250);        /* Corps de texte */
  --text-muted: oklch(0.52 0.01 250);            /* Métadonnées / placeholders */

  /* Bordures décoratives (translucides) */
  --border-subtle: oklch(0.18 0.01 250 / 0.08);
  --border-default: oklch(0.18 0.01 250 / 0.14);
  --border-strong: oklch(0.18 0.01 250 / 0.24);
  /* Contour des champs de formulaire (opaque, 3:1) */
  --border-control: oklch(0.63 0.01 250);

  /* Accent / Brand (1 seule couleur principale) */
  --accent-solid: oklch(0.50 0.20 260);          /* CTA primaire, liens, focus */
  --accent-hover: oklch(0.44 0.18 260);
  --accent-subtle: oklch(0.50 0.20 260 / 0.10);  /* Fond d'élément actif / badge */
  --text-on-accent: oklch(0.99 0 0);

  /* Statuts (à 30° de Hue ou plus de l'accent, utilisables en texte et icône) */
  --status-success: oklch(0.50 0.14 145);
  --status-warning: oklch(0.52 0.11 75);
  --status-danger: oklch(0.54 0.20 25);
}
```

#### Dark Mode (si activé)

> *Le sélecteur dépend du projet : `.dark`, `[data-theme="dark"]` ou `@media (prefers-color-scheme: dark)`.*

```css
.dark {
  --bg-canvas: oklch(0.13 0.005 250);
  --bg-surface: oklch(0.17 0.006 250);
  --bg-surface-subtle: oklch(0.20 0.008 250);
  --bg-surface-elevated: oklch(0.23 0.008 250);

  --text-primary: oklch(0.96 0.004 250);
  --text-secondary: oklch(0.76 0.008 250);
  --text-muted: oklch(0.64 0.008 250);

  --border-subtle: oklch(0.98 0 0 / 0.08);
  --border-default: oklch(0.98 0 0 / 0.14);
  --border-strong: oklch(0.98 0 0 / 0.22);
  --border-control: oklch(0.53 0.01 250);

  /* Accent éclairci et désaturé ; le texte posé dessus devient foncé */
  --accent-solid: oklch(0.70 0.15 260);
  --accent-hover: oklch(0.76 0.11 260);
  --accent-subtle: oklch(0.70 0.15 260 / 0.15);
  --text-on-accent: oklch(0.16 0.01 250);

  --status-success: oklch(0.72 0.15 145);
  --status-warning: oklch(0.80 0.13 75);
  --status-danger: oklch(0.70 0.17 25);
}
```

## 4. Espacement, Rayons & Géométrie

* **Grille de base :** multiples de `4px` — `4, 8, 12, 16, 20, 24, 32, 48, 64, 96`.
* **Rayons de bordure :**

```css
:root {
  --radius-sm: 6px;    /* Badges, petits éléments */
  --radius-md: 8px;    /* Boutons, inputs */
  --radius-lg: 12px;   /* Cartes */
  --radius-xl: 16px;   /* Grands conteneurs */
}
```

* **Règle concentrique obligatoire :** `R_interne = R_externe − padding`.
* **Iconographie :** `[Ex: Lucide]`, une seule librairie, épaisseur de trait `1.75px`, taille standard `16px` dans les boutons et menus.

## 5. Règles Composants & Interactions

* **Boutons :**
  * **1 seul bouton primaire (`--accent-solid`) par écran/section.**
  * Actions secondaires en contour ou ghost.
  * Feedback tactile : `transform: scale(0.98)` sur `:active`.
  * Focus clavier : `outline: 2px solid var(--accent-solid); outline-offset: 2px;` sur `:focus-visible`.
* **Formulaires :**
  * `<label>` visible obligatoire au-dessus de chaque champ (jamais de placeholder seul).
  * Contour des champs en `--border-control`.
* **États obligatoires sur chaque vue :**
  * Prévoir systématiquement `Loading` (skeleton), `Empty` (message + CTA) et `Error` (message clair + réessayer).
* **Animations (GPU uniquement) :**

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --duration-micro: 150ms;     /* Hover, toggle, bouton   — plage 120–180ms */
  --duration-popover: 180ms;   /* Popover, tooltip, menu  — plage 150–200ms */
  --duration-panel: 250ms;     /* Modale, drawer, panneau — plage 200–300ms */
}
```

  * Animer uniquement `transform` et `opacity` ; jamais `transition: all`.
  * Jamais de `scale(0)` : partir de `scale(0.95)`.
  * Toujours respecter `prefers-reduced-motion`.

## 6. Journal des Décisions UI (à maintenir par l'IA)

> *Lorsque de nouveaux patterns sont validés sur le projet, l'IA les ajoute ici pour garder une cohérence parfaite.*

* `[Date]` — Création du socle `DESIGN.md`.
