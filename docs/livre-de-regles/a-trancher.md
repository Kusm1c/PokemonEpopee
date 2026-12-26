# À trancher

Ce que la rédaction du livre a fait remonter. Ce fichier est pour le MJ : il n'entre pas dans le journal de Foundry.

## Le texte et le code ne disent pas la même chose

| # | Sujet | Ce que dit le texte | Ce que fait le code | Ce que dit le livre |
| --- | --- | --- | --- | --- |
| 1 | **Lutte** | Base de Dégâts 8, puis −1 Loyauté et 5 Fragments de PV perdus | 1d20 + STAB, sans les défenses, et un contrecoup égal aux dégâts | le code |
| 2 | **Capture d'une cible brûlée, endormie…** | −15 à la difficulté pour un statut persistant, −8 pour un autre | toujours −8 : `pokeball.js` lit `condition.persistent`, qui n'existe pas | le texte (−15) |
| 3 | **Portée de lancer d'une Ball** | rang d'Athlétisme + 4 m | jamais vérifiée : `pokeball.js` lit `Throwing Range`, la clé est `throwingRange` | le texte |
| 4 | **Ball selon la vitesse de la cible** | un bonus si elle se déplace assez vite | toujours 0 : le code lit `Overland`, `Sky`…, les clés sont en minuscules | rien |
| 5 | **Dernière barre d'un Boss** | PTR reporte le surplus de dégâts sur la barre suivante | le surplus est perdu | le code |

Les points 2, 3 et 4 sont des bugs, faciles à corriger. Ils rendraient la capture plus facile sur une cible affaiblie, et bloqueraient les lancers trop lointains.

## Des règles qui manquent

| # | Sujet | Ce qui manque | Ce que dit le livre |
| --- | --- | --- | --- |
| 6 | **Vœu de Jirachi** | son effet n'est écrit nulle part | le MJ décide |
| 7 | **Loyauté** | comment elle monte et baisse, en dehors de la Copain Ball | le MJ décide |
| 8 | **Quêtes personnelles** | leur récompense | le MJ décide, un Moment d'Éclat est suggéré |
| 9 | **Garde et Réaction d'un Dresseur** | par quoi remplacer « 3 × Loyauté » | aucun bonus |
| 10 | **Guérison naturelle, mort** | pas de règle propre à l'Épopée | rien |
| 11 | **Statut reposé sur quelqu'un qui l'a déjà** | la règle n'est écrite nulle part | pas de deuxième exemplaire ; une intensité (Empoisonnement, Sommeil) augmente de 1, comme dans PTR |

## Des nombres restés à l'échelle de PTR

| # | Sujet | Aujourd'hui | Question |
| --- | --- | --- | --- |
| 12 | **MdS de Vitesse** | la courbe de PTR : +1 vaut environ +20 à 25 %, −1 vaut −15 % | la garder, ou passer aux dés comme le reste ? |
| 13 | **Murs Brouillard et Lévikinésie** | « +3 PRÉ » dans le texte | +15, à l'échelle du d100 ? |
| 14 | **DD de compétence de PTR** | aucune règle de conversion | le livre propose × 6 pour les DD et × 5 pour les bonus ; à valider |
| 15 | **Rappel** | 20 PV | un pourcentage ou des Fragments ? |
| 16 | **Traits de PTR** | beaucoup demandent encore des points d'action | les bannir, les convertir, ou au cas par cas ? |

## Des règles de PTR pas encore réécrites

Déplacement en diagonale et terrain difficile, manœuvres, montures, pêche, reproduction, fossiles, déroulement d'un Concours. Le livre reprend de PTR les règles de déplacement, avec la mention « Repris de PTR ». Il renvoie au livre de PTR pour les Concours et au compendium « Maneuvers » pour les manœuvres. Le reste n'y figure pas.

## Des coquilles à corriger à la source

- **Tackle** (`50Vtl0u0jPevwY4K`) s'affiche « Chargeur ». Le nom français est « Charge ».
- **Réaction** : « Un Un Dresseur peut faire une Garde librement, sans conditon de Loyauté » parle de Garde au lieu de Réaction. Elle dit aussi « Action de Capacité », le terme du lexique est « Action de Pokémon ».
- **Origines** (`src/module/origins/data.js`) : les libellés d'objets et de professions repris dans le livre sont corrigés. Les textes d'ambiance et de Traits ont encore des fautes (« utilises le meilleur résultat », « négocie en une », « où tu travaillait », « tout les matins »).
