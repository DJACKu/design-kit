# 02 — Couleurs, Science Chromatique & Tokens Sémantiques

> **Objectif :** passer d'une pile de codes HEX choisis « à l'œil » à un système de couleurs rigoureux, accessible et cohérent (inspiré de *Better Colors* et *Color Expert*).

---

## Checklist d'Audit Chromatique

### 1. Espace Colorimétrique & Ramps (OKLCH > HSL)
- [ ] **Privilégier OKLCH / OKLAB** : la luminosité en HSL est perceptuellement fausse (un jaune `L=50%` paraît bien plus clair qu'un bleu `L=50%`). Utiliser OKLCH pour générer des échelles homogènes.
- [ ] **Structure minimale du système** :
  - **1 ramp Neutre** (fonds, surfaces, bordures, textes).
  - **1 ramp Accent / Brand** (action principale, focus, éléments actifs).
  - **Ramps de Statut uniquement si nécessaires** (Success/Vert, Warning/Ambre, Danger/Rouge).
- [ ] **Neutres légèrement teintés** : éviter le gris pur (chroma `0`) et le noir pur sur blanc pur. Injecter la teinte de la marque dans les neutres avec une chroma très faible (`0.005` à `0.015`) pour un rendu « designé ».

### 2. Tokens Sémantiques (zéro couleur en dur)
- [ ] **Séparation Primitives vs Sémantique** : les composants ne consomment jamais une primitive (`--blue-600`) ni une valeur brute (`#3b82f6`), mais uniquement les variables de rôle définies dans `DESIGN.md`. La liste canonique, identique dans `DESIGN.md` :
  - Surfaces : `--bg-canvas`, `--bg-surface`, `--bg-surface-subtle`, `--bg-surface-elevated`.
  - Textes : `--text-primary`, `--text-secondary`, `--text-muted`, `--text-on-accent`.
  - Bordures : `--border-subtle`, `--border-default`, `--border-strong`, `--border-control`.
  - Actions : `--accent-solid`, `--accent-hover`, `--accent-subtle`.
  - Statuts : `--status-success`, `--status-warning`, `--status-danger`.

### 3. Discipline & Hiérarchie par la Couleur
- [ ] **Règle du « 1 seul bouton plein par vue »** : dans un écran ou une section, **une seule action primaire** reçoit `--accent-solid` en fond plein. Les actions secondaires restent neutres (contour, ghost ou surface subtile).
- [ ] **Une couleur = une signification** : deux rôles différents (accent, success, warning, danger) doivent être séparés d'**au moins 30° de teinte** (Hue en OKLCH). En dessous, ils se confondent.
- [ ] **La couleur va sur le fond ou l'indicateur, pas partout** : éviter de colorer des paragraphes entiers avec la couleur d'accent.

### 4. Contraste & Accessibilité (WCAG / APCA)
- [ ] **Mesure sur le rendu réel** : vérifier le contraste entre le premier plan et l'arrière-plan **réel** (y compris avec transparence ou sur une image).
- [ ] **Seuils obligatoires** :
  - Texte courant : ratio minimum **4.5:1** (WCAG AA) ou **Lc ≥ 60** (APCA).
  - Grands titres (≥ `24px`, ou ≥ `18.66px` gras), icônes et contours de champs (`--border-control`) : ratio minimum **3:1**.
  - Bordures décoratives et séparateurs (`--border-subtle`, `--border-default`, `--border-strong`) : pas de seuil, ils ne portent pas d'information.
- [ ] **Revérifier après tout changement de teinte** : à luminosité `L` égale, la luminance réelle dépend de la teinte. Un token qui passe en bleu peut échouer en jaune.
- [ ] **Dark Mode intentionnel** : le Dark Mode n'est pas une simple inversion.
  - Utiliser des gris foncés étagés (`L` ≈ `0.13` → `0.17` → `0.20` → `0.23` en OKLCH) plutôt que du noir absolu.
  - L'élévation se fait par des **surfaces plus claires** + bordures subtiles, pas par des ombres noires invisibles.
  - Réduire légèrement la chroma des couleurs vives pour éviter la vibration visuelle.
  - Sur un accent clair, `--text-on-accent` devient **foncé** : du texte blanc sur un accent de dark mode ne passe pas 4.5:1.

---

## Règles de Correction pour l'IA
1. Signale toute couleur brute (HEX, RGB, nom de couleur, primitive de framework) dispersée dans les composants et propose un mapping vers les variables CSS sémantiques.
2. Si un contraste échoue, ajuste uniquement la **luminosité (`L`)** pour atteindre le seuil sans casser la teinte de la marque.
