# 01 — Typographie & Hiérarchie Visuelle

> **Objectif :** créer une hiérarchie immédiate où l'œil sait exactement quoi lire en 1er, 2e et 3e, sans avoir besoin d'ajouter des boîtes ou des bordures partout.

---

## Checklist d'Audit Typographique

### 1. Choix & Association de Polices (Font Pairing)
- [ ] **2 polices maximum + 1 mono optionnelle** : 1 pour les titres/Display et 1 pour l'UI/corps de texte — elles peuvent être la même (ex : *Geist*, *Inter*, *Plus Jakarta Sans*, *Satoshi*). Une monospace **optionnelle** s'y ajoute, réservée au code et aux données chiffrées.
- [ ] **Éviter les polices par défaut non stylisées** : si *Inter* ou *System UI* est utilisée, elle doit être calibrée (interlettrage négatif sur les titres, graisses contrastées) pour ne pas paraître générique.
- [ ] **Chiffres tabulaires** : appliquer `font-variant-numeric: tabular-nums` sur tous les KPIs, tableaux, prix, compteurs et timers pour éviter les sauts visuels.

### 2. Échelle & Contraste Hiérarchique
- [ ] **Contraste de taille réel** : un titre principal (`h1`) doit être nettement plus grand que le texte courant (ratio 1.75× à 2.5× en app, jusqu'à 3×–4× en landing page).
- [ ] **Ne pas sauter de niveaux sémantiques** : respecter l'ordre `h1` → `h2` → `h3` (ne jamais passer de `h1` à `h4` pour des raisons de style).
- [ ] **Tailles** : corps de texte à `16px` (`1rem`) par défaut, `14px` (`0.875rem`) minimum en UI dense. `12px` (`0.75rem`) est le **minimum absolu**, réservé aux métadonnées et micro-labels.
- [ ] **Hiérarchie par la couleur ET la graisse** :
  - Niveau 1 (titres / valeurs clés) : `color: var(--text-primary)`, `font-weight: 600`.
  - Niveau 2 (corps de texte) : `color: var(--text-secondary)`, `font-weight: 400`.
  - Niveau 3 (métadonnées / timestamps / sous-labels) : `color: var(--text-muted)`, `12px`–`13px`.

### 3. Rythme, Interlignage & Interlettrage
- [ ] **Titres serrés** : les grands titres (`> 24px`) ont un `line-height` serré (`1.05` à `1.2`) et un `letter-spacing` légèrement négatif (`-0.02em` à `-0.03em`).
- [ ] **Corps de texte aéré** : les paragraphes ont un `line-height` généreux (`1.5` à `1.65`) et un `letter-spacing` neutre (`0`).
- [ ] **Labels en majuscules** : si `text-transform: uppercase` est utilisé pour des sur-titres ou catégories, toujours ajouter un `letter-spacing` positif (`0.06em` à `0.1em`) à `12px`.

### 4. Longueur de Ligne & Alignement
- [ ] **Mesure optimale** : limiter les paragraphes à **55–75 caractères par ligne** (`max-width: 65ch`).
- [ ] **Alignement à gauche par défaut** : aligner les textes longs à gauche. Réserver le centrage aux Hero sections courtes et aux états vides (*empty states*).
- [ ] **Gestion des textes longs** : `text-wrap: balance` sur les titres et `text-wrap: pretty` sur les paragraphes pour éviter les mots orphelins. Tronquer les noms d'utilisateurs et titres de cartes dynamiques : `overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`.

---

## Règles de Correction pour l'IA
1. Si deux éléments adjacents ont la même taille et la même couleur, **crée une séparation nette** (taille, graisse ou couleur de niveau inférieur).
2. Remplace les `font-weight: 700` excessifs dans les interfaces SaaS par `500` ou `600` pour un rendu plus raffiné.
