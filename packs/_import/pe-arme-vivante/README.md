# Lot `pe-arme-vivante` : Arme Vivante, Capacités naturelles ou techniques apprises (23/12/2026)

Le texte de l'Aptitude **Arme Vivante** dit maintenant que les Capacités choisies pour le Porteur
sont des Capacités « naturelle(s) ou technique(s) apprise(s) » (il disait « naturelle(s) »).
Même texte dans `system.effect` et `flags.pe.i18n.fr.system.effect`. Compare-and-set : un texte retouché
dans Foundry depuis est signalé, pas écrasé.

La fenêtre de choix (3 emplacements Base / Qualité / Complexe) est dans le code :
`src/module/apps/living-weapon-form`, `src/module/actor/pokemon/living-weapon*.js`.

À importer après `pe-sauts-ligne` et `pe-textes-langues` (Foundry fermé) :

    .\scripts\pack-tools\pack.ps1 import pe-arme-vivante
    .\scripts\pack-tools\pack.ps1 check all
