# Lot `pe-conflits-textes`

Suite de l'audit des 31 conflits que l'import des anciens lots (`pe-d100`, `pe-initiative`,
`pe-pre-accent`, `pe-v3`) signale quand on les rejoue. Les 31 ont été relus un par un :

- **Dans 25 cas, le pack est à jour et le lot est périmé** : un lot ultérieur a retraduit le texte
  (« Après Vous », « Trick Room », « Tailwind » : Action de Dresseur ou de Pokémon), mis les accents
  (PRE → PRÉ), remplacé « Standard Action » par « Trainer or Pokémon Action », ou corrigé une valeur
  (Empathy Pulse : règle à 85, comme son texte « on 85+ » ; Ice Fang : 85-94 ; Cheap Shot : « ne rate
  jamais » ; Overleveled : malus -5 / -10 / -20 en PRÉ). Les valeurs d100 du lot y figurent toutes.
  Rien à changer dans les packs.
- **Dans 6 cas, le texte français actuel n'a pas la formulation voulue** : Voile Sable, Arme Vivante,
  Gonflement, Rétractable et Lilliputh. (Minimize) disent « Esquive » au lieu d'« Évasion (ÉVA) », et
  Puissance (Focus Energy) « ou +85 » au lieu de « ou 85+ ». Les chiffres sont bons.

Les anciens lots ne sont **pas modifiés** : leurs opérations périmées doivent rester, pour qu'un rejeu
complet sur une base neuve (lot après lot) donne le même résultat. Un conflit n'est qu'un message
« laissé tel quel » ; l'import n'écrase rien.

Ce lot corrige les textes français qui disaient encore « Esquive » au lieu d'« Évasion (ÉVA) »
(lexique de `docs/guide-redaction-effets.md`), les 5 documents de la liste des conflits plus 3
du même défaut trouvés au passage, et « ou +85 » de Puissance :

| Pack | Document | Changement |
|---|---|---|
| `abilities` | Voile Sable | +5 / +10 « Esquive » → « en Évasion (ÉVA) » |
| `abilities` | Regard Vif | « MdS d'Esquive » → « MdS d'Évasion (ÉVA) » |
| `capabilities` | Arme Vivante, Gonflement, Rétractable | « Esquive » → « Évasion (ÉVA) » |
| `moves` | Lilliputh. | « +20 d'Esquive » → « +20 en Évasion (ÉVA) » |
| `moves` | Puissance | « ou +85 » → « ou 85+ » |
| `moves` | Feu d'Enfer, Élecanon | « l'Esquive de la cible » → « l'Évasion (ÉVA) de la cible » |

Compare-and-set : un texte modifié dans Foundry depuis est signalé, pas écrasé. Relancer est sans risque.

```powershell
.\scripts\pack-tools\pack.ps1 import pe-conflits-textes
.\scripts\pack-tools\pack.ps1 check all
```

Laissés tels quels : « Esquive » dans Choc Météore (nom de Talent) ; « AC 4 Blast » de Sting Grenade
(valeur d20, textes d'objets PTR écartés).
