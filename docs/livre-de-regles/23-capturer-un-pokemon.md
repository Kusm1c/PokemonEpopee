# Capturer un Pokémon

La capture demande une Action de Dresseur et se joue en deux jets.

## 1. Lancer la Ball

C'est un jet de précision comme un autre, avec une **CA de 15** :

**1d100 + votre Précision (PRÉ) ≥ 15 + Esquive (ESQ) de la cible**

La portée est votre Aptitude de lancer : votre rang d'Athlétisme + 4 mètres. Une cible prise en tenaille est plus facile de 10, une cible Vulnérable n'esquive pas. De 01 à 05, la Ball manque toujours son but.

## 2. Le jet de capture

**1d100 + votre niveau + modificateur de la Ball ≥ difficulté de la cible**

Un dé de **95 ou plus** capture toujours.

La **difficulté** part de **1**, puis :

| | Difficulté |
| --- | --- |
| Niveau de la cible | +2 par niveau |
| PV restants | voir plus bas |
| Évolutions qui lui restent | −5 chacune |
| Chromatique | +10 |
| Légendaire | +30 |
| Brûlure, Empoisonnement, Engelure, Paralysie, Sommeil | −15 chacun |
| Tout autre statut | −8 chacun |
| Ses MdS | +2 par MdS positive, −2 par MdS négative |

<!-- gen:capture-pv -->
| PV de la cible | Difficulté |
| --- | --- |
| 1 PV | -30 |
| moins de 25 % | -15 |
| 25 % à moins de 50 % | 0 |
| 50 % à 75 % | +15 |
| plus de 75 % | +30 |
<!-- /gen -->

Un Pokémon à **0 PV ne se capture pas** : gardez-le debout.

*Exemple.* <!-- gen:exemple-capture -->
Un Roucoups de niveau 25, à 60 % de ses PV, Confus, qui peut encore évoluer une fois : 1 + 50 (niveau) + 15 (PV) − 5 (évolution) − 8 (statut) = **difficulté 53**. Un Dresseur de niveau 12 jette 1d100 + 12 − 15 avec une Basic Ball : il lui faut 56 ou plus sur le dé, soit 45 % de chances. Avec une Hyper Ball (+15), il lui faut 26 : 75 %.
<!-- /gen -->

## Les Poké Balls

Une Ball a un modificateur. Les Balls spécialisées valent **−15**, sauf quand leur condition est remplie : leur bonus **remplace** alors le −15.

| Ball | Modificateur | Condition |
| --- | --- | --- |
| [Basic Ball](pe:items/slWfCt4O8yD0cXuC) | −15 | — |
| [Super Ball](pe:items/dQLYYQDlmCbgFHz6) | 0 | — |
| [Hyper Ball](pe:items/yJco0xyHka0Bfk0C) | +15 | — |
| [Appât Ball](pe:items/J1ZZKx19Jm46RSJ4) | +30 | la cible est captivée par un appât |
| [Bis Ball](pe:items/ZnKwJTJTk5p5S6LV) | +30 | un joueur a déjà cette espèce dans son équipe |
| [Love Ball](pe:items/h1pK58XM9nHYktm1) | +30 | la cible est Amoureuse |
| [Lune Ball](pe:items/0OIuj8vmHHahGdmu) | +30 | elle évolue avec une Pierre Lune, ou vient de l'espace |
| [Rapide Ball](pe:items/3WZ1SjFAF8nSQfBn) | +25 | hors combat, ou à la première manche |
| [Faiblo Ball](pe:items/2CqsSkD7AQQPDcgl) | +20 | elle a l'Aptitude Aspirant |
| [Filet Ball](pe:items/BVXqYbshv4HIgOmA) | +20 | elle est de type Eau ou Insecte |
| [Scuba Ball](pe:items/Be5yPkNoR5HYkp9h) | +20 | elle vit sous l'eau, ou vous la croisez dans l'eau |
| [Sombre Ball](pe:items/vwGtLLZ0U1mbHzEk) | +20 | il fait nuit, ou l'endroit est sombre |
| [Niveau Ball](pe:items/I1tZvsAzQgTNSPib) | +10 par tranche | par 10 niveaux d'avance de votre Pokémon allié le plus fort |
| [Masse Ball](pe:items/0W7lg1gF7uWIYtsU) | +5 par classe | par classe de poids de la cible |
| [Chrono Ball](pe:items/DHGOva7RuJIosngC) | +3 par manche | par manche de combat déjà passée |

Quatre Balls restent à −15 mais font un cadeau au Pokémon capturé :

- [Copain Ball](pe:items/XBWS34dzmEdRKfwO) : +5 Loyauté.
- [Luxe Ball](pe:items/okhcdkoCYYKcNHMD) : la capture compte comme un Moment d'Éclat.
- [Honor Ball](pe:items/PzZGjwgU4rh8NeU7) : l'équivalent de 2 Poffins de votre choix.
- [Soin Ball](pe:items/2kThT4G7lRriGgkb) : le Pokémon retrouve tous ses PV. Celle-ci vaut +5.

Chaque Ball peut se fabriquer avec des Noigrumes : la recette est sur sa fiche.

## Après la capture

Le Pokémon rejoint votre équipe ou votre boîte. Sa fiche passe entre vos mains, avec une Loyauté de 4.
