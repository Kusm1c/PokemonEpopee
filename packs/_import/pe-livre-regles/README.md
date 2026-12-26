# Lot `pe-livre-regles`

Le livre de règles de Pokémon Épopée : un journal de 30 pages, en français, dans le compendium **journals** (à côté du livre de PTR, qui n'est pas modifié).

    .\scripts\pack-tools\pack.ps1 import pe-livre-regles      (Foundry fermé)
    .\scripts\pack-tools\pack.ps1 check journals

`journals/livre.json` est **généré** : ne le modifiez pas à la main. Le texte est dans `docs/livre-de-regles/`.

    node scripts/livre/build.mjs      (après chaque changement d'un chapitre ou d'une règle du code)

Réimporter le lot remplace les pages du livre. Une page modifiée dans Foundry est donc perdue : passez par les fichiers.

Demande la version de `import-docs.mjs` livrée avec ce lot : l'ancienne refuse les journaux.
