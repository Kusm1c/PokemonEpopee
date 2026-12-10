# Lexique et guide de rédaction des effets mécaniques

Référence de rédaction pour les Traits, Classes, Capacités, Talents, Aptitudes et Effets de
Pokémon Épopée. Objectif : qu'un même mécanisme s'écrive toujours de la même façon, et que chaque
formulation corresponde à une automatisation connue (section 6).

Voir aussi : [guide-regles.md](guide-regles.md) (champs des règles) et
[guide-capacites.md](guide-capacites.md) (compendium Moves).

---

## 1. Structure d'un Trait

Un Trait (objet `feat`) se rédige en quatre parties :

| Partie | Champ Foundry | Règle |
|---|---|---|
| Nom | `name` | Casse de titre courte : « En avant ! », « Passage sûr ». Ponctuation finale conservée. |
| Prérequis | `system.prerequisites` | Une entrée par condition (voir 1.1). Vide si « Aucun ». |
| Effet mécanique | `system.effect` (HTML) | Paragraphes `<p>`, listes `<ul><li>`. Termes de la section 3. |
| Texte d'ambiance | fin de `system.effect` | `<blockquote><p><em>…</em></p></blockquote>`, **toujours en dernier**. |

Autres champs : `system.class` = nom exact de la Classe ; `system.source.value` = `PE` ;
`system.slug` = slug unique (section 5) ; `system.schema.version` = `0.120` (valeurs sur le d100,
Évasion (ÉVA) au lieu des évasions de PTR, voir 6.6 ; 0.116 reste valable pour un objet sans
évasion de PTR ni bonus de précision d20) ; `system.frequency` = `Static` pour un passif **et pour un Trait qui donne une
Capacité** (c'est la Capacité qui porte la fréquence et le compteur) ; sinon la fréquence au
format code (section 4), et le Trait porte lui-même son compteur.

### 1.1 Prérequis

Deux formes seulement :

- Nombre de Traits de la Classe : `1 Trait de "Topdresseur"`, `2 Traits de "Topdresseur"`
  (singulier pour 1, pluriel au-delà ; nom de Classe entre guillemets droits).
- Rang de compétence : `<Rang> <Compétence> ou <Compétence>`, ex. `Adepte Habileté ou Intimidation`.
  Rangs : Pitoyable, Non entraîné, Novice, Adepte, Expert, Maître.

### 1.2 Classe

Objet `feat` avec le mot-clé `Classe` (reconnu par le code, voir `PTU.Epopee.Keywords.class`).
Son `system.effect` contient : Archétype/Rôle, Compétences de Classe, Gameplay, puis la liste des
Traits. Son `system.slug` doit valoir exactement `sluggify(nom)` (accents conservés : `éleveur`,
`télépathe`) car un Trait est rattaché à sa Classe par `sluggify(system.class)`.

---

## 2. Typographie

- Effet mécanique au **vouvoiement** (« vous », « vos Pokémon ») ; le texte d'ambiance garde le
  tutoiement d'usage.

- Espace avant `: ; ! ?` (« Prérequis : », « En avant ! »).
- Fréquences sans espace : `3/jour`, `1/scène`, `1/tour` (jamais `3/jours`, `1/ scène`, `3 / jour`).
- Bonus signés et collés : `+20`, `-2`, `+1 MdS`.
- Distances en mètres entiers : `9 m`, `15 m` (le code ne lit pas les décimales d'une portée).
- Pourcentages : `10 %`.
- `Pokémon` est invariable (« vos Pokémon »). `Poké Ball` en deux mots. `K.O.` avec deux points.
- Une majuscule aux termes de jeu de la section 3 (Capacité, Talent, Aptitude, Trait, Action de
  Dresseur, Modification de Statistique…), pas aux mots courants.

---

## 3. Terminologie canonique

| Terme canonique | Variantes à proscrire | Côté code |
|---|---|---|
| Capacité | attaque (au sens objet), move | objet `move` |
| Talent | ability | objet `ability` |
| Aptitude | capability, capacité spéciale | objet `capability` |
| Trait | feature, talent de classe | objet `feat` |
| Atout | edge | objet `edge` |
| Poké-Atout | Atout Pokémon, Poké Edge | objet `pokeedge` (1 au maximum tous les 10 niveaux) |
| Action de Dresseur | action de dresseur, action | (non suivi par le code) |
| Action de Commandement | action de commandement | (non suivi) |
| Action de Déplacement | Action de Mouvement | (non suivi) |
| Action de Capacité / de Protection / de Réaction | — | (non suivi) |
| jet de précision | jet d'attaque, jet de PRE | domaine `attack-roll` |
| Précision (PRE) | PRE seule en début de phrase | `system.secondaryStats.precision` |
| Évasion (ÉVA) | Esquive, ESQ | `system.secondaryStats.esquive` (clé interne inchangée) |
| Modification de Statistique (MdS) | Combat Stage, Modificateur de Statistique, Modification de Stat | `system.stats.<stat>.stage` |
| taux de critique | plage de critique, crit range | `critRange`, en points de d100 (voir 6.6) |
| Coup Critique | crit, critique | issue `crit-hit` |
| PV, PV temporaires | PV Temporaire, PVs temporaires, points de vie temporaires | `system.tempHp` |
| Fragment de PV | 1/20ème de vos PV | 5 % des PV max, arrondi au supérieur |
| STAB | — | `@actor.system.stab` (= `5 + floor(niveau / 5)`) |
| Loyauté, Loyauté maximale | — | `system.loyalty.checked` / `system.loyalty.unlocked` |
| Moment d'Éclat | Moment de Brillance | `system.narrative.momentsOfBrilliance` |
| Entraînement | entrainement | fenêtre d'Entraînement (`pokemon/training.js`) |
| statistiques de base / principales | stats | `system.modifiers.baseStats.<stat>.mod` |
| Vitesse (statistique) | — | `system.stats.spd` |
| Initiative | — | `system.modifiers.initiative.mod` |
| concentrer (les efforts…) | recentrer, refocus | — |
| modes de déplacement | distances de déplacement | `system.modifiers.capabilities.all` |
| Vœu de Jirachi | voeu de Jirachi | `system.epopee.jirachiWish` |
| super efficace | — | — |

L'interface française (`static/lang/fr.json`) affiche « Évasion », « Moments d'Éclat » et
« Habileté » : les textes de règles emploient les mêmes termes.

### 3.1 Compétences (libellés `PTU.Skills`)

Volonté : Acrobaties, Athlétisme, Combat, Habileté, Discrétion, Survie.
Connaissance : Culture Générale, Médecine, Occulte, Culture Pokémon, Technologie, Perception.
Émotion : Charme, Commandement, Concentration, Ruse, Intimidation, Intuition.

« Acrobatie » s'écrit **Acrobaties** ; « Knowledge » s'écrit **Connaissance**.

### 3.2 Types, styles, statuts

- Types : Normal, Feu, Eau, Plante, Électrik, Glace, Combat, Poison, Sol, Vol, Psy, Insecte,
  Roche, Spectre, Dragon, Ténèbres, Acier, Fée.
- Styles de concours : Sang-Froid (Cool), Robustesse (Tough), Beauté (Beauty),
  Intelligence (Smart), Grâce (Cute).
- Statuts (noms des fiches, avec majuscule) : Amoureux, Brûlure, Confusion, Empoisonnement, Engelure,
  Paralysie, Peur, Rage, Répression, Sommeil. Pièges : Immobilisé, Sécrétion, Hurle-Temps, Danse Flammes,
  Vortex Magma, Chute Libre, Tourbi-Sable, Ère Glacière, Étreinte, Barrage, Ligotage, Claquoir, Siphon,
  Verrou Enchanté, Harcèlement. Manteaux : Tourniquet, Lance-Boue, Nuée de Poudre, Racines, Voile Aurore,
  Brume, Puissance, Clonage, Anneau Hydro. Dans une phrase, l'adjectif reste permis (« la cible est Brûlée »).
- Fiche d'un statut : effet permanent en premier paragraphe, puis « Résistances (jet de statut au début du
  tour) : » et une liste `<li><strong>Bandes (seuils) :</strong> effet</li>` (« Aucune, Faible, Moyenne (100-) »,
  « Forte (101-125) », « Très Forte, Complète (126+) »), puis immunités et purge au rappel. « 1/20ème de ses PV
  max » s'écrit « un Fragment de PV » ; « Combat Stage », « Modification de Statistique (MdS) ».

---

## 4. Fréquences et actions

| Texte | `system.frequency` | Suivi par le code |
|---|---|---|
| À volonté | `At-Will - Standard Action` | non (illimité) |
| 1/scène, 2/scène | `Scene - Standard Action`, `Scene x2 - Standard Action` | oui, recharge en fin de scène |
| 1/jour, 3/jour | `Daily - Standard Action`, `Daily x3 - Standard Action` | oui, recharge au repos |
| Un tour sur deux | `EOT - Standard Action` | oui |
| 1/tour | `1/tour` | oui : recharge au début du tour de l'acteur, en fin de combat et de scène |
| Passif | `Static` | — |

Le code lit ce qui précède le premier ` - ` (`usage/frequency.js`). Il comprend les jetons
anglais (`At-Will`, `Scene x2`, `Daily x3`, `EOT`) et français (`À volonté`, `Statique`,
`Scène x2`, `Journalier x3`, `3/jour`, `1/scène`, `1/tour`, `Un tour sur deux`). Les Capacités du
compendium gardent les jetons anglais ; le suffixe ` - Standard Action` est informatif (aucune
économie d'actions n'est suivie).

Les Traits ont un compteur (type `feat` suivi) : un Trait limité **sans** Capacité porte sa
fréquence, et l'icône de dé de la fiche décompte un usage puis l'envoie dans la discussion.
Un Trait qui donne une Capacité est `Static` : seule la Capacité décompte (« Capacité-compteur »
quand l'effet n'est pas automatisable).

## 5. Identifiants

- `_id` : 16 caractères alphanumériques aléatoires, unique dans tous les compendiums ;
  `_key` = `!items!<_id>` (`!folders!<_id>` pour un dossier).
- `system.slug` : `sluggify(nom)` (accents conservés, apostrophes supprimées :
  « Manipulation de l'Attention » → `manipulation-de-lattention`). En cas de collision avec un
  slug existant du même compendium, suffixe `-pe`.
- `flag` d'un ChoiceSet : camelCase ASCII (`sensibiliteElementaire`) ; les caractères accentués
  sont supprimés par le code (`#setDefaultFlag`).
- Nom d'un effet appliqué par un Trait : `Effet : <Nom>` (le code retire le préfixe « … : » pour
  l'étiquette des modificateurs). Son option de jet est `effect:<nom>` : les préfixes `effect-` et
  `effet-` sont retirés (`BaseEffectPTU.rollOptionSlug`).

---

## 6. Du texte à l'automatisation

### 6.1 Où s'applique une règle

Une règle s'applique à l'acteur qui porte l'objet, **sauf** si elle porte `"scope"` :

| `scope` | S'applique à |
|---|---|
| absent ou `"self"` | l'acteur qui porte l'objet |
| `"party"` | les Pokémon de l'équipe du Dresseur qui porte l'objet (pas au Dresseur, ni aux Pokémon en boîte) |
| `"self-and-party"` | le Dresseur et ses Pokémon |

Le Dresseur d'un Pokémon se lit dans cet ordre (`actor/pokemon/party.js`) : son dossier (« Party »
d'un dossier de Dresseur → ce Dresseur ; « Box » → aucun), puis `flags.pe.party`, puis le personnage
du seul joueur propriétaire. Changer le Pokémon de dossier ou de propriétaire suffit.

Chaque Pokémon reçoit une copie temporaire de l'objet du Dresseur réduite à ces règles
(`PTUPokemonActor#preparePartyRuleElements`) ; ses valeurs (`@actor…`, `{actor|…}`) se lisent sur
le Pokémon. Marche pour `FlatModifier`, `ActiveEffectLike`, `RollOption`, `EphemeralEffect` ;
**pas** pour `GrantItem`, `TempHP` ni `ChoiceSet` (rien n'est créé sur le Pokémon).

Un effet « pour vos Pokémon » s'écrit donc :

- passif permanent → règle `"scope": "party"` sur le Trait ou l'Aptitude du Dresseur ;
- action ponctuelle → Capacité du Dresseur + `ApplyEffect` (cible) ;
- don d'objets au Pokémon (Talents…) → Effet référencé par le Trait, à poser sur chaque Pokémon.

### 6.2 Correspondances

| Formulation | Automatisation |
|---|---|
| « +X à tous vos jets de <Compétence> » | `FlatModifier` `skill-<clé>`, permanent |
| « +X à vos jets de compétence » (sans condition) | `FlatModifier` `skill-check` (**jamais `all`**, voir 6.5) |
| « +X aux jets … liés à <situation> » | `FlatModifier` facultatif (6.3) |
| « +X au jet de précision » (bonus durable : Talent passif, objet, posture) | `FlatModifier` `attack-roll` (ou `melee-attack`, `ranged-attack`, `self-attack`), ou `ActiveEffectLike` `system.secondaryStats.precision.mod.mod` ; X en points de d100 |
| « +N MdS en Précision (PRE) / Évasion (ÉVA) » (Capacité, gain ponctuel d'un Talent, condition) | `ActiveEffectLike` `system.secondaryStats.precision.stage.mod` (ou `esquive.stage.mod`) = N : chaque MdS est un dé (6.6) |
| « +X à vos jets de dégâts » | `FlatModifier` `damage-roll` |
| « <Stat> divisée par 2 » | `ActiveEffectLike` `system.stats.<stat>.halved`, mode `add`, valeur 1 (chaque règle divise encore par 2) : la stat entière d'une attaque Puissante, le Fragment d'une Modérée et le Fragment de Vitesse se lisent sur la stat divisée |
| Effet d'un statut qui dépend du résultat de son jet (« subit -20 à tous ses jets de compétence » sur Aucune à Moyenne) | `FlatModifier` sur la fiche du statut, prédicat `status:<slug>:<bande>` (clés des bandes dans `statuses/definitions.js`, ex. `status:paralysis:stuck`) : actif du jet qui donne ce résultat jusqu'au suivant |
| « +X à vos jets de statut » (résistance aux statuts) | `FlatModifier` `status-check` ; un seul statut : `status-<slug>-check` (ex. `status-sleep-check`) ou prédicat `status:<slug>` ; Pièges / Manteaux : prédicat `status:kind:trap` / `status:kind:coat` |
| « +X à <statistique> » | `ActiveEffectLike` `system.stats.<stat>.mod.mod` |
| « +X à ses statistiques de base » | `ActiveEffectLike` `system.modifiers.baseStats.<stat>.mod` |
| « +X à tous vos modes de déplacement » | `ActiveEffectLike` `system.modifiers.capabilities.all` |
| « +X au taux de critique » | `ActiveEffectLike` `system.modifiers.critRange.mod` = X (points de d100) |
| « +X en Initiative » | `ActiveEffectLike` `system.modifiers.initiative.mod` |
| « +X en Évasion (ÉVA) » | `ActiveEffectLike` `system.secondaryStats.esquive.mod.mod` (les évasions de PTR ne sont pas lues) |
| « la difficulté des jets de précision contre lui augmente de X » | `FlatModifier` selector `evasion`, sur un Effet posé sur ce personnage |
| « … pour tous vos Pokémon » (passif) | règle avec `"scope": "party"` (6.1) |
| « ses Capacités EOT sont rechargées » | `ResetUses` `period: "eot"`, `itemTypes: ["move"]` (sur un Effet) |
| « +X selon le nombre de … » (valeur choisie au jet) | `FlatModifier` facultatif `"variable": true` (6.3) |
| « avec les attaques de style <S> » | prédicat `move:contest:<cool\|tough\|beauty\|smart\|cute>` |
| « jets liés au voyage » | prédicat `travel` (jet du Navigateur) |
| « +X aux Entraînements visant à <gain> » | `FlatModifier` selector `training-<type>-check` (`level`, `quest`, `move`, `hatch`, `class`), ou `training-check` pour tous ; `"scope": "party"` sur un Trait du Dresseur. Ex. Motivation Solaire (`training-quest-check`, coché d'office, label « … — Dresseur présent ? ») |
| « … une fois l'attaque résolue » (gagne un compteur, un Effet sur soi) | `ApplyEffect` `affects: "origin"`, selector `{item\|id}-resolved` : posé une fois par utilisation, après le jet de dégâts, ou après le jet de précision s'il ne touche personne ou si la Capacité n'inflige pas de dégâts ; jamais sur une relance. Ex. Atout |
| « sa Base de Dégâts augmente de +X par <compteur> » | `FlatModifier` sans slug, selector `<slug de la Capacité>-damage-base`, valeur X, **sur l'Effet compteur** : chaque exemplaire compte (Effet : Compteur d'Atout) |
| « gagne +1 MdS en <stat> » | `ActiveEffectLike` `system.stats.<stat>.stage.mod` |
| « gagne N PV temporaires » | `TempHP` (sur un Effet) |
| « Vous apprenez la Capacité X » | `GrantItem` vers `Compendium.pe.moves.Item.<id>`, `allowduplicate: false` |
| « Si vous l'avez déjà, doublez ses effets » | `GrantItem` `allowduplicate: true` ; règles de l'objet **sans** slug (chaque exemplaire compte) |
| « Acquérez l'Aptitude X d'un des N … » | `ChoiceSet` d'UUID d'Aptitudes + `GrantItem` `{item\|flags.pe.rulesSelections.<flag>}` |
| « Par une Action de Dresseur, … » / « N/jour, … » | Capacité dédiée (6.4) |
| « gagne le Talent X » (temporaire) | Effet portant `GrantItem` vers le Talent |
| « Si elle est utilisée comme Capacité de passage, … ; sinon … » (mode choisi au lancement) | `RollOption` `"toggleable": true`, `domain` `{item\|id}-attack`, `option` `move:mode:<mode>`, `label` « Utilisée en … » : case de la fenêtre du jet de précision ; les règles concernées testent l'option (`["move:mode:pass"]` ou `{"not": "move:mode:pass"}`). Ex. Frost Slash |

### 6.3 Modificateurs : facultatifs, cumul, valeur saisie

```json
{
  "key": "FlatModifier",
  "slug": "passage-sur",
  "label": "Passage sûr — jet lié au voyage ou à une activité ?",
  "selectors": ["skill-check"],
  "value": 20,
  "predicate": [{"or": ["travel", "manual"]}]
}
```

- **Facultatif** : un prédicat qui contient `manual` (aucune option de jet ne porte ce nom) amène
  le modificateur décoché dans la fenêtre de jet ; le joueur le coche. Il est toujours affiché,
  quel que soit `hideIfDisabled`. Combiné en `{"or": ["travel", "manual"]}`, il est coché d'office
  quand l'option `travel` est là et reste à cocher sinon.
- **Cumul** : deux modificateurs de même **slug explicite** ne s'additionnent pas : seul le
  meilleur compte, l'autre reste affiché grisé « non cumulable » (choix exclusifs : Calmant +10
  ou +20 ; STAB `epopee-stab`). **Sans slug**, chaque objet compte à part : deux exemplaires d'un
  Effet (deux « Ordre : Concentration ») ou d'une Aptitude s'additionnent. `"stackable": true` /
  `false` force l'un ou l'autre.
- Le `slug` accepte les valeurs injectées (`{item|flags.pe.rulesSelections.<flag>}-bonus`).
- **Valeur saisie** : `"variable": true` affiche un champ dans la ligne (« +??? », ou la `value`
  par défaut) ; saisir un nombre coche la ligne. Pour un bonus qui dépend de la situation
  (N'abandonne pas ! : +10 par échec).
- `label` : `<Trait> — <condition> ?`. Éviter « : » dans le label (le code coupe tout ce qui
  précède).

### 6.4 Capacité de Trait

| Champ | Valeur |
|---|---|
| `name` | Nom du Trait |
| `system.type` / `category` | `Normal` / `Status` |
| `system.ac` / `damageBase` | `0` / `--` ; `--` / `--` si la Capacité ne doit pas pouvoir rater (pas de jet de précision : bouton « Utiliser », ex. Calmant) |
| `system.frequency` | Section 4 (`Daily x3 - Standard Action`…) |
| `system.range` | `Self` si l'effet est sur soi ; sinon `Range 15` (portée standard d'une Capacité de Trait ou d'un ordre du Dresseur à un Pokémon ou un personnage), ou la portée du texte en mètres entiers |
| `system.keywords` | `Soutien` si la cible est alliée : un personnage qui n'est pas ennemi du lanceur n'oppose pas son Évasion (ÉVA), un `ac 0` ne rate pas |
| `system.rules` | `ApplyEffect` : `affects: "target"` + selector `{item\|id}-damage-received`, ou `affects: "origin"` + `{item\|id}-damage-dealt` pour soi |
| `system.referenceEffect` | UUID de l'Effet appliqué (affichage ; le code ne l'applique pas une seconde fois) |
| `system.source.value` | `PE` |
| `system.schema.version` | `0.120` |

Le Trait donne la Capacité par `GrantItem` (`allowduplicate: false`) ; son nom n'est pas suffixé
quand la Capacité porte déjà le nom du Trait.

### 6.5 Pièges connus

- Portée d'une Capacité qui fait un jet : seul le premier entier de `range` est lu (`Field` → 1 m).
  Toujours un entier.
- `GrantItem` : la clé du schéma est `allowduplicate` (minuscules) ; `allowDuplicate` est lu aussi
  depuis le schéma 0.117 (la minuscule l'emporte si les deux sont là). Écrire la minuscule.
- `GrantItem` renomme l'objet donné en `<Nom> [<Nom du Trait>]`, sauf s'il porte déjà ce nom.
- Un `ChoiceSet` posé sur un Effet que le joueur applique à un personnage qu'il ne possède pas
  s'affiche chez le MJ (c'est son client qui crée l'Effet, par le relais MJ).
- Une règle `"scope": "party"` n'arrive aux Pokémon qu'une fois le monde prêt ; elle est rafraîchie
  quand les objets du Dresseur changent, quand le Pokémon change de dossier, de propriétaire ou de
  drapeaux, quand un dossier « Party » / « Box » est renommé ou déplacé, et quand un joueur change
  de personnage (tokens non liés compris).
- Une CA vide (`""`) vaut « pas de jet de précision », comme `--` (avant 0.117, elle valait CA 0).

### 6.6 Valeurs calculées et échelle d100

| Notion | Valeur à écrire |
|---|---|
| STAB de l'acteur | `@actor.system.stab` |
| Loyauté | `@actor.system.loyalty.checked` |
| Loyauté au maximum | prédicat `{"gte": ["{actor\|system.loyalty.checked}", "{actor\|system.loyalty.unlocked}"]}` |
| Fragment de PV | `ceil(@actor.system.health.total / 20)` |
| Somme des MdS (positives et négatives) | `abs(@actor.system.stats.atk.stage.total) + …` (atk, def, spatk, spdef, spd, puis `secondaryStats.precision` et `esquive`) |
| Taux de critique +10 (critique sur 85+) | `critRange` +10 |
| Effet « sur 85+ » d'une Capacité | `ApplyEffect` `range: 85` (seuil comparé au d100 + portée d'effet) |
| Portée d'effet +5 | `effectRange` +5 |
| Choix d'un ChoiceSet | `{item\|flags.pe.rulesSelections.<flag>}` |

Depuis le schéma 0.116, tout est en points de d100 : un seuil d20 `t` s'écrit `5t - 5`, un bonus
d20 `b` s'écrit `5b` (Migration116, `migration/d100.js`). Le texte suit la règle : « on 18+ » →
« sur 85+ », « Critical Hit on 17+ » → « Coup Critique sur 80+ ».

Depuis le schéma 0.117, les évasions de PTR (`system.modifiers.evasion.physical / special / speed`)
ne s'écrivent plus : le jet de précision ne lit que l'Évasion (ÉVA). « +1 Evasion » de PTR s'écrit
`system.secondaryStats.esquive.mod.mod` +5 ; un effet qui touchait plusieurs évasions garde la plus
haute de ses valeurs (Migration117, `convertItemEvasionToEsquive`). Le vérificateur signale tout
chemin `system.modifiers.evasion.*`.

Les MdS de Précision (PRE) et d'Évasion (ÉVA) ne s'ajoutent pas à la statistique : chacune est un
dé, comme les MdS des autres statistiques (1d4 jusqu'au niveau 20, 1d6 jusqu'au 40, 1d8 jusqu'au
60, 1d10 jusqu'au 80, 1d12 au-delà), selon le niveau de celui qui les porte. Celles de Précision
s'ajoutent au jet de précision (« 1d100 + 2d4 + 15 »), celles d'Évasion à sa difficulté. Le lancer
de Poké Ball se résout de même : Précision (PRE) et ses dés contre CA 15 + Évasion (ÉVA) de la cible.
Le « +1 Accuracy » de PTR est une MdS de Précision quand une Capacité ou un gain ponctuel le
donne ; un bonus durable s'écrit ×5 sur la statistique (Migration118 pour les copies des acteurs).
`system.modifiers.acBonus` ne s'écrit plus.

### 6.7 Durées des Effets

| Texte | `system.duration` |
|---|---|
| jusqu'à la fin de la manche | `{value: 1, unit: "rounds", expiry: "round-end"}` |
| jusqu'à la fin du tour | `{value: 1, unit: "rounds", expiry: "turn-end"}` |
| pendant la scène / la rencontre | `{value: 0, unit: "encounter"}` |
| 10 minutes | `{value: 10, unit: "minutes"}` (expire avec le temps du monde) |
| permanent, « tant que » | `{value: -1, unit: "unlimited"}` (retrait manuel) |

---

## 7. Liste de vérification

1. Nom, ambiance, prérequis et effet séparés ; ambiance en dernier, en italique dans un `blockquote`.
2. Prérequis au format 1.1.
3. Termes et typographie conformes aux sections 2 et 3 (« Évasion (ÉVA) », jamais « Esquive »).
4. Chaque Capacité, Talent, Aptitude cité existe dans son compendium sous ce nom ; sinon le
   signaler (souvent : pas encore traduit).
5. Chaque fréquence limitée est portée par la Capacité du Trait, ou par le Trait s'il n'en a pas.
6. Chaque bonus situationnel est un modificateur facultatif (6.3) ; chaque bonus permanent est
   inconditionnel.
7. Tout effet « sur vos Pokémon » passe par `"scope": "party"` ou un Effet (6.1).
8. Valeurs sur le d100 (6.6), Évasion (ÉVA) et pas d'évasion de PTR, MdS de Précision pour une Capacité, `schema.version` 0.120.
9. `_id` et `slug` uniques ; `source` = `PE` ; portée `Range 15` par défaut.
