# Lot `pe-arme-vivante` : Arme Vivante (23/12/2026)

Deux changements sur l'Aptitude **Arme Vivante** :

1. **Texte** : les Capacités choisies pour le Porteur sont « naturelle(s) ou technique(s) apprise(s) »
   (il disait « naturelle(s) »). Même texte dans `system.effect` et `flags.pe.i18n.fr.system.effect`.
2. **Règle `LivingWeapon`** ajoutée à `system.rules` (`expect: []` : rien n'est écrasé si l'Aptitude
   porte déjà d'autres règles, un conflit est signalé). La règle contient les données de l'Aptitude :
   `slots` (vide = selon le stade), `moves` (Capacités données, par emplacement) et `wielders` (Porteurs).
   Elle est vide dans le compendium ; chaque copie sur un Pokémon la remplit. Une copie sans la règle
   (créée avant ce lot) fonctionne comme si elle l'avait, et la reçoit à son premier changement.
   « Actualiser » garde les `moves`, `wielders` et `slots` de la copie.

Compare-and-set : un texte retouché dans Foundry depuis est signalé, pas écrasé.

La fenêtre de choix (3 emplacements Base / Qualité / Complexe) est dans le code :
`src/module/apps/living-weapon-form`, `src/module/actor/pokemon/living-weapon*.js`,
`src/module/rules/rule-element/living-weapon.js`.

À importer après `pe-sauts-ligne` et `pe-textes-langues` (Foundry fermé) :

    .\scripts\pack-tools\pack.ps1 import pe-arme-vivante
    .\scripts\pack-tools\pack.ps1 check all
