# Lot `pe-classes-base` (version 2)

Classes de base de Pokémon Épopée : 7 Classes et 35 Traits (`feats`), 20 Capacités de Trait
(`moves`), 12 Effets (`effects`), 23 Aptitudes Esthétique / Sensibilité (`capabilities`), avec
leurs dossiers. Plus :

- 7 marqueurs de suppression (`"_delete": true`) dans `effects` : les Effets N'abandonne pas !,
  Ferveur Exaltée et Esthétique (×5) de la version 1, remplacés par des règles d'équipe
  (`"scope": "party"`) sur les Traits et Aptitudes ;
- 1 correctif (`capabilities/Telepathe_….patch.json`) : description de l'Aptitude Télépathe
  alignée sur le Trait Toucher Mental.

Import, Foundry fermé, depuis la racine du dépôt (puis le lot `pe-d100`) :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-classes-base
.\scripts\pack-tools\pack.ps1 import pe-d100
```

Seuls ces documents sont ajoutés, remplacés, supprimés ou corrigés ; relancer est sans risque.
Après l'import, ces JSON ne sont plus la référence : les modifications se font dans Foundry (ou
via extract / compile). Les documents sont au schéma 0.116 (valeurs sur le d100).

Vérification : `node scripts/check-content.mjs packs/_import/pe-classes-base --existing packs/_source/<pack>`.
Détail des automatisations, arbitrages et anomalies : `docs/integration/classes-pe-base.md`.
