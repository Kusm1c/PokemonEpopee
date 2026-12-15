# Lot `pe-balls-3`

Les 18 Poké Balls des Noigrumes passent en données (`system.ball`) : bonus, effet à la capture
et coût de craft se règlent dans l'onglet « Poké Ball » de la fiche. Les règles `FlatModifier`
qui portaient les bonus sont retirées (sinon chaque bonus serait proposé deux fois). Le texte
d'effet ne change pas.

Ajouts au passage : Copain Ball donne +5 Loyauté et Luxe Ball un Moment d'Éclat au Pokémon
capturé, au clic sur « appliquer la capture ».

À importer après `pe-balls-2`, **une seule fois** : `system.ball` est écrit sans comparaison, un
nouvel import écraserait les réglages faits depuis la fiche. **Foundry fermé**, depuis la racine
du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-balls-3
```

Puis, en jeu, la macro « Actualiser les objets liés aux compendiums » met à jour les copies déjà
sur les fiches.
