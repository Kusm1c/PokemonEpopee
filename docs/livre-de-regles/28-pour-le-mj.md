# Pour le MJ

## Choisir un DD

Partez du personnage qui devrait réussir trois fois sur quatre, et regardez son rang dans la table des [compétences](03-competences.md).

| Qui doit y arriver sans peine | DD |
| --- | --- |
| n'importe qui, ou presque | 35 |
| un Novice | 55 |
| un Adepte | 75 |
| un Expert | 95 |
| un Maître | 110 |

## Convertir une règle de PTR

Beaucoup de textes du compendium comptent encore à l'ancienne. Pour les jouer tels quels :

| Dans le texte de PTR | Dans l'Épopée |
| --- | --- |
| « on 18+ » sur un d20 | multipliez par 5, retirez 5 : 85+ |
| +2 à un jet de précision, +2 Evasion | multipliez par 5 : +10 |
| Critical Hit on 17+ | Coup Critique sur 80+ |
| +2 à un jet de compétence | multipliez par 5 : +10 |
| Skill Check, DC 16 | multipliez par 6 : DD 95 environ |
| Combat Stage | MdS |
| Tick of Hit Points | 2 Fragments de PV |
| Injury, Massive Damage | n'existe pas : ignorez |

Les deux lignes sur les compétences sont une proposition : un dé de PTR vaut 3,5 en moyenne, un rang de l'Épopée 20,5.

## Créer un Pokémon sauvage

Glissez une espèce sur la carte : Foundry crée le Pokémon au niveau demandé.

- Il est déjà évolué si son niveau le permet.
- Sa Nature est tirée au hasard, ses points répartis selon les forces de l'espèce, avec une part de hasard.
- Il connaît les **quatre** dernières Capacités apprises par niveau, et la **Capacité garantie** de son espèce s'il peut l'apprendre.
- Il a un Talent de base, un avancé à partir du niveau 20, un supérieur à partir du niveau 40.
- Il a **2 %** de chances d'être chromatique, sauf si vous changez ce réglage.

À côté de sa fiche, une colonne que vous seul voyez décrit son comportement : qui il attaque, ce qui le fait fuir, ce qu'il fait hors combat.

## Un combat à enjeu : le Boss

Sur la fiche d'un Pokémon, cochez « Est un Boss ? » dans l'onglet Mécaniques, puis réglez deux valeurs :

- **Tours** : il joue plusieurs fois par manche. Son premier tour est à son Initiative, les suivants de 5 en 5 plus bas ;
- **Barres de PV de réserve** : quand il tombe à 0, il en perd une et retrouve tous ses PV. Le surplus de dégâts est perdu.

Il ne fait ses jets de statut qu'à son tour principal.

Un bon point de départ : **un tour par joueur**, et **une barre de réserve de moins que de tours**, puisque sa barre de départ compte aussi. Pour quatre joueurs : 4 tours, 3 barres de réserve.

## Donner de l'expérience

- **Dresseurs** : 10 points font un niveau. Un jalon en fait un d'un coup. Donnez-en un à chaque étape importante de l'histoire.
- **Pokémon** : le suivi de combat additionne les niveaux des adversaires, un Dresseur comptant double. C'est une base pour fixer la récompense.

## Poser l'ambiance d'un combat

- La fenêtre **Météo** (macro **Set Weather / Field / Zones**) pose et retire Climats, Champs et Zones, avec ou sans durée.
- Les macros **Place Hazard** et **Place Wall** posent Dangers et Murs.
- Dans le suivi de combat, la case d'Initiative accepte une valeur (`12`) ou un écart (`+5`, `-5`). Videz-la pour revenir à la fiche.

## Voyager par hexagones

La macro **Advance Travel Quarter** avance d'un Quart : quatre heures à la vitesse du groupe. Elle suit les kilomètres parcourus et signale la sortie de l'hexagone : 6 km pour le côté proche, 12 km pour le côté lointain. Elle peut tirer dans vos tables de pistes, d'antres et de rencontres.

## Ce que le système ne compte pas

Il ne suit pas les Actions dépensées, l'effet des Murs, la Zone Magique, le Déluge Plasmique, ni les échanges d'objets et de Talents. Une carte de discussion les rappelle quand une Capacité en parle.
