# Lot `pe-evolutions` : niveaux d'évolution

Source des niveaux officiels : [Poképédia, liste par famille d'évolution](https://www.pokepedia.fr/Liste_des_Pok%C3%A9mon_par_famille_d%27%C3%A9volution), consultée le 12/12/2026.

544 fiches corrigées, 805 champs `system.evolutions.<i>.level`. Rien d'autre n'est modifié.

```powershell
# Foundry fermé
.\scripts\pack-tools\pack.ps1 import pe-evolutions
```

## Règles appliquées

- Évolution par niveau : niveau officiel.
- Autre évolution (objet, échange, Bonheur, Capacité connue, condition) depuis une forme de base : niveau déjà renseigné dans le système (ex. Arcanin 25), évolutions d'Évoli comprises.
- Autre évolution depuis un stade déjà évolué : niveau du stade précédent + 10 (ex. Raichu 10 + 10 = 20). Les conditions seront traitées plus tard ; `restrictions` n'est pas modifié.
- Teleta : niveau de l'espèce d'origine ; Bombarge (stade ajouté, à condition) : 25 + 10 = 35.
- Héricendre : 14 (jeux principaux). Tomberro : 30 (la liste Poképédia indique 24, la page de Toutombe 30).
- Non touchés : Sage, Uranium, Insurgence.

## Détail

| N° | Stade atteint | Ancien | Nouveau |
|---|---|---|---|
| 2 | Herbizarre | 15 | 16 |
| 3 | Florizarre | 30 | 32 |
| 5 | Reptincel | 15 | 16 |
| 6 | Dracaufeu | 30 | 36 |
| 8 | Carabaffe | 15 | 16 |
| 9 | Tortank | 30 | 36 |
| 11 | Chrysacier | 5 | 7 |
| 14 | Coconfort | 5 | 7 |
| 17 | Roucoups | 15 | 18 |
| 18 | Roucarnage | 30 | 36 |
| 24 | Arbok | 20 | 22 |
| 26 | Raichu | 25 | 20 |
| 26 | Raichu d'Alola | 25 | 20 |
| 28 | Sablaireau | 20 | 22 |
| 31 | Nidoqueen | 30 | 26 |
| 33 | Nidorino | 15 | 16 |
| 34 | Nidoking | 30 | 26 |
| 42 | Nosferalto | 20 | 22 |
| 44 | Ortide | 20 | 21 |
| 45 | Rafflesia | 30 | 31 |
| 47 | Parasect | 20 | 24 |
| 49 | Aéromite | 30 | 31 |
| 51 | Triopikeur | 25 | 26 |
| 51 | Triopikeur d'Alola | 25 | 26 |
| 55 | Akwakwak | 30 | 33 |
| 57 | Colossinge | 20 | 28 |
| 61 | Têtarte | 20 | 25 |
| 62 | Tartard | 30 | 35 |
| 64 | Kadabra | 15 | 16 |
| 65 | Alakazam | 35, 38 | 26 |
| 67 | Machopeur | 20 | 28 |
| 68 | Mackogneur | 35 | 38 |
| 71 | Empiflor | 30 | 31 |
| 73 | Tentacruel | 25 | 30 |
| 78 | Galopa | 30 | 40 |
| 78 | Galopa de Galar | 30 | 40 |
| 80 | Flagadoss | 30 | 37 |
| 85 | Dodrio | 25 | 31 |
| 87 | Lamantine | 30 | 34 |
| 89 | Grotadmorv | 30 | 38 |
| 89 | Grotadmorv d'Alola | 30 | 38 |
| 94 | Ectoplasma | 38 | 35 |
| 97 | Hypnomade | 25 | 26 |
| 99 | Krabboss | 25 | 28 |
| 105 | Ossatueur | 25 | 28 |
| 105 | Ossatueur d'Alola | 25 | 28 |
| 110 | Smogogo | 30 | 35 |
| 110 | Smogogo de Galar | 30 | 35 |
| 117 | Hypocéan | 15 | 32 |
| 119 | Poissoroy | 30 | 33 |
| 139 | Amonistar | 30 | 40 |
| 141 | Kabutops | 30 | 40 |
| 148 | Draco | 20 | 30 |
| 149 | Dracolosse | 40 | 55 |
| 153 | Macronium | 15 | 16 |
| 154 | Méganium | 30 | 32 |
| 156 | Feurisson | 15 | 14 |
| 157 | Typhlosion | 30 | 36 |
| 157 | Typhlosion de Hisui | 30 | 36 |
| 159 | Crocrodil | 15 | 18 |
| 168 | Migalos | 20 | 22 |
| 169 | Nostenfer | 30 | 32 |
| 171 | Lanturn | 25 | 27 |
| 182 | Joliflor | 30 | 31 |
| 184 | Azumarill | 20 | 18 |
| 186 | Tarpaud | 30 | 35 |
| 188 | Floravol | 15 | 18 |
| 189 | Jumpluff | 30 | 27 |
| 205 | Forretress | 30 | 31 |
| 210 | Granbull | 20 | 23 |
| 217 | Ursaring | 20 | 30 |
| 219 | Volcaropod | 30 | 38 |
| 221 | Cochignon | 20 | 33 |
| 229 | Démolosse | 25 | 24 |
| 230 | Hyporoi | 30 | 42 |
| 247 | Ymphect | 20 | 30 |
| 248 | Tyranocif | 40 | 55 |
| 253 | Massko | 15 | 16 |
| 254 | Jungko | 30 | 36 |
| 256 | Galifeu | 15 | 16 |
| 257 | Braségali | 30 | 36 |
| 259 | Flobio | 15 | 16 |
| 260 | Laggron | 30 | 36 |
| 262 | Grahyèna | 15 | 18 |
| 264 | Linéon | 15 | 20 |
| 264 | Linéon de Galar | 15 | 20 |
| 267 | Charmillon | 14 | 10 |
| 269 | Papinox | 14 | 10 |
| 271 | Lombre | 15 | 14 |
| 272 | Ludicolo | 25 | 24 |
| 274 | Pifeuil | 15 | 14 |
| 275 | Tengalice | 25 | 24 |
| 277 | Hélédelle | 20 | 22 |
| 284 | Maskadra | 20 | 22 |
| 288 | Vigoroth | 15 | 18 |
| 289 | Monaflèmit | 35 | 36 |
| 297 | Hariyama | 20 | 24 |
| 305 | Galegon | 30 | 32 |
| 306 | Galeking | 40 | 42 |
| 308 | Charmina | 30 | 37 |
| 310 | Élecsprint | 25 | 26 |
| 317 | Avaltout | 25 | 26 |
| 321 | Wailord | 30 | 40 |
| 323 | Camérupt | 30 | 33 |
| 326 | Groret | 30 | 32 |
| 329 | Vibraninf | 20 | 35 |
| 330 | Libégon | 35 | 45 |
| 332 | Cacturne | 30 | 32 |
| 334 | Altaria | 30 | 35 |
| 344 | Kaorine | 30 | 36 |
| 346 | Vacilys | 30 | 40 |
| 348 | Armaldo | 30 | 40 |
| 354 | Branette | 30 | 37 |
| 356 | Téraclope | 25 | 37 |
| 362 | Oniglali | 30 | 42 |
| 364 | Phogleur | 20 | 32 |
| 365 | Kaimorse | 35 | 44 |
| 372 | Drackhaus | 20 | 30 |
| 373 | Drattak | 40 | 50 |
| 388 | Boskara | 15 | 18 |
| 389 | Torterra | 30 | 32 |
| 394 | Prinplouf | 15 | 16 |
| 395 | Pingoléon | 30 | 36 |
| 397 | Étourvol | 15 | 14 |
| 398 | Étouraptor | 30 | 34 |
| 416 | Apireine | 20 | 21 |
| 419 | Mustéflott | 25 | 26 |
| 426 | Grodrive | 25 | 28 |
| 432 | Chaffreux | 20 | 38 |
| 435 | Moufflair | 30 | 34 |
| 437 | Archéodong | 30 | 33 |
| 444 | Carmache | 20 | 24 |
| 445 | Carchacrok | 40 | 48 |
| 450 | Hippodocus | 30 | 34 |
| 452 | Drascore | 30 | 40 |
| 454 | Coatox | 30 | 37 |
| 457 | Luminéon | 30 | 31 |
| 460 | Blizzaroi | 30 | 40 |
| 464 | Rhinastoc | 53 | 52 |
| 468 | Togekiss | 30 | 24 |
| 473 | Mammochon | 30 | 43 |
| 477 | Noctunoir | 40 | 47 |
| 496 | Lianaja | 15 | 17 |
| 497 | Majaspic | 30 | 36 |
| 499 | Grotichon | 15 | 17 |
| 500 | Roitiflam | 30 | 36 |
| 502 | Mateloutre | 15 | 17 |
| 503 | Clamiral | 30 | 36 |
| 503 | Clamiral de Hisui | 30 | 36 |
| 507 | Ponchien | 15 | 16 |
| 508 | Mastouffe | 30 | 32 |
| 520 | Colombeau | 15 | 21 |
| 521 | Déflaisan Femelle | 30 | 32 |
| 521 | Déflaisan Male | 30 | 32 |
| 523 | Zéblitz | 25 | 27 |
| 526 | Gigalith | 40 | 35 |
| 530 | Minotaupe | 30 | 31 |
| 533 | Ouvrifier | 20 | 25 |
| 536 | Batracné | 15 | 25 |
| 537 | Crapustule | 35 | 36 |
| 541 | Couverdure | 15 | 20 |
| 544 | Scobolide | 15 | 22 |
| 552 | Escroco | 25 | 29 |
| 555 | Darumacho | 30 | 35 |
| 558 | Crabaraque | 30 | 34 |
| 560 | Baggaïd | 35 | 39 |
| 563 | Tutankafer | 30 | 34 |
| 565 | Mégapagos | 30 | 37 |
| 567 | Aéroptéryx | 30 | 37 |
| 578 | Méios | 15 | 32 |
| 579 | Symbios | 35 | 41 |
| 583 | Sorboul | 20 | 35 |
| 584 | Sorbouboul | 35 | 47 |
| 593 | Moyade | 30 | 40 |
| 596 | Mygavolt | 30 | 36 |
| 598 | Noacier | 30 | 40 |
| 600 | Clic | 20 | 38 |
| 601 | Cliticlic | 35 | 49 |
| 603 | Lampéroie | 15 | 39 |
| 604 | Ohmassacre | 40 | 49 |
| 606 | Neitram | 30 | 42 |
| 608 | Mélancolux | 20 | 41 |
| 609 | Lugulabre | 35 | 51 |
| 611 | Incisache | 20 | 38 |
| 612 | Tranchodon | 40 | 48 |
| 614 | Polagriffe | 30 | 37 |
| 620 | Shaofouine | 30 | 50 |
| 623 | Golemastoc | 30 | 43 |
| 625 | Scalproie | 30 | 52 |
| 628 | Gueriaigle | 30 | 54 |
| 628 | Gueriaigle de Hisui | 30 | 54 |
| 630 | Vaututrice | 30 | 54 |
| 634 | Diamat | 20 | 50 |
| 635 | Trioxhydre | 40 | 64 |
| 637 | Pyrax | 30 | 59 |
| 651 | Boguérisse | 15 | 16 |
| 652 | Blindépique | 30 | 36 |
| 657 | Croâporal | 15 | 16 |
| 658 | Amphinobi | 30 | 36 |
| 662 | Braisillon | 15 | 17 |
| 663 | Talonflame | 30 | 35 |
| 665 | Pérégrain | 5 | 9 |
| 666 | Prismillon | 10 | 12 |
| 668 | Némélios | 25 | 35 |
| 670 | Floette | 15 | 19 |
| 671 | Florges | 30 | 29 |
| 673 | Chevroum | 30 | 32 |
| 675 | Pandarbare | 30 | 32 |
| 680 | Dimoclès | 25 | 35 |
| 681 | Exagide (Forme Assaut) | 40 | 45 |
| 681 | Exagide (Forme Parade) | 40 | 45 |
| 689 | Golgopathe | 30 | 39 |
| 691 | Kravarech | 30 | 48 |
| 693 | Gamblast | 30 | 37 |
| 697 | Rexillius | 30 | 39 |
| 699 | Dragmara | 30 | 39 |
| 705 | Colimucus | 20 | 40 |
| 705 | Colimucus de Hisui | 20 | 40 |
| 706 | Muplodocus | 40 | 50 |
| 706 | Muplodocus de Hisui | 40 | 50 |
| 713 | Séracrawl | 30 | 37 |
| 713 | Séracrawl de Hisui | 30 | 37 |
| 715 | Bruyverne | 25 | 48 |
| 729 | Otarlette | 15 | 17 |
| 730 | Oratoria | 30 | 34 |
| 732 | Piclairon | 15 | 14 |
| 733 | Bazoucan | 30 | 28 |
| 748 | Prédastérie | 30 | 38 |
| 752 | Tarenbulle | 20 | 22 |
| 754 | Floramantis | 30 | 34 |
| 756 | Lampignon | 20 | 24 |
| 758 | Malamandre | 30 | 33 |
| 760 | Chelours | 25 | 27 |
| 762 | Candine | 15 | 18 |
| 763 | Sucreine | 30 | 28 |
| 768 | Sarmuraï | 20 | 30 |
| 770 | Trépassable | 30 | 42 |
| 783 | Écaïd | 20 | 35 |
| 784 | Ékaïser | 40 | 45 |
| 790 | Cosmovum | 20 | 43 |
| 791 | Solgaleo | 40 | 53 |
| 792 | Lunala | 40 | 53 |
| 811 | Badabouin | 15 | 16 |
| 812 | Gorythmic | 30 | 35 |
| 814 | Lapyro | 15 | 16 |
| 815 | Pyrobut | 30 | 35 |
| 817 | Arrozard | 15 | 16 |
| 818 | Lézargus | 30 | 35 |
| 820 | Rongrigou | 25 | 24 |
| 828 | Roublenard | 15 | 18 |
| 832 | Moumouflon | 25 | 24 |
| 834 | Torgamord | 20 | 22 |
| 838 | Wagomine | 20 | 18 |
| 839 | Monthracite | 30 | 34 |
| 844 | Dunaconda | 30 | 36 |
| 847 | Hastacuda | 25 | 26 |
| 849 | Salarsen | 20 | 30 |
| 857 | Chapotus | 20 | 32 |
| 858 | Sorcilence | 40 | 42 |
| 860 | Fourbelin | 20 | 32 |
| 861 | Angoliath | 40 | 42 |
| 862 | Ixon | 30 | 35 |
| 864 | Corayôme | 30 | 38 |
| 866 | M. Glaquette | 30 | 42 |
| 879 | Pachyradjah | 30 | 34 |
| 886 | Dispareptil | 20 | 50 |
| 887 | Lanssorien | 40 | 60 |
| 901 | Ursaking | 35 | 40 |
| 901 | Ursaking Lune Vermeille | 35 | 40 |
| 913 | Canarbello | 15 | 16 |
| 914 | Palmaval | 30 | 36 |
| 920 | Gambex | 20 | 24 |
| 922 | Pohmotte | 15 | 18 |
| 923 | Pohmarmotte | 30 | 28 |
| 927 | Briochien | 25 | 26 |
| 929 | Olivado | 15 | 25 |
| 930 | Arboliva | 30 | 35 |
| 933 | Amassel | 15 | 24 |
| 934 | Gigansel | 30 | 38 |
| 945 | Tag-Tag | 25 | 28 |
| 956 | Cléopsytra | 30 | 35 |
| 958 | Forgella | 15 | 24 |
| 959 | Forgelina | 30 | 38 |
| 961 | Triopikeau | 25 | 26 |
| 964 | Superdofin (Forme Ordinaire) | 25, 35 | 38 |
| 966 | Vrombotor | 25 | 40 |
| 970 | Floréclat | 25, 30 | 35 |
| 972 | Tomberro | 25 | 30 |
| 979 | Courrousinge | 30 | 38 |
| 983 | Scalpereur | 52 | 62 |
| 998 | Glaivodo | 50 | 54 |
| 1019 | Pomdorochi | 40 | 30 |
| 26002 | Golgopathe de Teleta | 30 | 39 |
| 26004 | SPOILER04 de Teleta | 30 | 42 |
| 26007 | SPOILER07 de Teleta | 45 | 35 |
| 26015 | SPOILER15 de Teleta | 20 | 22 |
