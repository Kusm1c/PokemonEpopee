# Lot `pe-poke-atouts`

Les Atouts Pokémon (objets `pokeedge`, pack `poke-edges`) s'appellent désormais **Poké-Atouts**.

Un correctif (compare-and-set), `poke-edges/poke-atouts.patches.json` :

| Document | Changement |
|---|---|
| Skill Improvement → **Amélioration de Compétence** | Nom, texte traduit, invite du choix « Compétence gagnant un rang », source `PE`, schéma 0.119. La condition de PTR (compétence au rang par défaut de l'espèce ou en dessous) est retirée. Les règles (choix de la compétence, +1 rang) restent celles d'avant. |

Import, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-poke-atouts
```

Un second import ne change rien. Les copies de Skill Improvement déjà posées sur des Pokémon ne sont pas modifiées : il faut les remplacer par celle du compendium.

## Limite par niveau (code, pas ce lot)

Un Pokémon a au plus **1 Poké-Atout tous les 10 niveaux** (0 avant le niveau 10, 1 au niveau 10, 2 au niveau 20…), hors Poké-Atouts d'origine « Pusher » : `system.tp.pep.max` dans `src/module/actor/pokemon/document.js`. La fiche du Pokémon affiche « Poké-Atouts (x/max) » et refuse, avec un avertissement, un Poké-Atout déposé au-delà de la limite (`_onDropItem`, `src/module/actor/pokemon/sheet.js`).
