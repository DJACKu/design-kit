# 03 — Layout, Espacement & Structure

> **Objectif :** éliminer le bruit visuel, s'appuyer sur des patterns éprouvés (*Mobbin MCP*), supprimer la « card-ception » et propager proprement les layouts validés.

---

## Checklist d'Audit Layout

### 0. Recherche de Patterns & Méthode d'Exécution (avant de coder)
- [ ] **Mobbin Pattern Report (si le MCP est actif)** : avant d'inventer un layout complexe (onboarding, pricing, dashboard), analyser 3 à 5 apps de référence via Mobbin MCP pour en tirer un *Pattern Report* (navigation, densité, hiérarchie).
- [ ] **Règle « 1 intention / 1 question par écran »** : sur les flows d'onboarding ou formulaires multi-étapes, éviter les écrans surchargés ; découper pour réduire la friction cognitive.
- [ ] **Isolation puis propagation** : ne jamais refondre 10 écrans d'un coup. Isoler et polir **1 à 2 écrans tests** jusqu'à validation, puis **propager** exactement ce layout gagnant vers le reste du flow.

### 1. Éradication de la « Card-ception »
- [ ] **Règle d'or** : ne jamais empiler une carte (fond + bordure + ombre) à l'intérieur d'une autre carte.
- [ ] **Utiliser l'espace avant les bordures** : avant d'ajouter une bordure ou un fond pour séparer deux blocs, vérifier si un simple espacement (`gap` / `margin`) ou un séparateur de `1px` en `--border-subtle` suffit.
- [ ] **Hiérarchie des surfaces** : 3 niveaux de profondeur maximum (`--bg-canvas` → `--bg-surface` → `--bg-surface-elevated` pour les éléments flottants).

### 2. Système d'Espacement (grille 4px)
- [ ] **Cohérence mathématique** : tous les `padding`, `margin` et `gap` suivent l'échelle de `DESIGN.md` (multiples de `4px` : `4, 8, 12, 16, 20, 24, 32, 48, 64, 96`).
- [ ] **Loi de proximité (Gestalt)** :
  - L'espacement **à l'intérieur** d'un groupe (ex : entre un titre et sa description) doit toujours être **strictement inférieur** à l'espacement **entre** deux groupes distincts.
  - Exemple : `4px` entre label et valeur, `16px` entre éléments d'une carte, `32px` entre sections.
- [ ] **Padding interne des conteneurs** : `16px` minimum sur mobile, `20px`–`24px` sur desktop, identique sur toute l'app.

### 3. Alignement & Densité Visuelle
- [ ] **Alignement optique** : icônes, textes et boutons d'une même ligne partagent une grille commune. Éviter les décalages de `2px`–`4px` dus à des marges asymétriques.
- [ ] **Rayons concentriques** : si un conteneur a un `border-radius` externe `R_ext` et un `padding` `P`, l'élément interne reçoit :

  `R_int = R_ext − P`

  Exemple : carte en `--radius-xl` (`16px`) avec `padding: 8px` → bouton ou image interne en `--radius-md` (`8px`).
- [ ] **Scan visuel fluide** : dans une page de type *Operate* (dashboard), les actions clés et métriques principales sont visibles *above the fold* sans scroll inutile.

### 4. Responsive & Comportement Multi-écrans
- [ ] **Zéro débordement horizontal** : aucun scroll horizontal involontaire sur mobile (`375px`).
- [ ] **Adaptation intelligente** : les grilles de 3 ou 4 colonnes (`grid-template-columns`) basculent proprement en 1 ou 2 colonnes sur tablette/mobile.
- [ ] **Zones tactiles** : sur mobile, tout élément cliquable a une zone interactive d'au moins `44px × 44px`.

---

## Règles de Correction pour l'IA
1. Identifie tous les conteneurs imbriqués qui cumulent bordure, ombre et fond redondants, et propose de les aplatir.
2. Vérifie systématiquement la formule des rayons concentriques sur les cartes contenant des images ou des boutons.
3. Si l'utilisateur demande de refaire plusieurs pages, commence toujours par valider le layout sur **1 à 2 écrans tests** avant de le propager.
