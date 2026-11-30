# Lot `pe-d100`

Correctifs champ par champ (compare-and-set), regroupés dans un fichier par pack
(`<pack>/d100.patches.json`), qui passent les données des compendiums au d100 (schéma 0.116), calculés avec `src/module/migration/d100.js` — la même
conversion que la migration des mondes (`Migration116D100`) :

| Donnée | Conversion | Nombre |
|---|---|---|
| CA des Capacités 1 à 9 | `5t - 5` (2 → 5) | 788 |
| Seuils `ApplyEffect` 2 à 20 | `5t - 5` (18 → 85) | 176 |
| Taux de critique (+1 à +4, +20, G-Max Chi-Strike +5) | ×5 (+2 → +10 = critique sur 85+) | 53 |
| Portée d'effet (+1 à +4) | ×5 | 10 |
| Ordre : Résilience | +5 aux évasions de PTR → +5 en Évasion (ÉVA) | 1 |
| Lutte, Réaction, Garde | source « Pokémon Épopée » → « PE » | 3 |

Chaque document corrigé reçoit `system.schema.version` 0.116, pour que la migration des mondes
ne le convertisse pas une seconde fois. Un champ modifié dans Foundry depuis la génération du lot
n'est pas touché : l'import le signale comme conflit.

Import, Foundry fermé, après `pe-classes-base` :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-d100
```

Détail (critiques de +15 ou plus, textes restés en d20) : `docs/integration/classes-pe-base.md` §5.
