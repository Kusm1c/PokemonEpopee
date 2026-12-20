# pe-aptitudes : Intelligence et Parole humaine des espèces (20/12/2026)

Correctifs `_ops` sur le compendium `species` (1793 espèces, formes comprises) :

- `system.capabilities.intelligence` : 1 à 10, 1793 espèces. Source : « Pokedex PTA2.5.pdf » (1-7 étiré
  à 1-10), sinon valeur improvisée (modèle, légendaires, génération 9). Les formes reprennent la valeur
  de leur numéro de Pokédex. Terapagos (Forme Normale, numéro 1204 dans le pack) prend la valeur du 1024 ;
  Delta Lampent (1675) celle de Lampent.
- `system.capabilities.humanSpeak` : 1 pour 55 espèces (mythes de la création, psychiques et exauceurs de
  vœux, Kyurem, Diancie, Magearna).

Non touchés (Intelligence 6 par défaut) : les Évolitions de PTR (1987-1999) et les espèces de Teleta (26xxx).

Chaque opération porte `"expect": null` : elle ne s'applique que si le champ est encore absent, donc une
valeur déjà saisie dans Foundry n'est jamais écrasée (elle est signalée comme conflit). Relancer l'import est sans risque.

Import (Foundry fermé) :

    node scripts/check-content.mjs packs/_import/pe-aptitudes
    .\scripts\pack-tools\pack.ps1 import pe-aptitudes
    .\scripts\pack-tools\pack.ps1 check all

Les Pokémon déjà créés gardent la copie de l'espèce faite à leur création : « Actualiser » (macro MJ) ou
une nouvelle génération leur donne les valeurs.
