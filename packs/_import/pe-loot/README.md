# Lot `pe-loot`

Butin du `Catalogue_Loots.md` (§2.6) qui n'existait pas encore dans `items`, plus les trois autres
objets de valeur du même barreau, et les images des Joyaux et de la Carapace Mue.

## Contenu

**10 objets nouveaux** (`items/loot.json`), source « PE », schéma 0.127, sans règle (v1 : texte et
valeur de revente). `system.cost` reste vide : ce ne sont pas des objets de boutique.

| Objet | Rareté du catalogue | Revente | Sprite (`static/images/item_icons/`) |
|---|---|---|---|
| Cristal brut | R2 | 500 ₽ ou matériau d'Artificier | `raw crystal.webp` |
| Pépite | R3 | 5 000 ₽ | `nugget.webp` |
| Maxi Pépite | R4 | 20 000 ₽ | `big nugget.webp` |
| Perle | R3 | 1 000 ₽ | `pearl.webp` |
| Grande Perle | R4 | 4 000 ₽ | `big pearl.webp` |
| Perle Triple | hors catalogue | 10 000 ₽ | `pearl string.webp` |
| Poussière Étoile | R3 | 1 500 ₽ | `stardust.webp` |
| Morceau d'Étoile | R4 | 6 000 ₽ | `star piece.webp` |
| Morceau Comète | hors catalogue | 12 500 ₽ | `comet shard.webp` |
| Os Rare | hors catalogue | 2 500 ₽ | `rare bone.webp` |

Noms français et prix de revente : Poképédia (valeurs des jeux récents : Écarlate et Violet, Z-A,
Épée et Bouclier). **Le Cristal brut n'existe pas dans les jeux** : son nom vient du catalogue, sa
valeur (500 ₽) est une proposition, son sprite est le Téra-Éclat Normal.

**19 correctifs d'image** (`items/images.patches.json`, compare-and-set) : les 18 Joyaux (types)
passent de l'icône générique au sprite `<type> gem.webp` ; la Carapace Mue passe de
`shoal shell.webp` (c'était la Coquille Tréfonds) à `shed shell.webp`. Le Joyau générique (`type-gem`)
garde l'icône générique.

## Images

11 sprites de 160 × 160 px (lossless, fond transparent) tirés des icônes de sac d'Écarlate et
Violet sur Poképédia. Ils remplacent, sous le même nom, les anciennes versions de 80 px de
`nugget`, `big nugget`, `big pearl`, `pearl string`, `stardust`, `star piece`, `comet shard` et
`rare bone` ; `pearl`, `raw crystal` et `shed shell` sont nouveaux. Les sprites des Joyaux sont
inchangés (80 px, déjà meilleurs que ce que Poképédia propose, 64 px au mieux).

Chemins : `systems/pe/static/images/item_icons/…` (voir `util/asset-paths.js`).

## Import

Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-loot
```

Vérifié : `node scripts/check-content.mjs packs/_import/pe-loot/items --existing packs/_source/items`
→ 29 documents, 0 erreur, 0 avertissement. Non testé dans Foundry.

Le fichier `packs/_import/pe-balls-2/items/carapace-mue.json` porte maintenant la bonne image :
le relancer ne la remet plus sur la Coquille Tréfonds. Ce lot-ci reste sans effet sur lui (le
correctif signale un « conflit » inoffensif, la valeur est déjà la bonne).

Les copies déjà posées sur des fiches : macro « Actualiser les objets liés aux compendiums ».

## Pas inclus

- **Reliques** (Vieux Sou à Vieux Tortil, 1 000 à 300 000 ₽) : hors catalogue et hors échelle des prix de PE.
- **Champignon rituel** (R3) : lié à un lieu précis, à écrire avec le lieu.
- **Poussière de Rêve** : objet de l'histoire de la région Psy, pas du butin de catalogue.
