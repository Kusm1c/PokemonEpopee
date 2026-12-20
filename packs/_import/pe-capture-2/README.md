# Lot `pe-capture-2` (schéma 0.124)

Reprise des trois correctifs de `pe-capture` qui n'ont jamais pu s'appliquer. Leur `expect` attendait
« Standard Action » (et « Extended Action » pour Net Cap), que `pe-actions` a depuis remplacé par
« Trainer or Pokémon Action » : l'import les signalait en conflit et laissait les textes à l'ancien
système de capture. Le reste de `pe-capture` est appliqué.

Chaque `set` reprend le texte voulu par `pe-capture`, avec la formulation actuelle des Actions
(fusion à trois voies : ancien `expect`, texte actuel, ancien `set`). Les `expect` sont les textes actuels.

| Pack | Document | Changement |
|---|---|---|
| `journals` | PTR Rulebook, page « Capturing Pokémon » | difficulté de capture : CA 15 en d100, 1d100 + niveau + Poké Ball ≥ difficulté, 95+ toujours réussi, base 1 + 2 × niveau |
| `journals` | PTR Rulebook, page « Trainer Essentials » | le jet de capture atteint la difficulté ; lancer de Poké Ball en CA 15 (d100) (la CA 4 que `pe-capture` laissait dans cette page est corrigée aussi) |
| `items` | Net Cap | « Capture Rolls against it receive a +20 bonus » |

Les correctifs sont en compare-and-set : un texte modifié dans Foundry depuis est signalé, pas écrasé.
Relancer l'import est sans risque.

Import, **Foundry fermé** :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-capture-2
```

`check-content.mjs` signale « _key ≠ !items!<_id> » sur les pages de journal : c'est sans objet, le
vérificateur ne connaît pas les correctifs de pages (même message sur `pe-capture/journals`). Le Net Cap
et le lot `pe-terapagos` passent sans erreur.
