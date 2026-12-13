# Lot pe-initiative

Ordre du tour : voir `docs/initiative-ordre-du-tour.md`.

- `moves`, `maneuvers`, `abilities`, `feats`, `items`, `effects` : `initiative.patches.json` (textes,
  `flags.pe.turnAction`, règles, Effet référencé, `schema.version` 0.125).
- `effects` : quatre Effets nouveaux (Dazzling, Steadfast, Glue Cap, Spritz Spray).

Foundry fermé :

```
.\scripts\pack-tools\pack.ps1 import pe-initiative
```

Un champ modifié depuis la construction du lot est signalé en conflit et laissé tel quel.
