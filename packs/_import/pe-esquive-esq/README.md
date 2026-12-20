# Lot `pe-esquive-esq`

Le terme du lexique est **« Esquive (ESQ) »**, pas « Évasion (ÉVA) » (employé par `pe-v3` et par
`pe-conflits-textes`). Ce lot remplace partout dans les compendiums :

| Avant | Après |
|---|---|
| `Évasion (ÉVA)` (textes de Capacités, Talents, Aptitudes, Traits, objets, Effets, Actions d'Esprit, Atouts) | `Esquive (ESQ)` |
| Effets génériques « Évasion +5 / -5 / +10 / -10 » (nom et traduction française) | « Esquive +5 / -5 / +10 / -10 » (slugs inchangés) |
| « Stat Booster (Évasion) », « Concentration (Évasion) » (traductions françaises) | « (Esquive) » |

| Pack | Documents | Champs |
|---|---|---|
| `abilities` | 22 | `system.effect` |
| `capabilities` | 5 | `system.effect` |
| `edges` | 1 | `system.effect` |
| `effects` | 25 | `system.effect`, `name`, `flags.pe.i18n.fr.name` |
| `feats` | 27 | `system.effect` |
| `items` | 11 | `system.effect`, `flags.pe.i18n.fr.name` |
| `moves` | 21 | `system.effect` |
| `spirit-actions` | 2 | `system.effect` |

124 correctifs en compare-and-set sur l'état des packs après l'import de `pe-conflits-textes` : un texte
modifié dans Foundry depuis est signalé, pas écrasé. Relancer est sans risque.

Ne change pas : la clé interne `esquive` (`system.secondaryStats.esquive`), les « évasions de PTR »
(`system.modifiers.evasion.*`), les textes anglais d'origine (« Evasion »), le mot courant « évasion »
des fiches d'espèces, le Talent « Esquive » (Choc Météore).

Les anciens lots (`pe-v3`, `pe-conflits-textes`…) gardent « Évasion (ÉVA) » dans leurs `set` : ils sont
historiques et ne se rejouent pas. Importer ce lot **après** eux.

Le même changement est fait dans le dépôt : `static/lang/fr.json` et `en.json` (abréviation `ESQ`),
`scripts/check-content.mjs` (le vérificateur signale désormais « Évasion (ÉVA) » et non « Esquive »),
`src/module/migration/data/rules-127.js` (texte écrit par la migration), commentaires de
`migration/d100.js` et `stats/secondary.js`, et les guides de `docs/`.

```powershell
.\scripts\pack-tools\pack.ps1 import pe-esquive-esq
.\scripts\pack-tools\pack.ps1 check all
```
