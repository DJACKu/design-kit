# 05 — Animations, Micro-Interactions & Physique du Mouvement

> **Objectif :** rendre l'interface vivante, tactile et rapide sans jamais gêner l'utilisateur (basé sur les standards Vercel/Linear et les patterns *Animate* + *Apple Design*).

---

## Checklist d'Audit Motion

### 1. Quand animer (et quand NE PAS animer)
- [ ] **Règle de fréquence** : ne pas animer les actions répétées des dizaines de fois par session (changements d'onglets fréquents, raccourcis clavier, menus ultra-rapides).
- [ ] **But fonctionnel** : une animation doit soit expliquer une relation spatiale (origine d'un panneau), soit confirmer une action, soit lisser une transition d'état. Jamais de décoration gratuite.

### 2. Performance GPU Uniquement
- [ ] **Propriétés autorisées** : animer **uniquement** `transform` (`translate`, `scale`, `rotate`) et `opacity`. Les changements de `color` / `background-color` au survol sont tolérés.
- [ ] **Propriétés interdites** : ne JAMAIS animer `width`, `height`, `top`, `left`, `margin`, `padding` ou `box-shadow` (recalcul de layout ou repaint).
- [ ] **Interdiction de `transition: all`** : toujours lister les propriétés ciblées (`transition-property: transform, opacity;`).

### 3. Choisir le Bon Modèle de Mouvement (*Animate* vs *Apple Design*)

| Contexte | Pattern à appliquer | Comportement attendu |
| :--- | :--- | :--- |
| **Chargement / Révélation** *(Hero, Bento, cartes)* | **Séquence échelonnée (*Animate*)** | Apparition chorégraphiée avec léger décalage (*stagger* de `40ms`–`70ms`), chaque bloc entrant doucement avant un dernier accent visuel sur l'élément clé. |
| **Interactions & Gestes** *(Drawers, sheets, modales, sliders)* | **Physique tactile (*Apple Design*)** | Démarrage vif, décélération naturelle et fluide, **conservation du momentum** lors des gestes, animations toujours **interruptibles** en cours de route. |

### 4. Courbes d'Accélération & Durées
- [ ] **Jamais de `ease-in` sur les entrées UI** : sensation de lourdeur et de latence au moment où l'utilisateur regarde.
- [ ] **`ease-out` pour les entrées** : départ nerveux, arrivée posée. Courbe par défaut : `var(--ease-out)`, soit `cubic-bezier(0.23, 1, 0.32, 1)`.
- [ ] **Springs (ressorts)** : pour les drawers, bottom sheets, drag/swipe et tout composant interactif interruptible.
- [ ] **Durées calibrées** (mêmes paliers que `DESIGN.md`) :
  - Micro-interactions (hover, toggle, bouton) : `120ms`–`180ms`.
  - Popovers, tooltips, dropdowns : `150ms`–`200ms`.
  - Modales, drawers, transitions de panneau : `200ms`–`300ms`.
  - *Au-delà de `400ms`, une interface paraît lente.*

### 5. Physique Naturelle & Banc de Test au Ralenti
- [ ] **Jamais de `scale(0)`** : les modales et popovers partent de `scale(0.95)` + `opacity: 0` vers `scale(1)` + `opacity: 1`.
- [ ] **Respecter `transform-origin`** : un dropdown ou tooltip s'ouvre depuis le bouton qui le déclenche, jamais depuis le centre de l'écran.
- [ ] **Feedback tactile** : `transform: scale(0.98)` sur `:active` pour les boutons cliquables.
- [ ] **Banc de test Avant/Après au ralenti (25 %)** : pour toute séquence d'animation importante (*Animate* / *Apple Design*), générer une vue de test permettant de **rejouer l'animation Avant vs Après** avec un toggle de vitesse **`1x` / `0.25x`** afin de vérifier visuellement le *stagger*, l'origine et la courbe de décélération.

### 6. Accessibilité Mouvement (obligatoire)
- [ ] **`prefers-reduced-motion`** : désactiver les déplacements (`translate`), `scale` et *staggers* lorsque `@media (prefers-reduced-motion: reduce)` est actif ; ne conserver qu'un fondu d'`opacity` doux ou une transition instantanée.

---

## Règles de Correction pour l'IA
1. Remplace tout `transition: all` par la liste explicite des propriétés animées.
2. Remplace tout `ease-in` ou `linear` sur des composants UI par `var(--ease-out)` avec la durée du palier correspondant (section 4), ou par un spring interruptible. Les animations continues (spinners, barres de progression) restent en `linear`.
3. Vérifie que chaque modale/menu démarre à `scale(0.95)`, respecte son `transform-origin` et gère `prefers-reduced-motion`.
