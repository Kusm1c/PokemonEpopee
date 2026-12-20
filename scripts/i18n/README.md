# Localisation du contenu : français et anglais

Règle du 20/12/2026 : **tout ce qu'un joueur voit dans Foundry existe en français et en anglais.**
Interface : `static/lang/fr.json` et `en.json`. Contenu des compendiums : ce dossier et les lots
`pe-noms` / `pe-recherche`.

## Comment c'est stocké et affiché

- Les champs stockés (`name`, `system.*`) gardent leur langue d'origine : slug, clé du Pokédex et
  liens en dépendent.
- Les deux langues vont dans `flags.pe.i18n.fr` et `flags.pe.i18n.en`, avec la forme du document :
  `{ "name": "Lance-Flammes", "system": { "dexentry": …, "research": { "notes": … } } }`. Un texte
  identique au champ stocké peut être omis.
- `flags.pe.i18nMachine` liste ce qui a été traduit automatiquement : `names` (langues du nom,
  lot `pe-noms`) et `texts` (chemins, lot `pe-recherche`, ex. `fr.system.research.notes`).
  Retirer une entrée une fois le texte relu.
- `src/module/system/content-i18n.js` affiche la langue du client (repli anglais), garde le suffixe
  d'une copie (« Lance-Flammes (Feu) »), renvoie une modification faite dans une fiche vers la
  langue affichée, localise les index de compendium (`entry.peBaseName` = nom stocké) et branche
  la recherche par l'autre nom sur la barre latérale (objets, compendiums), Quick Insert et le
  navigateur de compendiums.

## Fichiers

| Fichier | Rôle |
|---|---|
| `names.json` | Noms FR + EN de tous les objets des packs `species`, `moves`, `abilities`, `capabilities`, `items`, `feats`, `edges`, `poke-edges`, `effects`, `references`, `spirit-actions`. Une ligne par objet : `{ name, fr, en, machine, how }` (+ `categoryFr` / `categoryEn` pour une espèce officielle). **Corriger un nom ici**, puis relancer le lot. |
| `build-names-lot.mjs` | `names.json` → `packs/_import/pe-noms` |
| `../twop/build-species-lot.mjs` | Textes d'espèces FR + EN → `packs/_import/pe-recherche` |
| `../twop/authored/*.json` | Textes écrits pour Pokémon Épopée : espèces de Teleta (FR + EN, notes du MJ), légendaires (FR ; EN traduit, `machineEn`) |
| `packs/_source/twop/twop-fr.json` | Textes de The World of Pokémon traduits en français, par entrée (copie de travail, non versionnée) |
| `packs/_source/twop/species-dex-i18n.json` | Les autres descriptions d'espèces, dans les deux langues (copie de travail) |

## Comment la table a été faite (20/12/2026)

1. Noms officiels des jeux (PokéAPI : espèces, Capacités, Talents, objets, types, catégories).
2. Vocabulaire du système (`fr.json` / `en.json` : statuts, compétences, types) prioritaire.
3. Règles de forme : `TM82 - X` → `CT82 - <X>`, `Effect: X` → `Effet : <X>`, parenthèses et
   étiquettes (`[CR]`, `[Playtest]`) traduites à part, formes d'espèces (Méga, d'Alola, de Galar,
   de Hisui, de Paldea, de Teleta → Teletan), Delta.
4. Le reste : traduction automatique (modèles Helsinki-NLP opus-mt-tc-big en↔fr), marquée
   `machine`. Textes de The World of Pokémon : noms des espèces et Capacités remplacés par leur
   nom français avant traduction, « Trainer » → « Dresseur », pluriels des noms d'espèces retirés.

Relancer après une correction :

```powershell
node scripts/i18n/build-names-lot.mjs
node scripts/twop/build-species-lot.mjs --species packs/_source/species --moves packs/_source/moves
.\scripts\pack-tools\pack.ps1 import pe-noms
.\scripts\pack-tools\pack.ps1 import pe-recherche
```

Les correctifs n'écrivent que des champs encore absents (`expect: null`) : une fois un lot importé,
une correction se fait dans Foundry (fiche de l'objet, dans la langue voulue) ou par un nouveau lot
avec `expect` = valeur actuelle.

## À faire

- Relire les noms marqués `machine` (Traits, Atouts, Références surtout) et les textes de recherche
  traduits.
- Effets et descriptions des Capacités, Talents, Aptitudes, objets et Traits : encore dans leur
  langue d'origine (souvent l'anglais de PTR). Les traduire suit la même forme
  (`flags.pe.i18n.<langue>.system.effect`), en respectant le lexique de `docs/guide-redaction-effets.md`.
