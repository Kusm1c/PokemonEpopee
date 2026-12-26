# Lot `pe-talents-auto`

Automatisation de 350 Talents (`abilities`), 17 Effets nécessaires (`effects`) et deux corrections d'Effets. Demande le code du schéma 0.131. Mode d'emploi : `docs/guide-automatiser-une-capacite.md` §5.

    .\scripts\pack-tools\pack.ps1 import pe-talents-auto      (Foundry fermé)

Correctifs en compare-and-set sur `system.rules` : des règles modifiées dans Foundry depuis le 24/12/2026 sont signalées en conflit et laissées telles quelles. **Aucun texte n'est traduit ni modifié.**

## Corrections d'Effets existants

- `Effect: Fur Coat` : 0,5 → 1 cran de résistance. Avec l'échelle ×0,5 de l'Épopée, 0,5 cran donnait ×0,71 au lieu de ×0,5. PTR 4.5.0 a fait la même correction.
- `Effet: Querelleur` : lève l'immunité aux Capacités **Normal** et Combat. L'Effet disait « Spectre » et Combat : les Capacités Normal restaient sans effet sur un Spectre.
- `Guts`, `Marvel Scale` : Engelure et Empoisonnement grave comptent aussi. `Matinal` : le +15 porte sur le jet de statut du Sommeil (la valeur était vide).

## Copies déjà sur les acteurs

`Migration131Talents` leur donne les nouvelles règles au lancement, si elles n'ont pas été modifiées, **sauf** la Capacité liée (`GrantItem`) et les choix (`ChoiceSet`), qui ne marchent qu'à la création : pour ceux-là, redéposer le Talent depuis le compendium.

## Lectures retenues, à valider

- « Tick » = 1/10 des PV max (deux Fragments), comme dans le lot `pe-capacites-auto`.
- Les textes encore au d20 suivent la conversion : « 16+ » → 75, « 18+ » → 85, « 19+ » → 90, « +2 Accuracy » → +10.
- Perforate : un cran de moins seulement si l'attaque est résistée.
- Protéen et Multitype : bouton « Utiliser », le Type se choisit **avant** l'attaque (sinon le STAB ne suit pas).
- Defy Death, Cruelty, Bully : l'Épopée n'a pas de Blessures. Defy Death rend un Tick par usage ; pour les deux autres, le reste est un rappel.
- Heavy Metal, Light Metal : statistiques de base seulement, la Classe de Poids n'est pas modifiée.
