# 04 — Raffinement UI, Dashboards, Cartes & États Interactifs

> **Objectif :** passer d'un prototype IA générique à un produit de niveau Senior grâce aux micro-détails visuels, au nettoyage des cartes de données (*Unslop*) et à la mise en scène produit (*Stageshow*).

---

## Checklist d'Audit UI Polish

### 1. Bordures & Ombres (fini le look « Bootstrap/IA »)
- [ ] **Bordures translucides** : remplacer les bordures opaques dures (gris plein) par les tokens translucides `--border-subtle` (8 % d'alpha) ou `--border-default` (14 %), en light comme en dark mode.
- [ ] **Exception champs de formulaire** : le contour d'un input utilise `--border-control`, qui garantit 3:1 sur toutes les surfaces.
- [ ] **Ombres multicouches et douces** : combiner un filet fin (`box-shadow: 0 0 0 1px var(--border-subtle)`) avec une ombre ambiante très diffuse plutôt qu'une ombre épaisse générique.
- [ ] **Séparateurs discrets** : les lignes de séparation (`<hr>`, bordures entre lignes de liste) utilisent `--border-subtle` et restent à peine perceptibles.

### 2. Nettoyage des Dashboards & Cartes de Données (*Pattern Unslop*)
- [ ] **Supprimer les graphiques décoratifs** : retirer les mini-courbes (*sparklines*), jauges ou barres de progression ajoutées « pour remplir » une carte KPI si le chiffre clé + sa tendance suffisent.
- [ ] **Alléger les textes dans les cartes** : une carte de métrique ne contient jamais un paragraphe de 3 lignes. Déplacer les définitions ou explications secondaires dans une **infobulle** déclenchée par une icône discrète.
- [ ] **Réduire le bruit chromatique** : limiter les badges colorés dans les tableaux/cartes ; utiliser des surfaces neutres subtiles et réserver la couleur aux vrais statuts critiques.
- [ ] **Hiérarchie KPI claire** : label discret en haut (`var(--text-muted)`, `12px`–`13px`) → valeur principale forte (`var(--text-primary)`, `font-variant-numeric: tabular-nums`) → delta/contexte compact sur 1 ligne.

### 3. Mise en Scène des Cartes Produit & Bento Grids (*Pattern Stageshow*)
- [ ] **Un seul point focal par carte** : dans une Bento Grid ou une carte showcase, un élément visuel (UI miniature, action clé, résultat) prend la lumière grâce à un contraste et une ombre calibrés.
- [ ] **Contexte en retrait (« skeleton framing »)** : les éléments d'interface secondaires qui entourent le point focal sont simplifiés en blocs neutres/squelettes très doux pour éviter la surcharge cognitive.
- [ ] **Zéro texte superflu dans les visuels** : les maquettes intégrées dans des cartes marketing montrent la structure, pas des murs de faux texte illisible.
- [ ] **Garde-fou `Stageshow` (échec silencieux)** : `Stageshow` peut échouer silencieusement et retomber sur une génération générique. **Toujours vérifier visuellement** le rendu et exiger une **comparaison Avant/Après côte à côte** avant de remplacer le composant original.

### 4. Exhaustivité des États Interactifs
Chaque composant interactif (bouton, lien, carte cliquable, input, onglet) DOIT définir :
- [ ] **Default** : état au repos clair et lisible.
- [ ] **Hover** (`:hover`) : feedback subtil (fond ou bordure), jamais de saut de layout.
- [ ] **Active / Pressed** (`:active`) : feedback tactile immédiat, `transform: scale(0.98)` ou léger assombrissement.
- [ ] **Focus clavier** (`:focus-visible`) : anneau visible, `outline: 2px solid var(--accent-solid); outline-offset: 2px;`, sans polluer le clic souris.
- [ ] **Disabled** (`:disabled`) : `opacity: 0.5; cursor: not-allowed;`, non cliquable.

### 5. États de l'Application (souvent oubliés par l'IA)
- [ ] **Loading** : *skeletons* fidèles à la géométrie du contenu attendu (zéro *layout shift*) plutôt que des spinners génériques.
- [ ] **Empty** : message clair + 1 action directe pour démarrer (jamais un écran vide ou un simple « No data »).
- [ ] **Error** : explication humaine proche du problème + bouton de récupération (« Réessayer »).

### 6. Formulaires, Iconographie & Médias
- [ ] **Labels toujours visibles** : ne JAMAIS utiliser un `placeholder` comme substitut à un `<label>`.
- [ ] **Une seule famille d'icônes** : ne jamais mélanger plusieurs librairies ou emojis dans la même UI ; épaisseur de trait uniforme (`1.75px`, valeur de `DESIGN.md`) et taille standard `16px`.
- [ ] **Images & avatars** : toujours `object-fit: cover` + filet interne (`box-shadow: inset 0 0 0 1px var(--border-subtle)`) pour détacher les visuels clairs sur fond clair.

---

## Règles de Correction pour l'IA
1. Traque en priorité (`P0`) tout input sans `<label>` et toute carte dashboard surchargée d'éléments décoratifs.
2. Si une description de carte dépasse 2 lignes, propose de la condenser ou de la basculer dans une infobulle.
3. Remplace systématiquement les bordures opaques décoratives par les tokens translucides, et présente les refontes visuelles en **Avant/Après côte à côte**.
