# pe-parole-humaine : « Parole humaine » devient une Aptitude (21/12/2026)

La Parole humaine n'est plus une Aptitude numérotée (`system.capabilities.humanSpeak`, 0/1) mais une
Aptitude « autre », comme Aspirant, Traqueur ou Sans Souffle : un objet `capability` listé dans
`system.capabilities.other` de l'espèce.

- `capabilities/parole-humaine.json` : l'Aptitude (`peParoleHumain01`, slug `parole-humaine`, FR / EN).
- `species/parole-humaine.patches.json` : l'ajoute à `system.capabilities.other` des 55 espèces qui avaient
  `humanSpeak: 1` (mythes de la création, psychiques et exauceurs de vœux, Kyurem, Diancie, Magearna).
  L'opération `add` n'ajoute rien si l'espèce a déjà l'Aptitude (même slug) : relancer l'import est sans risque.

Le lot `pe-aptitudes` ne pose plus `humanSpeak` (ses 55 opérations ont été retirées) ; une valeur `humanSpeak`
déjà stockée dans une espèce est ignorée par la fiche et par le calcul des Aptitudes du Pokémon.

Import (Foundry fermé), l'Aptitude avant les espèces :

    node scripts/check-content.mjs packs/_import/pe-parole-humaine
    .\scripts\pack-tools\pack.ps1 import pe-parole-humaine
    .\scripts\pack-tools\pack.ps1 check all

Les Pokémon déjà créés gardent la copie de l'espèce faite à leur création : « Actualiser » (macro MJ) ou
une nouvelle génération leur donne l'Aptitude.
