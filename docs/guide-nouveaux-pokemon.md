# Guide : intégrer de nouveaux Pokémon

Méthode établie avec le lot `pe-teleta` (05/12/2026, 7 espèces). Voir aussi
`index-integration.md` (lots et import) et `guide-redaction-effets.md` (lexique, `_id`, slugs).

## 1. Avant d'écrire

1. Lire la fiche de l'espèce d'origine dans `pe.species` : stats, Talents, Aptitudes, movepool,
   taille, reproduction. C'est la base de travail.
2. Lire les documents de campagne : `Data Claude/Teleta_Variantes_Regionales.md`, les briefs de
   map et les hexagones qui citent l'espèce, y compris les **numéros déjà réservés**.
   Lire aussi l'**espèce locale du monde Foundry** si elle existe : elle sert alors de base.
3. Lister les **propriétés essentielles** de l'original à conserver (Capacité signature, Talent
   lié à une Capacité, Aptitude qui définit le corps). Ex. : Vicious exige Hone Claws ;
   Octazooka à l'évolution ; Water Compaction pour une mousse éponge ; Shell Smash.
4. **Conserver les Capacités peu répandues** de l'original (apprises par environ 40 espèces ou
   moins : Shore Up, Sand Tomb, Water Spout, Soak, Coud'Krâne…), même après un changement de type.
5. Garder un peu de l'ancien type en couverture, et en donner aux lignées qui n'en ont pas.
6. Vérifier que chaque Talent a de quoi servir : Mega Launcher ne booste que les Capacités avec le
   mot-clé Aura (Aura Sphere, Dark Pulse, Dragon Pulse…).

## 2. Identifiants

| Champ | Règle |
|---|---|
| `system.number` | Bloc **26001+** réservé à Teleta (variantes **et** nouvelles espèces). Pris : 26001-26007, 26014-26015. Réservés dans `Teleta_Variantes_Regionales.md` : 26008-26013. Prochain libre : **26016** |
| `system.form` | `""` |
| `system.slug` | `teleta-<numéro>` : ne trahit pas l'espèce et reste stable si le nom change |
| `_id` | 16 caractères alphanumériques aléatoires, **jamais modifiés ensuite** (les évolutions pointent dessus) |
| `system.source.value` | `PE` |
| `system.schema.version` | `0.119` |
| `folder` | `_id` du dossier « Teleta » (`packs/_import/pe-teleta/species/_folder-teleta.json`) |

On ne réutilise **pas** le numéro national d'origine : il s'afficherait dans le Pokédex et dans le
nom du sprite, ce qui révélerait l'espèce.

Plages déjà prises : 1-1025 et 1204 (officiels), 1500-1698 (Insurgence), 1987-1999 (PTR),
3001-3160 (Uranium), 3501-3729 (Sage).

## 3. Nommage anti-spoiler

- Espèce non découverte : `SPOILER<NN> de Teleta`, `NN` = deux derniers chiffres du numéro
  (26003 → `SPOILER03 de Teleta`). Vaut aussi pour les nouvelles espèces, pour brouiller les pistes.
- Espèce découverte : `<Nom français> de Teleta` (Opermine, Golgopathe).
- `system.dexentry` ne nomme jamais l'espèce d'origine ni les secrets d'un hex.
- Nom anglais (`flags.pe.i18n.en.name`) : `Teletan <nom anglais>` (Teletan Binacle) ou
  `Teletan SPOILER<NN>` ; les textes anglais emploient le nom anglais de l'espèce.
- Ce qu'un joueur voit d'une espèce qu'il n'a pas scannée (nom, textes, sprite…) se règle dans
  le menu monde « Fiches d'espèce non scannées » : par défaut, nom et descriptions attendent le scan.

**Révéler un nom** : renommer l'espèce dans le compendium sans toucher `_id`, `slug` ni numéro.
Attention :
- le Pokédex (commun à toute la table depuis le 20/12/2026, réglage monde `pe.pokedex`) est
  indexé sur le **nom** : une espèce « vue » ou « capturée » sous le nom SPOILER devra être
  recochée (clic droit dans le Pokédex) ;
- les Pokémon déjà créés dans un monde gardent leur copie de l'ancienne espèce et leur nom.

## 4. Remplir la fiche

| Bloc | Repères |
|---|---|
| `types` | En anglais : `Water`, `Grass`, `Ghost`, `Flying`… |
| `stats` | Échelle PTR (officiel ÷ 10). Variante : même total que l'original, réparti autrement. Évolution ajoutée : les stades existants ne changent pas, le nouveau gagne environ 4 à 6 points |
| `abilities` | `basic` / `advanced` / `high`, chaque entrée `{slug, uuid}` vers `Compendium.pe.abilities.Item.<id>`. Structure proche de l'original, cohérente sur la lignée |
| `capabilities` | `overland`, `swim`, `sky`, `levitate`, `burrow`, `highJump`, `longJump`, `power`, `naturewalk`, `other` (`{slug, uuid}`) |
| `moves` | `level` (`level` = entier ou `"Evo"`), `egg`, `tutor` (Capacités de Maîtrise, CT/CS comprises depuis le lot `pe-maitrise`) ; `machine` reste vide. Retirer ce qui venait de l'ancien type, remplacer au même palier |
| `evolutions` | **Tous** les stades de la lignée, y compris soi-même, recopiés sur chaque fiche : `{uuid, slug, level, other: {restrictions: []}}` |
| `size` | `sizeClass` : `Small`, `Medium`, `Large`, `Huge`, `Gigantic` |
| `breeding` | `hatchRate: -1` pour un stade évolué |
| `skills` | Partir de l'original ; `value` = nombre de dés, `modifier` = bonus (voir §5) |
| `habitats` | `Forest`, `Cave`, `Beach`, `Ocean`, `Marsh`, `Mountain`… |
| `img` | `/systems/pe/css/images/icons/dex_icon.png` |
| `dexentry` | Paragraphes séparés par une ligne vide, **350 caractères au plus** chacun |
| `snippet` | Résumé de **250 caractères au plus**, en français : types, habitats, comportement, régime, Capacité signature, taille. Affiché dans les info-bulles (Pokédex, liens) |
| `research` | Notes du site The World of Pokémon (`notes`, `diet`, `care`, `caution`, `behavior` {temperament, disposition, response, category}…) ; vide pour une espèce inventée, ou rédigé à la main dans le même format |
| `flags.pe.i18n` | **Français et anglais** (règle du 20/12/2026) : `fr` / `en` = `{ name, system: { dexentry, snippet, research: {...}, gameplay: { behavior } } }`. La fiche affiche la langue du client ; les champs stockés restent tels quels (voir `guide-redaction-effets.md` §5.1) |
| `gameplay` | `behavior` : comportement MJ en HTML (Cible, Instinct, Sans ses Capacités, Repli, Hors combat, Règle sauvage ; liens `@UUID` vers les Capacités, avec des replis « à défaut » si le Pokémon ne les a pas) ; `guaranteedMoves` : `[{slug, uuid}]`, la Capacité qu'un sauvage connaît forcément s'il peut l'apprendre |

Chaque Capacité, Talent et Aptitude doit exister dans son compendium.

Pour une espèce **Teleta**, rien du site The World of Pokémon : ses textes trahiraient l'espèce
d'origine. Ses textes (description, notes, alimentation, soins, précautions, comportement, notes
du MJ) s'écrivent en français et en anglais dans `scripts/twop/authored/teleta.json`, que lit
`build-species-lot.mjs`. Les notes du MJ (colonne Gameplay) peuvent nommer l'espèce d'origine ;
les autres textes jamais.

## 5. Compétences

Rangs : 1 Pitoyable, 2 Non entraîné, 3 Novice, 4 Adepte, 5 Expert, 6 Maître.

- Fixer les **18** Compétences, `dexterity` (Habileté, propre à Épopée) comprise.
- `modifier` : multiples de **5** (échelle D100), de 0 à 30. Jamais de négatif. Courant : 5 à 15 ;
  20 à 30 pour les cas hors normes. En reprenant une fiche PTR : modificateur × 5, négatif → 0.
  Le lot `pe-modificateurs` a converti tout le Pokédex.
- Habileté : 1 sans rien pour saisir ; 2 par défaut ; 3 mains, pinces, lianes ou tentacules ;
  4 manipulateur habile ; 5 virtuose (rare).
- Connaissances (`generalEd`, `medicineEd`, `occultEd`, `pokemonEd`, `techEd`) : 1 par défaut,
  2 s'il y a une raison, 3 (Novice) pour les notables, très rarement plus.
- Charme, Commandement, Ruse, Intimidation, Intuition, Survie : 2 par défaut, 1 à 5 selon le
  tempérament et le mode de vie ; 5 reste réservé aux cas hors normes.
- La passe sur tout le Pokédex est livrée dans le lot `pe-competences` (correctifs `_ops`, un par
  Compétence changée : `system.skills.<clé>`).

## 6. Sprite

- Source : `Marches du Temps du Rêve/Sprites/Teletan-<Nom>-export.png` (version `-export`).
- Destination : `static/images/sprites/<numéro>.webp`.
- Recadrage au carré autour du dessin, **sans redimensionnement**, WebP **sans perte** :

```python
from PIL import Image
im = Image.open(source).convert("RGBA")
x0, y0, x1, y1 = im.getchannel("A").getbbox()
side = max(x1 - x0, y1 - y0)
out = Image.new("RGBA", (side, side), (0, 0, 0, 0))
out.paste(im.crop((x0, y0, x1, y1)), ((side - (x1 - x0)) // 2, (side - (y1 - y0)) // 2))
out.save(destination, lossless=True, exact=True)
```

- Facultatifs : `<numéro>s.webp` (chromatique), `<numéro>f.webp` (femelle). Sans eux, le système
  reprend le sprite normal.
- Le chemin vient du réglage de dossier d'images (`systems/pe/static/images/sprites/`), nom par
  numéro.

## 7. Livraison

1. Un JSON par espèce dans `packs/_import/<lot>/species/` (`_key` = `!items!<_id>` ; dossier :
   `!folders!<_id>`).
2. `node scripts/check-content.mjs packs/_import/<lot>`
3. Fermer Foundry, puis `.\scripts\pack-tools\pack.ps1 import <lot>`. Un document de même clé est
   remplacé : un nouvel import écrase les retouches faites entre-temps dans Foundry. L'import
   compacte le pack et le vérifie : s'il signale un pack incohérent, ne pas commiter.
4. `.\scripts\pack-tools\pack.ps1 check all` (Foundry toujours fermé), puis
   `git add -A packs static/images/sprites`, version de `system.json` augmentée, commit, push.
   Jamais de commit de `packs/` avec Foundry ouvert : LevelDB y fusionne ses fichiers et le
   commit emporte des `.ldb` à moitié écrits (le hook `scripts/git-hooks/pre-commit` le refuse).

### Modifier une espèce existante

Pour retoucher une espèce officielle, ne pas la recopier : un correctif `_ops` (`path`, `expect`,
`set`) dans le lot, comme `packs/_import/pe-teleta/species/octillery.patches.json`.

### Évolutions à condition

`evolutions[].other.restrictions` est un texte libre. Le générateur de Pokémon ne comprend que
`Male` et `Female` : toute autre condition **n'empêche pas** la génération du stade évolué à partir
de son niveau.

Le mot-clé lié aux canons est `Aura` (celui de Mega Launcher) ; il n'existe pas de mot-clé « Canon ».

## 8. Vérification dans Foundry

1. Le dossier « Teleta » apparaît dans le compendium des espèces.
2. Glisser une espèce sur une scène : sprite, types, stats, Talents, Capacités.
3. Générer un Pokémon au-dessus du niveau d'évolution et vérifier la chaîne.
4. Ouvrir le Pokédex (commun) : aucun nom non voulu ; survol d'une espèce vue : nom, types, résumé.
