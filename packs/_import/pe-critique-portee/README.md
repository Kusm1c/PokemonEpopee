# Lot `pe-critique-portee` (schéma 0.127)

Taux de critique augmentés et portées d'effet qui manquaient, s'appliquaient trop largement ou
étaient restés en valeurs d20.

| Document | Avant | Après |
|---|---|---|
| Focus Energy | aucune règle | le lanceur reçoit **Motivé** (+10) |
| Dragon Cheer | aucune règle | cibles et lanceur : **Motivé** (+10), ou **Motivé (Dragon)** (+20, nouvel Effet) pour les types Dragon |
| Effet Trick Shot | +15 sur toutes les attaques | +15 sur les attaques **à distance** infligeant des dégâts |
| Effet Beam Cannon | +15 / +15 sur tout | +15 / +15 sur les attaques **à distance, une cible** (option `move:area` pour les zones) |
| Eclipse, Heavy Fog, Tule Fog | portée d'effet non appliquée | **+10** (Spectre, Ténèbres, Fée), **+5** et **+10** (Psy) |
| Razor Edge | +2 / +3 en texte, aucune règle | **+10**, **+15** pour les Capacités « Tail » |
| Ugly | 19+ en texte, aucune règle | Apeuré sur **90+** |
| Frostbite | 18+ en texte, aucune règle | Ralenti sur **85+** (Glace) |
| Fiery Crash | 19+ en texte | Brûlé sur **90+** (Capacités Dash de type Feu) |
| Lancer | +3 en texte, aucune règle | case « déplacé d'au moins 3 m » dans le jet : **+15** |
| Ragelope, Dire Hit, Lansat Berry, Demoralize, Maneuver: Hide | texte d20 | texte d100 |
| 13 pages météo du journal | « 19-20 », « +1 » | « 90+ », « +5 » (et ainsi de suite, ×5) |

Code : `item/move/document.js` (option `move:area` ; les Capacités sans jet de dégâts voient leurs
propres options), `message/damage.js` (portée d'effet du déplacement dans l'ordre du tour).

Restent à la main : « +15 si la Capacité apeure / empoisonne / brûle déjà » (Stench, Poison Touch,
Brightest Flame…), le gel de Frostbite, Ragelope, le +10 de Puissance en jet « Très Forte », les
critiques sur jet pair (Aeroblast, Spacial Rend, Shadow Blast), Triple Arrows (Motivé une fois par
jour), les textes des Traits de PTR.

Import, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-critique-portee
```

Les correctifs sont en compare-and-set ; relancer ne change rien. `Migration127Rules` reporte les
mêmes règles sur les copies déjà posées sur les acteurs, si elles n'ont pas été modifiées.
