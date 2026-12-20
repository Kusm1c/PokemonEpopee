# Initiative et ordre du tour

Comment les Capacités, Talents, Traits et objets qui déplacent un combattant dans l'ordre du tour sont
automatisés (13/12/2026, schéma 0.125, lot `pe-initiative`).

**Règle retenue : quand la durée d'un effet n'est pas claire, il dure jusqu'à la fin du combat.**

---

## 1. Principe

L'Initiative reste celle de la fiche (Vitesse + modificateurs, +1000 pour un Dresseur) et se recalcule
toute seule. Un effet qui **déplace** quelqu'un ne l'écrase pas : il pose un **placement** sur le
combattant, que le tri lit par-dessus. Quand le placement s'arrête, l'Initiative d'origine revient.

| Placement | Effet | Utilisé par |
|---|---|---|
| Valeur | joue comme si son Initiative était X | À la Queue, Bash!, Coup bas, Speed Swap, Sous les feux, saisie du MJ |
| Juste après | joue juste après un autre combattant | Après Vous |
| En premier / en dernier | en tête ou en queue de manche | Quick Charge, Rocket, Mycelium Might |

Un effet qui **ajoute ou retire** des points (Vent Arrière, Dazzling…) passe par un Effet ou une règle
ordinaire sur `initiative`.

Si deux placements se superposent, le plus récent l'emporte ; le plus long revient quand le plus court
s'arrête. Stall joue toujours en dernier.

## 2. À la table

- **Joueur** : utiliser la Capacité (ou le Talent) depuis sa carte dans la discussion, après avoir ciblé.
  Le MJ doit être connecté.
- **Refus** : une action impossible (cible qui a déjà joué, pas de combat, mauvaise cible) affiche un
  message et ne dépense aucun usage.
- **MJ**, dans la case d'Initiative du suivi de combat : `12` fixe la valeur, `+5` / `-5` la déplacent,
  case vide pour revenir à la fiche. La valeur saisie tient jusqu'à la fin du combat.
- Chaque combattant déplacé porte une mention dans le suivi (ce qui l'a placé et jusqu'à quand), avec
  une croix pour la retirer (MJ).

## 3. Capacité par capacité

| Nom | Ce qui se passe | Durée |
|---|---|---|
| À la Queue | Initiative 0 ; refusé sur une cible qui a déjà joué | fin de la manche |
| Après Vous | la cible joue juste après vous (après le combattant en cours si vous avez déjà joué) ; refusé sur une cible qui a déjà joué | cette manche |
| Speed Swap | les deux Initiatives sont échangées, valeurs figées au moment de l'échange | fin du combat |
| Sous les feux des projecteurs | au début de votre tour : choix de la paire dans une fenêtre ; votre tour se termine si vous déplacez votre propre Initiative | fin du combat |
| Trick Room (Distorsion) | ordre inversé à partir de la manche suivante, pendant 5 manches | 5 manches |
| Tailwind (Vent Arrière) | Effet +5 sur les alliés présents dans le combat ; non cumulable | fin du combat |
| Bash! | sur 70+ (portée d'effet comprise), à l'application des dégâts : Initiative 0 pour un tour | le prochain tour de la cible |
| Coup bas (Dirty Trick) | la carte demande si le jet opposé est gagné, puis Initiative 0 pour un tour | le prochain tour de la cible |
| Quick Charge, Rocket | joue en premier ; possible tant que personne n'a terminé son tour | cette manche |
| Mycelium Might | joue en dernier | cette manche |
| Stall | toujours en dernier, automatique | permanent |
| Dazzling | Effet -10 sur la cible | fin du combat |
| Steadfast | Effet +5 en Initiative (le +1 MdS en Vitesse reste à la main) | fin du combat |
| Attention | l'Initiative ne peut pas être baissée involontairement (À la Queue, Bash!, échange défavorable, Dazzling, Glue Cap, Paralysie) | permanent |
| Pied Véloce | la Paralysie ne baisse pas l'Initiative | permanent |
| Surge Surfer | Initiative doublée sur un Champ Électrifié ou sous 50 % des PV | tant que la condition tient |
| Vanguard | +5 aux dégâts contre une cible plus lente qui n'a pas joué, automatique | permanent |
| Prise de Bec, Fishious Rend | +10 aux dégâts dans le même cas, automatique | permanent |
| Glue Cap | Effet -5 à poser sur la cible | fin du combat |
| Spritz Spray | Effet +5 en Initiative et Esquive (ESQ) +5 | 5 manches |
| Entrée Maîtrisée | rappel de Bluff au Dresseur quand son Pokémon change de place | — |

## 4. Arbitrages à confirmer

- Distorsion inverse **tout** l'ordre, Dresseurs compris (lecture littérale). Les placements « en
  premier », « en dernier » et « juste après » ne sont pas inversés.
- Le +5 de Steadfast ne se cumule pas.
- Bash! et Coup bas donnent « 0 » pour **un** tour encore à venir (cette manche, sinon la suivante). Le
  texte de PTR de la manœuvre dit « jusqu'à la fin de votre prochain tour ».
- Vent Arrière touche les alliés présents au moment de l'utilisation : un Pokémon envoyé ensuite ne l'a pas.

## 5. Laissé à la main

- Les Traits de Dresseur repris de PTR (Menace, Burst of Speed…).
- Le +1 MdS en Vitesse de Steadfast.
- L'interdiction des Capacités de Priorité et d'Interruption (Dazzling, Quick Charge, Rocket).

## 6. Côté code

| Pièce | Où |
|---|---|
| Placements, tri, Distorsion, Stall, Attention (sans Foundry) | `src/module/combat/turn-order.js` |
| Actions des objets, relais MJ par socket (`turn.run`) | `src/module/combat/turn-actions.js` |
| Tri du combat, choix du tour suivant | `src/module/combat/document.js` |
| Mention et saisie dans le suivi | `src/module/combat/tracker.js`, `static/templates/sidebar/combat-tracker/` |
| Migration des copies sur les acteurs | `migration/migrations/125-turn-order.js`, `migration/data/turn-order-125.js` |
| Tests | `node scripts/test-turn-order.mjs` |

- Placement : `combatant.flags.pe.turnOrder = [{mode, value | anchorId, from, until, stamp}]`
  (`until: null` = fin du combat).
- Distorsion : `combat.flags.pe.trickRoom = {from, until}`.
- Un objet déclare son action par `flags.pe.turnAction` : `quash`, `after-you`, `speed-swap`, `spotlight`,
  `zero-next` (seuil `flags.pe.turnThreshold`), `low-blow`, `trick-room`, `tailwind`, `round-first`,
  `round-last`, `effect-self`, `effect-targets` (ces deux-là posent `system.referenceEffect`).
- Option de jet `target:initiative:lower-unacted` : la cible a une Initiative inférieure et n'a pas joué.

## 7. Corrigé au passage

- Un Effet « jusqu'à la fin de la manche » ne s'arrêtait pas au changement de manche.
- Une fréquence écrite avec un tiret long (« Scene – Free Action ») était illimitée.

## 8. À vérifier dans Foundry

Rien n'a été essayé dans Foundry : les tests ne couvrent que le calcul de l'ordre, la migration et le lot.
À essayer en priorité, avec un MJ et un joueur connectés :

1. Après Vous lancé par un joueur, puis « tour suivant ».
2. Speed Swap et Sous les feux (le tour du Dresseur se termine-t-il ?).
3. Distorsion au passage de manche.
4. La saisie d'une Initiative dans le suivi, et la croix qui retire un placement.
5. Bash! : application des dégâts sur 70+.
