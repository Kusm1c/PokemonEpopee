# Lot `pe-capacites-auto`

Automatisation de 302 Capacités avec les règles `MoveEffect`, `MoveVariant` et `MoveDamageBase` (voir `docs/guide-automatiser-une-capacite.md`). Demande le code du schéma 0.130.

Correctifs en compare-and-set sur `system.rules` : des règles modifiées dans Foundry depuis la lecture du pack sont signalées en conflit et laissées telles quelles.

Les copies déjà sur les acteurs sont mises à jour au lancement par `Migration130Moves`, si leurs règles n'ont pas été modifiées.
