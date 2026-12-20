# Lot pe-noms : noms en français et en anglais

Généré le 2026-12-20 par `scripts/i18n/build-names-lot.mjs` à partir de
`scripts/i18n/names.json` (voir `scripts/i18n/README.md`). Ne pas éditer à la main : corriger la
table, puis relancer le générateur.

Chaque objet reçoit `flags.pe.i18n.fr.name` et `flags.pe.i18n.en.name` (seulement s'ils sont encore
absents) ; son nom stocké ne change pas. Foundry affiche le nom de la langue du client et trouve
l'objet par l'un ou l'autre dans les recherches (`src/module/system/content-i18n.js`).
`flags.pe.i18nMachine.names` liste les langues traduites automatiquement, à relire.

Import, Foundry fermé : `.\scripts\pack-tools\pack.ps1 import pe-noms`

| Pack | Objets | Dont traduction automatique |
|---|---|---|
| `species` | 1815 | 0 |
| `moves` | 1322 | 375 |
| `abilities` | 632 | 321 |
| `capabilities` | 167 | 143 |
| `items` | 854 | 346 |
| `feats` | 1366 | 1351 |
| `edges` | 85 | 81 |
| `poke-edges` | 38 | 38 |
| `effects` | 663 | 345 |
| `references` | 335 | 328 |
| `spirit-actions` | 34 | 34 |
