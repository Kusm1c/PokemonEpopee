# Lot `pe-effets-secondaires` (schéma 0.126)

Effets secondaires des Capacités dont le seuil d20 (11+) était mal réglé ou sans règle.

| Capacité | Avant | Après |
|---|---|---|
| Lame d'Air | Apeuré sur 95+ (texte : 70+) | Apeuré sur **70+** |
| Storm of Gold | Confus à chaque fois (texte : 90+) | Confus sur **90+** |
| Resonance Beam | aucune règle ; portée d'effet « +1 » par cible | -1 MdS Déf. Spé. sur **95+** ; texte « **+5** » |
| Shadow Corruption | aucune règle | Brûlé **et** Empoisonné sur **90+** (types Feu / Poison exclus) |
| Springtide Storm | aucune règle | sur **75+** : le lanceur gagne ses MdS, ou la cible les perd si la case « Lanceur en Forme Thérian » est cochée |

Restent à la main : le +5 de portée d'effet par cible de Resonance Beam ; la pièce de Shadow
Corruption sous 90 (Brûlé ou Empoisonné).

Import, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-effets-secondaires
```

Les correctifs sont en compare-and-set ; relancer ne change rien. `Migration126Rules` reporte les
mêmes règles sur les copies déjà posées sur les acteurs, si elles n'ont pas été modifiées.
