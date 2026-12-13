# Lot `pe-bdd-choix` (schéma 0.121)

| Pack | Document | Changement |
|---|---|---|
| `moves` | 28 Capacités à BDD contextuelles (voir ci-dessous) | une case `RollOption` par BDD dans la fenêtre du jet de précision + `FlatModifier` de (N - B) sur `{item|id}-damage-base` |
| `moves` | Taillade, Strafing | compteur de BDD par Effet : `ApplyEffect` (`-damage-dealt`), `FlatModifier` (`min(max(@actor.flags.pe.<drapeau>,0), 3) * 4`), `RemoveEffect` (`-missed`) ; texte de Taillade complété |
| `moves` | Rollout, Ice Ball | `RemoveEffect` à la remise à zéro (l'attaque rate) |
| `moves` | Shadow Reprisal | +1 de BDD par Blessure du lanceur (comme Gigotage) |
| `effects` | **Effet : Compteur de Taillade**, **Effet : Compteur de Strafing** (nouveaux, dossier Normal Moves) | `ActiveEffectLike` +1 sur `flags.pe.taillade` / `flags.pe.strafing`, durée `encounter` |
| `effects` | Effect: Rollout Combo, Effect: Ice Ball Combo (correctifs) | texte (retrait automatique) ; slug de l'Effet d'Ice Ball : `effect-ice-ball-combo` (il partageait celui de Rollout) |

Capacités à cases de BDD : Poursuite, Assurance, Karma Beam, Lash Out, Avalanche, Revenge, Barreling Charge [CR], Brine, Facade, Façade, Fickle Beam, Hex, Infernal Parade, Payback, Perplex, Psyblade, Retaliate, Smelling Salts, Temper Flare, Trépignement, Tornade, Twister, Venoshock, Wake-Up Slap, Wind Shear, Acrobatics, Echo, Éclair Croix.

Les correctifs sont en compare-and-set : un champ modifié dans Foundry depuis est signalé en
conflit et laissé tel quel.

Import, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-bdd-choix
```

Relancer ne change rien. Le code qui va avec (règle `RemoveEffect`, domaine `-missed`, BDD : le
meilleur modificateur d'une clé de cumul) et `Migration121Rules` (copies déjà posées sur les
acteurs) sont dans le même envoi. Détail : `docs/integration/classes-pe-base.md` §13.

Vérification : `node scripts/check-content.mjs packs/_import/pe-bdd-choix --existing <extraits de moves, effects>`.
