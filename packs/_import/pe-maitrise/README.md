# Lot pe-maitrise : CT/CS fusionnées dans les Capacités de Maîtrise

Généré le 2026-12-20 par `scripts/species/build-mastery-lot.mjs`. Ne pas éditer à la main.

Pour chaque espèce qui a une liste CT/CS (`system.moves.machine`), ses Capacités sont ajoutées à
la fin de ses Capacités de Maîtrise (`system.moves.tutor`), sans doublon (même uuid, ou même
slug, `-n` des Capacités naturelles ignoré), puis la liste CT/CS est vidée. Les deux listes sont
comparées avant écriture : une liste modifiée entre-temps dans Foundry est gardée (conflit).

Import, Foundry fermé : `.\scripts\pack-tools\pack.ps1 import pe-maitrise`

| | |
|---|---|
| Espèces modifiées | 1765 |
| Capacités ajoutées aux Capacités de Maîtrise | 60069 |
