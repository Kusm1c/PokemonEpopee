# Lot `pe-baies-gouts`

Ajoute au texte (`system.effect`) de 67 Baies du pack `items` la ligne « Goûts : … », placée avant le
Tier. Le goût le plus fort est cité en premier ; à égalité : Épicé, Sec, Sucré, Amer, Acide.

Sources : valeurs de 4e génération (PokéAPI, `berry_flavors.csv`). Baies Roseli, Kee et Maranga (sans
valeurs dans PokéAPI) : tableaux de cuisine de Poképédia.

Correctifs en compare-and-set. Import, **Foundry fermé**, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-baies-gouts
```

Les copies de ces Baies déjà présentes sur des acteurs ne sont pas modifiées.
