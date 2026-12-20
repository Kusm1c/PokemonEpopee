# Lot pe-recherche : notes de recherche, résumés, comportement MJ (FR + EN)

Généré le 2026-12-20 par `scripts/twop/build-species-lot.mjs` à partir de
`scripts/twop/crawl-twop.mjs` (The World of Pokémon, https://theworldofpokemon.com), des
traductions (`scripts/i18n/README.md`) et des textes écrits pour Pokémon Épopée
(`scripts/twop/authored/` : espèces de Teleta, légendaires).
Ne pas éditer à la main : relancer le générateur.

## Import

Foundry fermé :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-recherche
```

L'import compacte le pack et le vérifie (`check-pack.mjs`) avant de rendre la main :
s'il signale un problème, **ne pas commiter**. Relancer l'import est sans risque.

## Ce que chaque correctif fait (`species/<région>.patches.json`)

| Champ | Règle |
|---|---|
| `system.dexentry` | Correspondance exacte (même numéro, même forme ; Méga et formes régionales par leur propre page) : l'aperçu du site. Sinon le texte actuel. Toujours découpé en paragraphes de 350 caractères au plus. `expect` = texte lu : une retouche faite depuis dans Foundry est gardée (conflit signalé). |
| `system.research` | Notes de recherche, alimentation, soins, précautions, comportement (tempérament / disposition / réaction, de -2 à 2), nom scientifique, étymologie, « le saviez-vous ». Une forme reprend la page de sa famille. Légendaires sans notes sur le site et espèces de Teleta : textes écrits pour Pokémon Épopée. |
| `system.snippet` | 250 caractères au plus : types, habitats, comportement, régime, Capacité signature, taille. |
| `system.gameplay` | Comportement MJ (inspiré des BEHAVIOR de Wilderfeast) : cible, instinct, replis sans ses Capacités, seuil de fuite, hors combat, règle sauvage, notes du MJ (Teleta). Capacité garantie (`guaranteedMoves`). |
| `flags.pe.i18n.fr.system` / `flags.pe.i18n.en.system` | Les mêmes textes en français et en anglais ; la fiche affiche ceux de la langue du client (`src/module/system/content-i18n.js`). |
| `flags.pe.i18nMachine.texts` | Les textes traduits automatiquement, à relire (ex. `fr.system.research.notes`). |

Tous les champs sauf `dexentry` ne s'écrivent que s'ils sont encore absents (`expect: null`).
Les fangames n'ont que leur description existante, traduite, et un comportement par défaut.

## Chiffres

| | |
|---|---|
| Espèces | 1815 |
| Reliées au site (dont Delta : comportement seul) | 1382 |
| Correspondance exacte | 1139 |
| Descriptions remplacées par celle du site | 922 |
| Descriptions seulement aérées | 258 |
| Descriptions en français / en anglais | 1189 / 1189 |
| Notes de recherche du site | 1036 |
| Notes écrites pour Pokémon Épopée (Teleta, légendaires) | 175 |
| Comportement renseigné | 1388 |
| Comportement par défaut (à affiner) | 427 |
| Capacité garantie | 1814 |
| Espèces avec une traduction automatique à relire | 1202 |
| Plus long paragraphe | 350 caractères |
| Plus long résumé | 199 caractères |

Fichiers : `kanto`, `johto`, `hoenn`, `sinnoh`, `unova`, `kalos`, `alola`, `galar`, `hisui`, `paldea`, `fangames`, `teleta`.
