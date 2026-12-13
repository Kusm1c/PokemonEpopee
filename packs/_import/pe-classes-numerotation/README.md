# Lot `pe-classes-numerotation` (13/12/2026)

Correctifs compare-and-set sur les classes de base déjà intégrées :

- `feats` : 35 Traits numérotés (« 01a - Sous les feux des projecteurs ») ; 7 Classes en
  emplacement gratuit, liste des Traits classée par condition de déblocage ;
- `moves` : 20 Capacités de Trait passées en type `Untyped`, avec leur Classe (`flags.pe.traitClass`).

Import, Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-classes-numerotation
```

Les personnages déjà créés sont mis à jour par la migration 0.122 au lancement du monde.
