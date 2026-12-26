# Infliger des dégâts

## La formule

On calcule d'abord la **Puissance** de l'attaque, une seule fois, même si elle touche plusieurs cibles :

**Puissance = dés de la Base de Dégâts + STAB + Attaque + dés de vos MdS + bonus**

Puis, pour chaque cible :

**Dégâts = (Puissance − Défense − dés de ses MdS − réduction de dégâts) × efficacité du type**

On arrondit à l'inférieur. Une attaque qui touche inflige **au moins 1 dégât**, sauf si la cible y est immunisée.

## Chaque terme

- **Attaque** : l'Attaque pour une Capacité Physique, l'Attaque Spéciale pour une Spéciale. Son **Fragment** (un quart) si la Capacité est **Modérée**, la statistique **entière** si elle est **Puissante**.
- **Défense** : toujours le **Fragment** de la Défense ou de la Défense Spéciale. Seule une [Garde](18-lutte-garde-et-reaction.md) réussie permet de l'opposer en entier.
- **STAB** : 5 + niveau ÷ 5, si la Capacité a l'un des types de son lanceur.
- **MdS** : un dé par MdS, selon le niveau de celui qui la porte (table plus bas). Une MdS négative retire ses dés.
- **Efficacité** : voir [Les types](17-types.md). Contre un Pokémon à deux types, les effets se multiplient : ×4, ×2, ×1, ×0,5, ×0,25 ou ×0.

## Un exemple

<!-- gen:exemple-degats -->
Un Reptincel de niveau 25 (Attaque Spéciale 42, +2 MdS) touche un Herbizarre (Défense Spéciale 30) avec une Capacité Feu Spéciale, Modérée, de Base de Dégâts 8 (2d8+10).

| Étape | Calcul | Total |
| --- | --- | --- |
| Dés de la Base de Dégâts | 2d8+10, les dés font 11 | 21 |
| STAB (il est de type Feu) | 5 + 25 ÷ 5 | +10 |
| Attaque Spéciale, Modérée | Fragment de 42 : 42 ÷ 4, arrondi au supérieur | +11 |
| +2 MdS, au niveau 25 | 2d6, les dés font 7 | +7 |
| **Puissance** | | **49** |
| Défense Spéciale de la cible | Fragment de 30 | −8 |
| Super efficace contre Plante | 41 × 2 | **82 dégâts** |

Avec une Capacité *Puissante*, l'Attaque Spéciale compterait en entier : 42 au lieu de 11, soit une Puissance de 80 et 144 dégâts.
<!-- /gen -->

## Les Bases de Dégâts

Un Coup Critique lance **deux fois** les dés de la Base de Dégâts et double son bonus fixe. Le STAB, l'Attaque et les MdS ne sont pas doublés.

<!-- gen:bases-de-degats -->
| BDD | Dés | Moyenne | Coup Critique | Moyenne critique |
| --- | --- | --- | --- | --- |
| 1 | 1d6+1 | 4,5 | 2d6+2 | 9 |
| 2 | 1d6+3 | 6,5 | 2d6+6 | 13 |
| 3 | 1d6+5 | 8,5 | 2d6+10 | 17 |
| 4 | 1d8+6 | 10,5 | 2d8+12 | 21 |
| 5 | 1d8+8 | 12,5 | 2d8+16 | 25 |
| 6 | 2d6+8 | 15 | 4d6+16 | 30 |
| 7 | 2d6+10 | 17 | 4d6+20 | 34 |
| 8 | 2d8+10 | 19 | 4d8+20 | 38 |
| 9 | 2d10+10 | 21 | 4d10+20 | 42 |
| 10 | 3d8+10 | 23,5 | 6d8+20 | 47 |
| 11 | 3d10+10 | 26,5 | 6d10+20 | 53 |
| 12 | 3d12+10 | 29,5 | 6d12+20 | 59 |
| 13 | 4d10+10 | 32 | 8d10+20 | 64 |
| 14 | 4d10+15 | 37 | 8d10+30 | 74 |
| 15 | 4d10+20 | 42 | 8d10+40 | 84 |
| 16 | 5d10+20 | 47,5 | 10d10+40 | 95 |
| 17 | 5d12+25 | 57,5 | 10d12+50 | 115 |
| 18 | 6d12+25 | 64 | 12d12+50 | 128 |
| 19 | 6d12+30 | 69 | 12d12+60 | 138 |
| 20 | 6d12+35 | 74 | 12d12+70 | 148 |
| 21 | 6d12+40 | 79 | 12d12+80 | 158 |
| 22 | 6d12+45 | 84 | 12d12+90 | 168 |
| 23 | 6d12+50 | 89 | 12d12+100 | 178 |
| 24 | 6d12+55 | 94 | 12d12+110 | 188 |
| 25 | 6d12+60 | 99 | 12d12+120 | 198 |
| 26 | 7d12+65 | 110,5 | 14d12+130 | 221 |
| 27 | 8d12+70 | 122 | 16d12+140 | 244 |
| 28 | 8d12+80 | 132 | 16d12+160 | 264 |
<!-- /gen -->

## Les MdS

Une statistique peut être montée ou baissée jusqu'à **6 fois** dans chaque sens.

<!-- gen:des-de-mds -->
| Niveau de celui qui porte la MdS | Dé par MdS | Moyenne | À 6 MdS |
| --- | --- | --- | --- |
| 1 à 20 | 1d4 | 2,5 | 6d4 |
| 21 à 40 | 1d6 | 3,5 | 6d6 |
| 41 à 60 | 1d8 | 4,5 | 6d8 |
| 61 à 80 | 1d10 | 5,5 | 6d10 |
| 81 à 100 | 1d12 | 6,5 | 6d12 |
<!-- /gen -->

Les MdS ne changent pas la valeur affichée de l'Attaque et de la Défense : ce sont des dés, lancés à chaque attaque. Deux exceptions :

- la **Vitesse** : ses MdS changent l'Initiative et les déplacements, la fiche fait le calcul ;
- la **Précision** et l'**Esquive** : leurs dés se lancent avec le [jet de précision](15-toucher-sa-cible.md).

Les MdS données par une Capacité ou un Talent s'arrêtent à la fin du combat. Celles que vous réglez à la main sur la fiche restent jusqu'à ce que vous les remettiez à zéro.

## Perdre des PV sans être attaqué

Un statut, un Climat, un Danger ou un contrecoup fait « perdre des PV ». Ce n'est pas une attaque : **ni la Défense, ni les types, ni la réduction de dégâts** ne s'appliquent.

## Les PV temporaires

Ils encaissent les dégâts avant vos vrais PV. Ils ne se cumulent pas : si vous en recevez alors que vous en avez déjà, vous gardez la plus grande des deux valeurs.

## Tomber K.O.

À **0 PV ou moins**, un personnage est [K.O.](pe:effects/SdnNC6eLuDDf9zSa) : il ne peut plus agir. Il se relève dès que ses PV repassent au-dessus de 0.

Il n'y a **pas de Blessures** dans l'Épopée, et une grosse attaque n'a pas d'effet de plus que ses dégâts.
