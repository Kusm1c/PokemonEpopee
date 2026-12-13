# Lot `pe-capture` (schéma 0.124)

Le jet de capture cherche le plus haut résultat (1d100 + bonus ≥ difficulté). Ce lot retourne les
données des compendiums ; le code et `Migration124Capture` vont avec.

| Pack | Changement |
|---|---|
| `items` | Poké Balls : `system.modifier` et règles passés en positif ; Lock Case, Shadow Scope, Type Study Manual, Hand Net, Net Cap ; textes |
| `edges` | Capture Expert : +5 au lancer |
| `feats` | Acquired Knowledge (règle) ; Captured Momentum, Arcane Favour [CR], Gotta Catch 'Em All (textes) |
| `effects` | Capture DC: Legendary : +30 à la difficulté |
| `references` | Textes des Techniques de Capture et des modifications de Balls |
| `journals` | « Capturing Pokémon » et « Trainer Essentials » |

Les correctifs sont en compare-and-set. Import, **Foundry fermé**, depuis la racine du dépôt, avant
de relancer le monde :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-capture
```

Détail : `docs/integration/classes-pe-base.md` §15.
