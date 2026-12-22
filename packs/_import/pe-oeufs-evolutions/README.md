# Lot pe-oeufs-evolutions : Capacités d'œuf héritées de toute la lignée (22/12/2026)

Chaque espèce reçoit (`add`, sans doublon par `slug`) les Capacités d'œuf (`system.moves.egg`) du **premier stade** de sa
ligne d'évolution. Le premier stade est celui qui ouvre la liste `system.evolutions` ; on le remonte tant que la liste
de l'espèce suivante commence ailleurs. Seules les espèces listées par leur premier stade sont traitées : les Méga-évolutions,
formes et variantes qui n'y figurent pas (78) sont laissées telles quelles.

662 espèces modifiées, 5 855 Capacités ajoutées, 4 fichiers. Relancer l'import est sans risque.

    .\scripts\pack-tools\pack.ps1 import pe-oeufs-evolutions      (Foundry fermé)

Les Pokémon déjà créés gardent leur copie de l'espèce : « Actualiser » ou une nouvelle génération.
