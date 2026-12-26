# Lot `pe-puissant-passe1`

Première passe du mot-clé **Puissant** (voir `docs/audit-automatisation-2026-12-24.md`, section 7).

| Pack | Document | Changement |
|---|---|---|
| `moves` | 59 Capacités qui infligent des dégâts | `system.keywords` : ajout de `Puissant` (et retrait de `Modéré` s'il y était : aucune des 59 ne le portait) |

Critères : mot-clé `Exhaust`, ou BDD numérique ≥ 14 avec une fréquence Daily, Daily x2 ou Daily x3 (hors mot-clé Max). Giga Impact et Ultralaser, déjà Puissantes, ne sont pas touchées.

Les correctifs sont en compare-and-set : un mot-clé modifié dans Foundry depuis la lecture du pack est signalé en conflit et laissé tel quel.

Import, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-puissant-passe1
```

Relancer ne change rien. Aucun changement de code ni de schéma.
