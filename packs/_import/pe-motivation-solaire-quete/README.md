# Lot `pe-motivation-solaire-quete`

| Pack | Document | Changement |
|---|---|---|
| `feats` | Motivation Solaire (correctif) | Premier effet : le jet d'Entraînement supplémentaire sert à **créer une Quête Personnelle** pour un autre de vos Pokémon (et non plus à augmenter la Loyauté, qui n'a pas d'Entraînement dédié) ; le Pokémon entraîné au départ peut en bénéficier |

Aucune règle ne change (le +20 sur les Entraînements [QUÊTE] était déjà correct) : pas de migration.
Le rappel de la carte d'Entraînement (`PTU.Epopee.Training.ExtraRoll`, `fr.json` et `en.json`) suit le nouveau texte.

Correctif en compare-and-set : un texte modifié dans Foundry depuis est signalé en conflit et laissé tel quel.

Import, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-motivation-solaire-quete
```
