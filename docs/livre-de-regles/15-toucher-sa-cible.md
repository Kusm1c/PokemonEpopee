# Toucher sa cible

Pour toucher, lancez **1d100**, ajoutez votre **Précision (PRÉ)** et vos bonus. Il faut atteindre :

**CA de la Capacité + Esquive (ESQ) de la cible**

*Exemple. Vive-Attaque a une CA de 20, la cible a 10 en Esquive : il faut 30. Votre Pokémon a 5 en Précision et fait 28 : 33, il touche.*

## Le dé seul

Avant tout calcul, on regarde ce que dit le dé, sans les bonus :

- **01 à 05** : raté, quoi qu'il arrive ;
- **95 et plus** : touché, et c'est un **Coup Critique** ;
- entre les deux, on compare le total.

Un taux de critique augmenté abaisse le seuil : **+10**, et vous faites un Coup Critique dès 85.

Une Capacité **sans CA** ne peut pas rater, même sur 01.

## MdS de Précision et d'Esquive

Chaque MdS de Précision ajoute **un dé** à votre jet ; chaque MdS d'Esquive en ajoute un à la difficulté pour vous toucher. Une MdS négative les retire. Le dé dépend du niveau de celui qui la porte :

<!-- gen:des-de-mds -->
| Niveau de celui qui porte la MdS | Dé par MdS | Moyenne | À 6 MdS |
| --- | --- | --- | --- |
| 1 à 20 | 1d4 | 2,5 | 6d4 |
| 21 à 40 | 1d6 | 3,5 | 6d6 |
| 41 à 60 | 1d8 | 4,5 | 6d8 |
| 61 à 80 | 1d10 | 5,5 | 6d10 |
| 81 à 100 | 1d12 | 6,5 | 6d12 |
<!-- /gen -->

## Plusieurs cibles

Une Capacité qui touche une zone fait **un seul jet de précision**, comparé à la difficulté de chaque cible. Elle peut donc toucher l'une et rater l'autre.

## Plusieurs coups

Double Coup, Cinq Coups, Dix Coups : on lance la précision coup après coup, **jusqu'au premier raté** ou au maximum. Chaque coup qui touche lance ensuite ses propres dégâts.

## Ce qui rend une cible plus facile à toucher

- **[Vulnérable](pe:effects/wqzPWKMbwvOWLVoI)** : son Esquive ne compte plus, seule la CA reste.
- **Prise en tenaille** : −10 à la difficulté. Il faut assez d'ennemis au contact, et qu'ils ne soient pas tous du même côté :

| Taille de la cible | Ennemis au contact |
| --- | --- |
| Petite, Moyenne | 2 |
| Grande | 3 |
| Énorme | 4 |
| Gigantesque | 5 |

Un grand ennemi compte pour plusieurs. Foundry détecte la tenaille tout seul.

## Viser un allié

Une Capacité avec le mot-clé **Soutien** ignore l'Esquive de toute cible qui n'est pas votre ennemie.
