# Pièges et Manteaux

Ils se jouent comme les [statuts](19-statuts.md) : un jet de statut pour chacun, au début du tour.

## Les Pièges

Un Piège retient sa cible. Elle ne peut **ni fuir, ni quitter l'endroit, ni être rappelée** dans sa Poké Ball.

| Jet de statut | Effet |
| --- | --- |
| 125 ou moins | Subit l'effet habituel du Piège. |
| 126 à 150 | Parvient à se déplacer ce tour. |
| 151 ou plus | La durée du Piège baisse de 4 tours. |

Un Piège prend fin si celui qui l'a posé est K.O., rappelé, ou quitte la scène.

<!-- gen:pieges -->
| Piège | Durée | PV perdus au début du tour | Particularité |
| --- | --- | --- | --- |
| Barrage | la scène | — | garde son Action de Mouvement |
| Chute Libre | 1 tour | — | — |
| Claquoir | 5 tours | 1 Fragment | — |
| Danse Flammes | 5 tours | 1 Fragment | — |
| Ère Glacière | 1 tour | — | — |
| Étreinte | 5 tours | 1 Fragment | — |
| Harcèlement | 5 tours | 3 Fragments | — |
| Hurle-Temps | 20 tours | — | ses PV et ses autres statuts sont figés ; en fin de tour, la cible revient où elle était au début de ce tour |
| Immobilisé | 1 tour | — | -25 aux jets de précision et de compétence |
| Ligotage | 5 tours | 1 Fragment | — |
| Sécrétion | 5 tours | — | +2 tours à chaque nouvelle Sécrétion subie |
| Siphon | 5 tours | 1 Fragment | — |
| Tourbi-Sable | 5 tours | 1 Fragment | — |
| Verrou Enchanté | 5 tours | — | ne peut pas s'éloigner du lanceur, mais peut tourner autour de lui |
| Vortex Magma | 5 tours | 2 Fragments | — |
<!-- /gen -->

La [Carapace Mue](pe:items/IhdmeBJgd3mf5mP2) libère un Pokémon de tous ses Pièges et permet de le remplacer aussitôt.

## Les Manteaux

Un Manteau protège ou aide son porteur. Il est perdu si le porteur est rappelé ou fuit. C'est le seul genre de statut que **Relais** transmet.

| Jet de statut | Effet |
| --- | --- |
| 100 ou moins | Le Manteau prendra fin dans 2 jets de statut, sauf si un jet de 101 ou plus le renouvelle avant. |
| 101 à 125 | Il continue, sans limite de durée. |
| 126 ou plus | Il continue sans limite, et donne un bonus ce tour-ci. |

<!-- gen:manteaux -->
| Manteau | Effet pour le porteur | Sur 126 ou plus au jet de statut |
| --- | --- | --- |
| **Anneau Hydro** | récupère 1 Fragment de PV au début de chaque tour | 1 Fragment de PV de plus |
| **Brume** | ses MdS sont purgées, et il n'en reçoit plus | +10 aux jets de ses Actions de Réaction et de Protection, jusqu'à son prochain tour |
| **Clonage** | un clone, avec ses propres PV, encaisse à sa place (sauf les Capacités Sonores et Sociales) ; le surplus est perdu quand il disparaît | le clone récupère 1 Fragment de PV du porteur |
| **Lance-Boue** | les Capacités Électrik qui touchent ses alliés à 4 m ou moins de lui sont lancées comme avec −2 MdS | effet doublé ce tour |
| **Nuée de Poudre** | a une intensité, qui commence à 1 : si le porteur utilise une Capacité Feu, la Nuée explose et il perd 4 Fragments de PV par niveau d'intensité | l'intensité baisse de 1 |
| **Puissance** | ses Capacités font un Coup Critique sur 80+ (ou +15 de taux de critique si elles en ont déjà un) | +10 de taux de critique |
| **Racines** | récupère 1 Fragment de PV au début de chaque tour ; ne peut pas être rappelé ou chassé de force ; perd toute immunité au type Sol | 1 Fragment de PV de plus |
| **Tourniquet** | les Capacités Feu qui touchent ses alliés à 4 m ou moins de lui sont lancées comme avec −2 MdS | effet doublé ce tour |
| **Voile Aurore** | pendant une Tempête de Neige, les dégâts subis baissent de son niveau | agit même sans Tempête de Neige, jusqu'à son prochain tour |
<!-- /gen -->

Deux Manteaux ne s'usent pas comme les autres :

- **Clonage** : sur 100 ou moins, le clone perd un Fragment de PV de son porteur. Sur 101 à 125, rien ne se passe.
- **Nuée de Poudre** : sur 100 ou moins, son intensité augmente de 1. Sur 101 à 125, rien ne se passe. À 0, elle disparaît.
