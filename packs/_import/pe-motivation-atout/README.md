# Lot `pe-motivation-atout` (schéma 0.120)

| Pack | Document | Changement |
|---|---|---|
| `feats` | Motivation Solaire (correctif) | Nouveau texte ; règle `FlatModifier` +20 sur `training-quest-check`, portée « party » (Entraînements [QUÊTE] des Pokémon de l'équipe, « Dresseur présent ? » coché d'office) |
| `moves` | Atout (correctif) | Texte en `<p>` + « Les Compteurs d'Atout disparaissent à la fin du combat. » ; `system.slug` `atout` ; règle `ApplyEffect` (soi, `{item\|id}-resolved`) vers l'Effet ci-dessous |
| `effects` | **Effet : Compteur d'Atout** (nouveau, dossier Normal Moves) | +2 à la Base de Dégâts d'Atout par exemplaire ; prend fin avec le combat |

Les correctifs sont en compare-and-set : un champ modifié dans Foundry depuis est signalé en
conflit et laissé tel quel.

Import, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-motivation-atout
```

Relancer ne change rien. Le code qui va avec (domaine `-resolved`, rappel de Motivation Solaire,
cumul de la Base de Dégâts) et `Migration120Rules` (copies déjà posées sur les acteurs) sont dans
le même envoi. Détail : `docs/integration/classes-pe-base.md` §12.

Vérification : `node scripts/check-content.mjs packs/_import/pe-motivation-atout --existing <extraits de feats, moves, effects>`.
