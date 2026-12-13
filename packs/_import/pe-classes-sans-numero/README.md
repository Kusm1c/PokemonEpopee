# Lot `pe-classes-sans-numero` (13/12/2026)

Retire le « 00 - » du nom des 7 Classes ; seul le Trait sans prérequis garde ce numéro. À importer
après `pe-classes-numerotation`, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-classes-sans-numero
```

Les personnages déjà créés sont mis à jour par la migration 0.123 au lancement du monde.
