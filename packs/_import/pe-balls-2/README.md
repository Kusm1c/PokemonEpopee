# Lot `pe-balls-2`

- 15 Poké Balls (spécialisées et utilitaires) : -15 par défaut comme une Basic Ball ; le bonus
  écrit remplace le -15 (même slug `ball-modifier`, ils ne s'additionnent pas). Super (+0) et
  Hyper (+15) inchangées.
- 7 Noigrumes : nom et texte français, quantités par Ball.
- Carapace Mue (nouvel objet, `flags.pe.useAction: "shed-shell"`) : utilisée depuis sa carte de
  chat, elle retire les Pièges, annonce le changement de Pokémon et se consomme.

Nécessite le code livré avec ce lot (`pokeball.js`, `item/base.js`, `statuses/shed-shell.js`).

Import, **Foundry fermé**, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-balls-2
```

Puis, en jeu, la macro « Actualiser les objets liés aux compendiums » met à jour les copies déjà
sur les fiches.
