# Lot `pe-terapagos`

L'Effet « Terapagos: Normal Forme » (`effects`, `3w7uQfBvzzxATXis`) portait une règle
`TemporarySpecies` vers `Compendium.pe.species.Item.uTLNgrPjP79HCmkW`, une espèce qui n'existe pas
dans le pack. Le correctif la repointe vers « Terapagos (Forme Normale) »
(`Compendium.pe.species.Item.6N4UOMctgbee5k3j`).

Compare-and-set sur `system.rules` : si l'Effet a été modifié depuis, l'import le signale sans l'écraser.

```powershell
.\scripts\pack-tools\pack.ps1 import pe-terapagos
```

À savoir : cette espèce porte le numéro 1204 dans le pack, alors que les deux autres formes de Terapagos
sont en 1024. Ce lot n'y touche pas (faute de frappe probable, à confirmer).
