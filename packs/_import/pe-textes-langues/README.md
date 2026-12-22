# Lot pe-textes-langues : chaque texte rangé dans sa langue (22/12/2026)

Comme pour les noms (`pe-noms`) et les fiches d'espèce : le texte stocké d'un objet (`system.effect`, `snippet`, `referenceEffect`,
`notes`, `trigger`) est détecté français ou anglais (langdetect + mots-outils) puis copié, sans toucher au champ stocké, dans
`flags.pe.i18n.<fr|en>.system.<champ>`, seulement s'il est encore absent. Foundry montre la langue du client, puis
l'anglais, puis le français (`languageChain`). Les copies ont leurs retours à la ligne en `<br>`.

Ignorés (langue non déterminée) : textes neutres (« -- », `@Embed[…]`, « +2 Atq CS », références d'UUID) et environ 70 textes ambigus.
Les textes de l'effet des 17 Aptitudes du lot `pe-sans-lutte` y sont déjà sans leurs phrases Lutte.

Espèces : `snippet` (stocké en français) → `fr.system.snippet` ; `dexentry` (stocké en anglais) → `en.system.dexentry`.

| Pack | Objets |
|---|---|
| abilities | 632 |
| capabilities | 146 |
| moves | 1169 |
| items | 625 |
| feats | 1366 |
| effects | 319 |
| edges | 85 |
| poke-edges | 38 |
| references | 335 |
| spirit-actions | 34 |
| species | 1788 |

Ce n'est PAS une traduction : un texte anglais reste anglais dans le bloc `en` ; l'autre langue reste à écrire (la fiche
et l'éditeur de texte ouvrent le bloc de la langue du client, un texte vide y reprend l'autre langue).

    .\scripts\pack-tools\pack.ps1 import pe-textes-langues      (Foundry fermé)
