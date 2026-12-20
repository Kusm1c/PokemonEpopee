# Intégration des Classes de base PE (lot `pe-classes-base`, version 2)

Source : `PE - Classes - Classes de Base.csv` (7 Classes, 35 Traits), puis les arbitrages du
29/11/2026. La version 2 remplace la première : mêmes `_id`, textes et règles revus, scripts
du système corrigés et étendus, passage complet des données au d100 (lot `pe-d100`).
Version 3 (30/11/2026) : Esquive (ESQ) à la place des évasions de PTR, textes passés au d100,
règles fausses, Réaction Imprévisible, Calmant, `allowDuplicate`, règles d'équipe (lot `pe-v3`, §9) ;
puis MdS de Précision / Esquive en dés, bonus de précision, chat (§10) ; enfin lancer de Poké Ball,
Frost Slash, Lame d'Air (§11).

## 1. Livraison et import

### 1.1 Trois lots

| Lot | Contenu |
|---|---|
| `packs/_import/pe-classes-base` | 7 Classes + 35 Traits (`feats`), 20 Capacités de Trait (`moves`), 12 Effets (`effects`), 23 Aptitudes (`capabilities`), leurs dossiers ; 7 marqueurs de suppression (Effets remplacés par les règles d'équipe) ; 1 correctif de l'Aptitude Télépathe |
| `packs/_import/pe-d100` | 841 correctifs champ par champ (un fichier `d100.patches.json` par pack) dans `moves` (801), `effects` (22), `maneuvers` (10), `abilities` (4), `items` (3), `edges` (1) : passage au d100 (§5), source « PE » des 3 Capacités communes, Ordre : Résilience |
| `packs/_import/pe-v3` | 345 correctifs (un fichier `v3.patches.json` par pack) : Esquive (ESQ), textes au d100, règles fausses, Traits (§9), bonus de précision (§10), Frost Slash et Lame d'Air (§11) |

**Importer** (Foundry fermé, depuis la racine du dépôt) :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-classes-base
.\scripts\pack-tools\pack.ps1 import pe-d100
.\scripts\pack-tools\pack.ps1 import pe-v3
```

Les deux premiers sont déjà importés sur le poste : seul `pe-v3` reste à importer.

`import` sait maintenant faire trois choses (`scripts/pack-tools/import-docs.mjs`) :

- un document complet est créé ou remplacé (comme avant) ;
- un **marqueur** `{"_delete": true}` supprime le document s'il est là ;
- un **correctif** `{"_ops": [{"path", "expect", "set"}]}` ne change que les champs listés, et
  seulement s'ils valent encore `expect` : un champ modifié dans Foundry depuis est signalé
  « conflit » et laissé tel quel ;
- un fichier peut contenir un tableau de documents.

Relancer un import est sans risque : vérifié sur une copie des packs du poste, premier passage
116 + 841 documents traités, 0 conflit ; second passage 0 correctif appliqué.

### 1.2 Migration des mondes

Le schéma passe à **0.116** (`MigrationRunner.LATEST_SCHEMA_VERSION`). Au prochain lancement
d'un monde, le MJ déclenche automatiquement `Migration116D100` : les objets des acteurs (Capacités,
Effets, Traits…) et le taux de critique / la portée d'effet saisis sur les fiches passent au d100.
Les objets déjà en 0.116 (copiés depuis les compendiums mis à jour) sont ignorés, rien n'est
converti deux fois. **Sauvegarder le monde avant.** La migration se relance depuis le résumé de
migration (plage 0.115 → 0.116).

Version 3 : schéma **0.119**. `Migration117Esquive` (§9.1) convertit les évasions de PTR des objets
des acteurs et celles saisies sur les fiches ; `Migration118Accuracy` (§10.2) leurs bonus de
précision ; `Migration119Rules` (§11.2) donne ses règles à Frost Slash.

### 1.3 Vérifications faites

- `node scripts/test-*.mjs` : 14 suites, dont 2 nouvelles (`test-d100.mjs`,
  `test-modifier-stacking.mjs`) et des cas ajoutés à `test-usage.mjs` et `test-combat-math.mjs`.
- `node scripts/check-content.mjs packs/_import/pe-classes-base --existing <packs>` : 0 erreur,
  0 avertissement.
- Import simulé des deux lots sur une copie des packs, extraction, contrôle : plus aucune valeur
  d20 dans un document non marqué 0.116.
- Non testé dans Foundry : l'interface (fenêtre de jet, fiche, relais MJ) n'a pas pu être lancée
  depuis l'espace de travail. Le §8 liste ce qu'il faut regarder en premier.

## 2. Arbitrages appliqués

| Point | Traitement |
|---|---|
| Télékinésie (`8SwtCsUUCbHbGWo6`, slug `kinesis`) | Confirmée, inchangée |
| Académie du Combat | Le Trait s'appelle bien « Nature Combattante » |
| Réaction Imprévisible | Deux Capacités : « Réaction Imprévisible » (vous êtes visé : PV temporaires) et « Réaction Imprévisible (autre cible) » : Effet sur le personnage visé, **difficulté** du jet de précision +2 par MdS retirée (selector `evasion`, valeur choisie à l'application) |
| Conseils Critiques | +10 = critique sur 85+ ; l'Effet porte maintenant `critRange` +10 (échelle d100, §5) |
| Condition de Victoire | Remplacé par « À toi de jouer ! » |
| refocus | « concentrer » (texte d'ambiance de Conseils Critiques) ; ajouté au lexique et au vérificateur |
| Puissance Autoritaire | Table des 8 jauges dans le Trait et la Capacité : 1 PV, 2 Attaque, 3 Défense, 4 Attaque Spéciale, 5 Défense Spéciale, 6 Vitesse, 7 Précision (PRE), 8 Esquive (ESQ) |
| Tiens-toi prêt ! | +10 en Initiative (`system.modifiers.initiative.mod`) au lieu de la Vitesse |
| Nature Combattante | Slug `nature-combattante` : se cumule avec le STAB de type (`epopee-stab`) ; valeur `@actor.system.stab` |
| Se préparer au pire | « en ignorant leurs limites de portée » retiré |
| Motivation Solaire | « un autre de vos Pokémon, celui que vous venez d'entraîner pouvant aussi en bénéficier » ; jet supplémentaire pour **créer une Quête Personnelle** (§12.6) ; +20 et rappel automatiques (§3) |
| Sous les feux des projecteurs | « Si vous déplacez ainsi votre propre initiative alors que c'est votre tour, celui-ci prend fin. » |
| Suggestion | « tant que vous êtes conscient **et** à X m ou moins » |
| Toucher Mental | Description de l'Aptitude Télépathe alignée sur celle du Trait (canal mental, pensées simples, jet de Concentration) ; le Trait dit « un Pokémon ou un Dresseur » |
| `fr.json` | `SKILL.dexterity` = « Habileté » ; « Moments d'Éclat » (fiche et Entraînement) ; « Esquive » conservé |
| Lecture de combat | 9 m (`Range 9`) |
| Portées | `Range 15` pour toute Capacité de Trait visant un Pokémon ou un personnage (En avant !, Tiens-toi prêt !, À toi de jouer !, Exercice Fougueux, Calmant, Conseils Critiques, Coup Parfait, Réaction Imprévisible (autre cible), Suggestion) ; les Ordres l'avaient déjà |
| Seuils `ApplyEffect`, CA 1 à 9 | Convertis en `5t - 5` (§5) |
| Calmant | Effet remplacé par le texte fourni ; plus de limite 1/tour ni de jet DD 50 |
| Esquive (ESQ) | Terme du lexique : la version 3 employait « Évasion (ÉVA) », remplacé le 20/12/2026 par le lot `pe-esquive-esq` |
| Fréquence des Traits | `Static` pour tout Trait qui donne une Capacité : c'est la Capacité qui décompte |
| Source « PE » | Aussi sur Lutte, Réaction et Garde (lot `pe-d100`) |

## 3. Récapitulatif des automatisations

« Capacité-compteur » : Capacité de Trait dont l'effet reste narratif, mais qui porte le compteur
d'usages. Toutes les Capacités de Trait : `Status`, `ac 0`, `- Standard Action`, schéma 0.116,
données par le Trait (`GrantItem`) ; mot-clé `Soutien` quand elles visent un allié.

| Classe | Trait | Automatisé | Reste à la main |
|---|---|---|---|
| Topdresseur | En avant ! | Capacité « En avant ! » → Effet : choix du déclencheur (×1 / ×2), PV temporaires = STAB du Pokémon × choix, recharge des Capacités EOT (règle ResetUses) | Déclenchement (passif traité par une Capacité) |
| Topdresseur | Finis-le ! | Option de jet « trainer:finis-le » sur les Pokémon de l'équipe (portée « party ») : message au Dresseur quand une cible passe à 10 % de ses PV ou moins (message/damage.js) | Mise K.O. / passage à 1 PV |
| Topdresseur | N'abandonne pas ! | Modificateur facultatif à valeur saisie sur le jet de précision des Pokémon de l'équipe (portée « party », +10 par défaut, à porter à +20, +30… selon le nombre d'échecs) | Suivi du nombre d'échecs contre la même cible |
| Topdresseur | Tiens-toi prêt ! | Capacité « Tiens-toi prêt ! » → Effet (+10 Initiative, +2 déplacements) | Désignation de la cible prioritaire<br>Fin de l'effet si la condition n'est plus remplie |
| Topdresseur | À toi de jouer ! | Capacité « À toi de jouer ! » (1/scène) → Effet donnant Cérébro-Force et Filtre | — |
| Éleveur | Exercice Fougueux | Capacité « Exercice Fougueux » (3/jour) → Effet : modificateurs facultatifs = Loyauté du Pokémon (compétence et précision) | Bonus déclaré avant le jet (le texte permet de l'ajouter au résultat) |
| Éleveur | Ardeur du travail | Effets Pokémon référencés avec choix (statistique +2 / compétence +1 rang) | Pose d'un Effet par Moment d'Éclat (aucun déclencheur sur la création d'un Moment d'Éclat) |
| Éleveur | Motivation Solaire | Pokémon de l'équipe (portée « party ») : +20 coché d'office sur les Entraînements [QUÊTE] (« Dresseur présent ? »), rappel du jet supplémentaire sur la carte (§12) | Jet d'Entraînement supplémentaire (lancé depuis la fiche du Pokémon choisi) |
| Éleveur | Ferveur Exaltée | Pokémon de l'équipe (portée « party ») : +1 aux 6 statistiques de base et aux jets de compétence tant que leur Loyauté est au maximum | — |
| Éleveur | Dévotion Indéfectible | — | Économie d'actions non suivie<br>Réduction de dégâts conditionnelle (pas de point d'entrée dans l'application des dégâts) |
| Coordinateur | Manipulation de l'Attention | Donne les 5 Capacités, chacune en « Daily - Standard Action » | Utilisation par un Pokémon |
| Coordinateur | Sous les feux des projecteurs | Capacité-carte « Sous les feux des projecteurs » | Échange d'initiative dans le suivi de combat |
| Coordinateur | Sensibilité Esthétique | Choix du style → Aptitude « Esthétique (style) » (un deuxième exemplaire est accepté)<br>Aptitude : +STAB aux dégâts des Pokémon de l'équipe (portée « party ») avec les Capacités de ce style (option move:contest:&lt;style&gt;) ; deux exemplaires se cumulent | — |
| Coordinateur | Joie Exubérante | Capacité-compteur « Joie Exubérante » (3/jour) | Substitution de compétence |
| Coordinateur | Entrée Maîtrisée | Donne la Capacité Bluff | Bluff immédiat d'un Pokémon<br>Apprentissage de Bluff à un Pokémon |
| Ranger | Paré à tout | Modificateur facultatif +20 aux jets de compétence<br>Capacité-compteur « Paré à tout » (3/jour) | Remplacement du résultat de l'allié |
| Ranger | Passage sûr | +20 automatique aux jets de voyage (option de jet « travel » du Navigateur)<br>Modificateur facultatif +20 pour les autres jets d'activité | — |
| Ranger | Ralliement | Capacité-compteur « Ralliement » (1/scène) | Déplacements |
| Ranger | Calmant | Modificateurs facultatifs +10 / +20 aux jets de compétence (non cumulables)<br>Capacité « Calmant » → condition Confus sur la cible | Jet de statut DD 75 de l'adversaire<br>Adjacence |
| Ranger | In Extremis | Capacité-compteur « In Extremis » (1/jour) | Effet du Vœu de Jirachi (non automatisé dans le système) |
| Intello | Se préparer au pire | Effet Pokémon référencé : donne Anticipation, Prédiction et Fouille sans limite de fréquence | Pose de l'Effet sur chaque Pokémon<br>Déclencheurs (initiative, Coup Critique) |
| Intello | Lecture de combat | Capacité-compteur « Lecture de combat » (3/jour, portée 9 m) | Révélation des informations par le MJ |
| Intello | Conseils Critiques | Capacité « Conseils Critiques » (3/jour) → Effet : critRange +10 (Coup Critique sur 85+) jusqu'à la fin de la manche | — |
| Intello | Connaissances Studieuses | +20 permanent en Concentration<br>Choix de 2 compétences de Connaissance, +20 permanent chacune | Rien n'empêche de choisir deux fois la même compétence |
| Intello | Coup Parfait | Capacité « Coup Parfait » → Effet avec choix de la statistique (+1 MdS) | Déclenchement (passif traité par une Capacité) |
| Combattant | Nature Combattante | +STAB (@actor.system.stab) à tous les jets de dégâts, cumulé avec le STAB de type<br>Donne la Capacité Rengorgement | — |
| Combattant | Bonne Préparation | +1 à tous les modes de déplacement<br>+1 aux dégâts par MdS (valeur absolue, 5 statistiques + Précision (PRE) + Esquive (ESQ)) | — |
| Combattant | Réaction Imprévisible | Capacité « Réaction Imprévisible » (vous êtes visé) → Effet : PV temporaires = nombre de MdS choisi × Fragment de PV<br>Capacité « Réaction Imprévisible (autre cible) » → Effet sur le personnage visé : difficulté du jet de précision +2 × nombre de MdS choisi (sélecteur evasion) | Retrait des MdS sur la fiche |
| Combattant | Puissance Autoritaire | Capacité-carte « Puissance Autoritaire » avec jet 4d8 intégré et table des 8 jauges | Application des MdS |
| Combattant | Sursaut de Combat | — | Économie d'actions non suivie par le système |
| Télépathe | Toucher Mental | Donne les Capacités Choc Mental et Télékinésie<br>Capacité « Toucher Mental » (3/jour) → Effet donnant l'Aptitude Télépathe, qui expire après 10 minutes de temps du monde | — |
| Télépathe | Sensibilité Élémentaire | Choix du type → Aptitude « Sensibilité (type) »<br>Aptitude : modificateur facultatif +10 aux jets de compétence | — |
| Télépathe | Téléguidage | Modificateurs facultatifs au jet de précision : +5 (mêlée), +15 (distance)<br>Capacité-compteur « Téléguidage » (3/jour) | — |
| Télépathe | Coordination Psychique | Capacité-compteur « Coordination Psychique » (3/jour) | Déplacements gratuits |
| Télépathe | Suggestion | Capacité-carte « Suggestion » | Effet narratif (MJ) |

Seuls **Dévotion Indéfectible** et **Sursaut de Combat** restent sans automatisation : ce sont des
économies d'actions, que le système ne suit pas. Les Effets « N'abandonne pas ! », « Ferveur
Exaltée » et les 5 « Esthétique » ne sont plus nécessaires : les règles d'équipe (§4.1) les
remplacent, le lot les supprime.

## 4. Scripts : corrections et améliorations

### 4.1 Ce qui a changé

| Changement | Où | Utilisé dans le lot |
|---|---|---|
| **Règles d'équipe** : `"scope": "party"` (Pokémon de l'équipe) / `"self-and-party"` sur une règle d'un objet du Dresseur. Copie temporaire de l'objet sur chaque Pokémon non mis en boîte, rafraîchie quand les objets du Dresseur changent | `rules/rule-element/base.js`, `actor/pokemon/document.js` (`preparePartyRuleElements`), `scripts/hooks/trainer-pokemon-sync.js` | N'abandonne pas !, Ferveur Exaltée, Esthétique, Finis-le !, Motivation Solaire |
| **Cumul des modificateurs** : plus de fusion silencieuse au premier venu. Même slug explicite = non cumulable, le meilleur de ceux qui s'appliquent compte, l'autre reste affiché « non cumulable » ; sans slug, un modificateur est propre à son objet (deux Effets identiques s'additionnent). Option `stackable` | `actor/modifiers.js` (`StatisticModifier`, `pickStackingModifiers`), `flat-modifier.js` | Ordres (cumul), Calmant (+10 / +20 exclusifs), Esthétique ×2 |
| Slug de `FlatModifier` avec valeurs injectées `{item\|…}` résolu | `flat-modifier.js` | — |
| `hideIfDisabled` : un modificateur facultatif (`manual`) est toujours affiché | `flat-modifier.js`, `modifiers.js` | tous les modificateurs facultatifs |
| Le choix du joueur (case cochée / décochée) n'est plus écrasé quand le total est recalculé | `modifiers.js` (`setUserChoice`), `dialogs/modifier-rows.js` | — |
| **Valeur saisie** : `"variable": true`, un champ dans la ligne de la fenêtre de jet | `flat-modifier.js`, `dialogs/modifier-rows.js`, 2 gabarits de fenêtre | N'abandonne pas ! |
| La fenêtre de dégâts ne réagissait pas aux cases (sélecteur `.modifier-container` inexistant) | `system/damage/dialog.js` | — |
| `FlatModifier` sur `all` n'est plus compté en nombre de d20 sur un jet de compétence | `system/check/skill.js` | — |
| **Taux de critique en points de d100** (+10 = 85+) | `combat-math/config.js` (`critFaces`), `system/check/check.js`, bonus d'Esprit (±5) | Conseils Critiques |
| `system.stab` exposé (`@actor.system.stab`) | `actor/character/document.js`, `actor/pokemon/document.js`, `system/check/damage.js` | En avant !, Nature Combattante, Esthétique |
| Règle **`ResetUses`** (recharge des usages à la création) | `rules/rule-element/reset-uses.js` | En avant ! |
| **Compteur des Traits** (type `feat` suivi, dé de la fiche = décompte + discussion, étiquette d'usages sur les listes) | `usage/engine.js`, `item/feat/document.js`, `item-display-partial.hbs` | — (aucun Trait limité sans Capacité dans ce lot) |
| Fréquences : période **`1/tour`** (recharge au début du tour de l'acteur) et jetons français | `usage/frequency.js`, `usage/engine.js`, `scripts/hooks/usage.js` | — (Calmant n'est plus limité) |
| Mot-clé **`Soutien`** (`Ally`) : pas d'Esquive opposée par un non-ennemi | `system/check/attack.js`, `keywords` dans `static/lang/*.json` | 7 Capacités de soutien |
| Option de jet `move:contest:<style>` | `item/move/document.js` | Esthétique |
| Options de jet `travel`, `travel:navigation`, `travel:terrain:<id>`, `travel:pace:<id>` sur le jet du Navigateur | `travel/navigation.js`, `actor/base.js` (`extraRollOptions`) | Passage sûr |
| **Relais MJ** pour créer des Effets sur un acteur que l'utilisateur ne possède pas (§6.1) | `system/gm-relay.js` ; `item/move/document.js`, `item/effect-types/effect/document.js`, `message/damage.js` | Calmant, Réaction Imprévisible (autre cible)… |
| Préfixe `effet-` retiré des options d'Effet comme `effect-` (§6.3) | `item/effect-types/base.js` | Effets du lot (`effect:en-avant`) |
| Pas de double nom à l'octroi (« En avant ! [En avant !] ») | `grant-item/rule-element.js` | Capacités de Trait |
| Finis-le ! : message au Dresseur | `message/damage.js` (`notifyFinishThem`) | Finis-le ! |
| Motivation Solaire : +20 et rappel dans l'Entraînement | `actor/pokemon/training.js` | Motivation Solaire |
| Pris en tenaille : -2 → -10 (échelle d100) | `system/check/attack.js` | — |
| Migration 116 (d100) et schéma 0.116 | `migration/d100.js`, `migration/migrations/116-d100.js`, `migration/runner/base.js` | tous les documents du lot |

### 4.2 Pourquoi les Ordres ne se cumulaient pas

Chaque utilisation d'un Ordre crée un nouvel Effet sur le Pokémon. Les `ActiveEffectLike` de ces
Effets s'additionnaient déjà (ils ajoutent à un champ). Mais le `FlatModifier` d'Ordre :
Concentration (+5 au jet de précision, « Focused Order ») n'avait pas de slug : son slug venait du
label, identique d'un Effet à l'autre, et `StatisticModifier` ne gardait que le premier
modificateur de chaque slug, sans prévenir. Deux Ordres : Concentration donnaient donc +5.
Désormais un modificateur sans slug est propre à son objet : +10. Même cause pour deux exemplaires
d'un Trait multiple, et pour Nature Combattante qui reprenait volontairement le slug du STAB.

Ordre : Résilience avait un second défaut : ses +5 portaient sur les trois évasions de PTR, qu'aucun
jet de l'Épopée ne lit. Le lot `pe-d100` les remplace par +5 en Esquive (ESQ)
(`system.secondaryStats.esquive.mod.mod`).

## 5. Coups critiques et passage au d100

### 5.1 Ce qui change

| Donnée | Avant | Après |
|---|---|---|
| Taux de critique (`critRange`, sélecteurs `*-crit-range`) | faces de d20 (+2 = 18+), multipliées par 5 dans le code | points de d100 : critique sur `95 - critRange` (+10 = 85+) |
| Seuils `ApplyEffect` (`range`) | valeur d20 (18) comparée au d100 : l'effet passait presque toujours | `5t - 5` (18 → 85) |
| CA des Capacités 1 à 9 | 2, 3… (d20) | `5t - 5` (2 → 5, 4 → 15, 5 → 20) ; 0 et 10+ inchangés |
| Portée d'effet (`effectRange`) | +1 à +4 | ×5 (+5 à +20) |
| Taux de critique / portée d'effet saisis sur la fiche | d20 | ×5 (migration du monde) |

Lot `pe-d100` : 788 CA, 176 seuils, 53 taux de critique, 10 portées d'effet. Laissés tels quels :
les seuils `1` (toujours), `even`, et les valeurs déjà sur le d100 (Tranche et Effet : Motivé +10,
Ordre : Puissance +5, Rayon Chargé 30+, Choc Mental 95+…).

### 5.2 Taux de critique de +15 ou plus après conversion (à vérifier)

| Document | Pack | d20 | d100 | Critique sur | Texte |
|---|---|---|---|---|---|
| Effect: Beam Cannon | effects | +3 | +15 | 80+ | — |
| Effect: Trick Shot | effects | +3 | +15 | 80+ | — |
| 10, 000, 000 Volt Thunderbolt | moves | +3 | +15 | 80+ | Critical Hit on 17+ |
| Aqua Cutter | moves | +3 | +15 | 80+ | Critical Hit on 17+ |
| Shadow Scythe | moves | +3 | +15 | 80+ | Critical Hit on 17+ |
| Stone Edge | moves | +3 | +15 | 80+ | Critical Hit on 17+ |
| Poing-Karaté | moves | +3 | +15 | 80+ | « Coup Critique sur 80+ » (cohérent) |
| Bullseye | moves | +4 | +20 | 75+ | Critical Hit on 16+ |
| Cross Chop | moves | +4 | +20 | 75+ | Critical Hit on 16+ |
| G-Max Chi-Strike | moves | +5 | +25 | 70+ | Critical Hit on 15+ |
| Cheap Shot, Deadly Strike, Frost Breath, Storm Throw, Surging Strikes, Wicked Blow, Magie Florale | moves | +20 | +100 | tout jet qui touche (hors échec critique 1-5) | « always a Critical Hit » |

Aucune valeur aberrante (du type 95+ → 45+) : chaque conversion reproduit le seuil du texte
d'origine. Les 7 Capacités « toujours critique » restent volontairement à +100.

### 5.3 Reste en d20 (non converti, à trancher)

- ~~**Textes** des Capacités~~ : réécrits en version 3 (§9.2).
- ~~**Évasions de PTR**~~ : converties en Esquive (ESQ) en version 3 (§9.1).
- ~~**Modificateurs de précision**~~ (`acBonus`, `attack-roll` ±1/±2) : MdS de Précision ou
  valeurs ×5 en version 3 (§10.2).
- ~~**Réaction Imprévisible**~~ : +5 par MdS en version 3.

## 6. Les trois points expliqués

### 6.1 `use()` créait les Effets sur la cible sans relais MJ

Foundry n'autorise un utilisateur à créer un objet dans un acteur que s'il en est propriétaire (le
MJ l'est de tout). `PTUMove.use()`, `PTUEffect.apply()` et l'application des dégâts créaient
l'Effet directement depuis le client de celui qui clique. Un joueur dont Calmant ou une brûlure
touche un PNJ recevait donc une erreur de permission et l'Effet n'était jamais posé : il fallait
que le MJ le glisse à la main.

Corrigé : `system/gm-relay.js`. Quand l'utilisateur ne possède pas la cible, la demande part par
le socket du système vers le MJ actif, dont le client crée l'Effet et renvoie le résultat. Il faut
un MJ connecté (sinon un avertissement le dit). Conséquence : un Effet qui pose une question
(`ChoiceSet`, comme Réaction Imprévisible (autre cible)) l'affiche alors chez le MJ.

### 6.2 `GrantItem` : `allowduplicate` dans le schéma, `allowDuplicate` dans les données

Une règle est un modèle de données Foundry : seules les clés déclarées dans son schéma sont gardées,
les autres sont jetées sans message. Le schéma de `GrantItem` déclare `allowduplicate` (minuscules)
avec `true` par défaut. Les 519 règles `GrantItem` des compendiums écrivent `allowDuplicate: false`
(majuscule, l'orthographe de PF2e) : la clé est jetée, la valeur reste `true`, et le contrôle des
doublons ne s'exécute jamais. Donner deux fois un Trait, ou deux objets qui donnent la même
Capacité, crée deux exemplaires.

**Corrigé en version 3** : le constructeur de `GrantItem` lit `allowDuplicate` quand
`allowduplicate` est absent. Les 519 règles refusent maintenant le doublon, avec l'avertissement
« déjà accordé ». L'éditeur de règle n'écrit plus qu'une clé, la minuscule.

### 6.3 Seul `effect-` était retiré des slugs d'Effet

Chaque Effet porté par un acteur crée une option de jet, `effect:<nom>`, que les prédicats
testent. Le code fabriquait `<nom>` en retirant le préfixe `effect-` du slug : « Effect: Burned »
donne `effect:burned`. Un Effet français, « Effet : Motivé », a le slug `effet-motive` et donnait
`effect:effet-motive` : il fallait le savoir pour écrire le prédicat, et une version anglaise et
une version française du même Effet n'avaient pas la même option. Corrigé : `effet-` est retiré
aussi (`effect:motive`). Aucun prédicat existant n'utilisait `effect:effet-` (vérifié).

## 7. Anomalies restantes

| Constat | Où |
|---|---|
| Fréquences anglaises des Capacités : le code lit maintenant aussi le français, les compendiums restent en anglais | — |
| 901 Capacités pointent vers un dossier inexistant (`lWQOqDm2AOGwGM16`) ; slugs en double dans `moves` (`gamble` ×5…) et `feats` (`stat-link-cr` ×3…) ; « Storm Wizard Rank 2 » duplique ChoiceSet + GrantItem ; Effets dont le slug est un tableau (Frostbite) | données existantes (relevé de la version 1) |

## 8. À regarder en premier dans Foundry

1. Lancer le monde en MJ : la migration 0.116 s'exécute (résumé de migration affiché).
2. Fenêtre de jet de précision d'un Pokémon dont le Dresseur a N'abandonne pas ! : ligne
   « N'abandonne pas ! » décochée avec un champ de valeur ; saisir 20 coche la ligne.
3. Deux « Ordre : Concentration » sur un Pokémon : +10 au jet de précision.
4. Jet de compétence d'un Ranger avec Calmant : les deux lignes +10 / +20 ; cocher les deux
   n'en compte qu'une (« non cumulable »).
5. Un joueur utilise Calmant sur un PNJ : l'Effet Confus est posé (MJ connecté).
6. Conseils Critiques : critique sur 85+.
7. Navigation du Navigateur avec Passage sûr : +20 coché d'office.

## 9. Version 3 (lot `pe-v3`, schéma 0.117)

Lot de correctifs compare-and-set calculés sur les compendiums du poste après l'import de la
version 2 et de `pe-d100` (détail et listes : `packs/_import/pe-v3/README.md`), complété au §10 :
345 documents en tout. Import simulé sur une copie des packs : 345 correctifs, 0 conflit ; second
passage : rien à faire. Vérificateur : 0 erreur, 0 avertissement sur les deux lots.

### 9.1 Esquive (ESQ) au lieu des évasions de PTR

> Le 20/12/2026, le terme « Évasion (ÉVA) » employé par cette version est remplacé partout par « Esquive (ESQ) » (lot `pe-esquive-esq`).

Le jet de précision ne lit que l'Esquive (ESQ) (`system.secondaryStats.esquive`) et les
`FlatModifier` `evasion`. Les trois évasions de PTR (`system.modifiers.evasion.physical / special /
speed`) ne changeaient rien.

- **Règles (43 documents)** : dans chaque objet, les règles sur les trois évasions qui ont le même
  prédicat deviennent **une** règle `system.secondaryStats.esquive.mod.mod`, avec la **plus haute**
  des valeurs appliquées (un `subtract` compte en négatif), passée au d100 : ±1 à ±4 → ×5, 5 et plus
  inchangé (Focus (Evasion) garde +5, « +5 à une statistique »). Une seule conversion,
  `convertItemEvasionToEsquive` (`migration/d100.js`), sert au lot et à `Migration117Esquive`, qui
  traite aussi les objets des acteurs et les évasions saisies sur les fiches (la plus haute, ×5,
  ajoutée au modificateur d'Esquive (ESQ) ; les trois remises à 0).
- **Textes (101 documents)** : tout modificateur d'évasion chiffré, avec ou sans règle, passe au
  d100 et devient « Esquive (ESQ) » (« +1 Evasion » → « +5 Esquive (ESQ) », « +2 to Speed Evasion »
  → « +10 to Esquive (ESQ) », « -2 penalty to Evasion » → « -10 penalty to Esquive (ESQ) ») ; les
  textes français qui disaient « Esquive » aussi (Coupe-Vent, Mur Fumigène +2 → +10 ; Voile Sable
  « +1 MdS d'Esquive » → « +5 en Esquive (ESQ) » ; Anticipation, Ordre : Résilience, Réaction : le
  nom seul).
- **Effets génériques** renommés Esquive +5 / -5 / +10 / -10 (slugs inchangés), avec un texte.
- **Code** : l'Esprit (variante playtest) donnait ±1 aux trois évasions → ±5 en Esquive (ESQ) ;
  libellés Endurci (+5 critique et portée d'effet, +5 Esquive (ESQ)) ; le vérificateur signale tout
  chemin `system.modifiers.evasion.*`.

### 9.2 Seuils d20 dans les textes

- **132 Capacités** : « on 19+ » → « on 90+ », « Critical Hit on 17+ » → « on 80+ », Fire Fang /
  Ice Fang « 18-19 » → « 85-94 » et « On 20 » → « On 95+ », Motivé « extended by 2, or 18+ » →
  « by 10, or 85+ » (Dragon Cheer : « by 20, or 75+ »), plus Flammèche (« +85 » → « 85+ »). Le relevé
  de la version 2 en comptait 106 ; celui-ci prend tout texte qui annonce un seuil d20, critiques et
  Capacités sans règle compris. Non touchées, car leur nombre n'est pas un seuil de précision :
  Shadow Lift et Telekinesis (1d20 à part), Fickle Beam (d10), Hidden Power, Laser Pulse, Psywave,
  Griffe Funeste, Triplattaque, Magnitude, Réaction.
- **19 textes hors Capacités** dont `pe-d100` avait converti la règle : Poison Touch, Stench, Super
  Luck, Serene Grace, Beam Cannon, Vicious, Bad Mood, Brutal, Powerful Friend (Effet et Trait), King's
  Rock, Rare Leek, Razor Claw, et les textes affichés par les Effets convertis (Aiming Down The
  Sights ×2, Brightest Flame ×2, Pinpoint Strike, Trick Shot).

### 9.3 Règles qui avaient la mauvaise valeur

| Capacité | Avant | Après | Pourquoi |
|---|---|---|---|
| Choc Mental | Confus sur 95+ | 90+ | texte « sur un 90+ » |
| Lame d'Air | Apeuré sur 70+ | 70+ (inchangée) ; **texte** « sur 95+ » → « sur 70+ » | votre arbitrage (PTR : 15+ → 70), §11.3 |
| Empathy Pulse | -1 MdS Att. Spé. sur 90+ ; critique +5 sur **toutes** les Capacités du lanceur | 85+ ; critique limité à la Capacité | « on 18+ », selector `crit-range` au lieu de `{item\|id}-crit-range` |
| Heartful Embrace | pas de règle de critique | critique +5 (90+) | « Critical Hit on 19+ » |
| Ice Fang | Apeuré sur 90+ | 85+ | comme Fire Fang et Crocs Éclair (statut sur 90+, Apeuré sur 85+) |
| Cheap Shot (arme, WR) | CA 5 | `--` | « Cheap Shot cannot miss » |

### 9.4 Traits

- **Réaction Imprévisible** : +5 par MdS retirée (Effet `* 5`, textes du Trait, de la Capacité et de
  l'Effet). `pe-classes-base` régénéré avec les mêmes `_id` et dates : seuls 6 documents changent.
- **Calmant** ne rate plus : CA `--` (pas de jet de précision, bouton « Utiliser » qui pose Confus),
  comme les Capacités qui ne peuvent pas rater. Même traitement pour **Lecture de combat** et
  **Suggestion**, qui visent un autre personnage sans être des attaques.

### 9.5 Code

| Correction | Fichiers |
|---|---|
| `GrantItem` lit `allowDuplicate` (§6.2) ; l'éditeur n'écrit plus que `allowduplicate` | `grant-item/rule-element.js`, `item/sheet/rule-elements/grant-item-form.js` |
| Règles d'équipe : le Dresseur se lit dans le dossier du Pokémon (« Party » d'un dossier de Dresseur → ce Dresseur, « Box » → aucun), puis ses drapeaux, puis le personnage du seul joueur propriétaire. Rafraîchies quand le Pokémon change de dossier, de propriétaire ou de drapeaux, quand un Dresseur change de dossier, quand un dossier est renommé ou déplacé, quand un joueur change de personnage ; tokens non liés compris | `actor/pokemon/party.js` (nouveau, pur), `actor/pokemon/document.js` (`partyTrainer`), `scripts/hooks/trainer-pokemon-sync.js`, `message/damage.js` (Finis-le !) |
| Une CA ou une base de dégâts vide (`""`) valait 0 : 24 Capacités (Tachyon Cutter « cannot miss », Max Knuckle, Guardian of Alola, Shadow Mist…) faisaient un jet de précision CA 0. Vide = pas de jet, comme `--` | `item/move/accuracy.js` (nouveau), `item/move/document.js`, `system/check/attack.js` |
| Esquive (ESQ) : conversion, Migration117, schéma 0.117, Esprit, Endurci | `migration/d100.js`, `migration/migrations/117-esquive.js`, `migration/runner/base.js`, `actor/pokemon/document.js`, `static/lang/*.json` |
| Vérificateur : `allowDuplicate` n'est plus une erreur (avertissement si les deux orthographes se contredisent) ; évasions de PTR signalées | `scripts/check-content.mjs` |
| Tests : 9 cas (Esquive, Dresseur de l'équipe, CA) | `scripts/test-d100.mjs` ; les 13 suites `test-*.mjs` passent |

### 9.6 Préfixe `effect-`

Déjà corrigé en version 2 (§6.3) : `effect-` et `effet-` sont retirés, y compris après un mot
(`ephemeral-effect-…`). Vérifié sur les compendiums après le lot : chaque option `effect:<nom>`
utilisée par un prédicat correspond à un Effet existant.

### 9.7 Capacités à précision 20 après le d100

Liste : `docs/integration/d100-precision-20.md` (170 passées de CA 5 à 20, 7 déjà à 20).

### 9.8 Reste à trancher

Voir §10.5 (les points de la première version de cette liste sont traités ou écartés au §10).

### 9.9 À regarder dans Foundry

1. Lancer le monde en MJ : migration 0.117 (résumé affiché). Un Pokémon avec Sand Veil : Esquive
   (ESQ) +5 sur la fiche ; un Effet « Esquive -10 » posé : -10.
2. Réaction Imprévisible (autre cible), 2 MdS : difficulté du jet de précision +10.
3. Calmant sur un PNJ : pas de jet, bouton « Utiliser », Confus posé.
4. Donner deux fois le même Trait : avertissement « déjà accordé », pas de doublon.
5. Glisser un Pokémon de « Party » à « Box » : les bonus d'équipe du Dresseur disparaissent ;
   dans la « Party » d'un autre Dresseur : ce sont les siens.

## 10. Version 3, suite (30/11/2026)

Même lot `pe-v3` (pas encore importé sur le poste : il a été régénéré avec ces ajouts), schéma
**0.118**.

### 10.1 MdS de Précision (PRE) et d'Esquive (ESQ) : un dé par MdS

Elles valaient ±1 chacune sur le d100. Comme les MdS des autres statistiques, chacune est
maintenant un dé, selon le niveau de celui qui la porte (`MDS_DIE_BY_LEVEL`, déjà utilisé pour les
dégâts) : 1d4 jusqu'au niveau 20, 1d6 jusqu'au 40, 1d8 jusqu'au 60, 1d10 jusqu'au 80, 1d12 au-delà,
N MdS = Nd. Une MdS négative retire les dés.

- **Précision** : les dés de l'attaquant sont écrits dans la formule du jet de précision
  (« 1d100 + 2d4 + 15 »), ils apparaissent dans le détail du jet sur la carte.
- **Esquive** : les dés de la cible, à son propre niveau (comme les MdS défensives sur les dégâts),
  sont lancés au moment du jet et ajoutés à la difficulté de cette cible, sur une ligne « MdS Esquive
  (ESQ) +2d4 : 5 ». Pas de dés contre une cible Vulnérable, une cible d'une Capacité de soutien
  alliée, ni sur soi.
- Le total de la statistique (fiche, `secondaryStats.<clé>.total`) ne compte plus les MdS ; la jauge
  de la fiche affiche les dés (« 2d4 »), comme pour les autres statistiques.

Fichiers : `stats/secondary.js` (`secondaryStatTotal`, `secondaryStages`), `system/check/attack.js`,
`system/check/check.js` (`withExtraDice`), `actor/epopee-sheet.js`, `static/lang/fr.json` / `en.json`
(`PTU.Epopee.Modifiers.EsquiveStages`). Tests : `scripts/test-stats.mjs`.

### 10.2 Bonus de précision de PTR (`acBonus` et `attack-roll` ±1 à ±4)

Règle appliquée (votre arbitrage) : une **Capacité** donne des MdS de Précision, jamais une
modification de la statistique ; un **gain ponctuel et temporaire** (effet d'un Talent, condition)
aussi ; un **bonus durable** (Talent passif, objet, posture d'un Trait, météo) reste une valeur fixe,
×5 sur le d100.

- 28 documents passent en MdS de Précision (`system.secondaryStats.precision.stage.mod`) : les
  Effets de Coil / Enroulement, Hone Claws, Take Aim, Arcane Empowerment, Flash, Leaf Tornado /
  Phytomixeur, Mud Bomb, Mud-Slap, Muddy Water, Night Daze, Octazooka, Mirror Shot / Miroir-Tir,
  Supersonic (raté), Helping Hand, Lucky Chant ; ceux des Talents Omen, Stench, Ambush, Helper,
  Hopeful, Shell Cannon, Hunger Switch (Morpeko Rassasié) ; Focused ; **Aveuglé** (-6 de PTR → -2 MdS,
  comme son texte) ; les 4 effets génériques, renommés « Précision ±1 / ±2 MdS ».
- 26 restent des valeurs fixes, ×5 : Compound Eyes +15, Accuracy Expert +5, Agitation -10 (son texte
  disait déjà -10), Frisk +10, Victory Star, Teamwork et Warrior of Light +10, Pinpoint Strike +10,
  Trick Shot -10, Surge of Spirit +5, Stat Booster (Accuracy) +5, Luck Incense, Large Melee, Long
  Ranged +5 (sa règle unique « précision + Base de dégâts +1 » est séparée : seule la précision
  change), les météos (Blistering Heat, Deluge, Dust Bowl, Duststorm, Thunderstorm, Rainy),
  Overleveled -5 / -10 / -20, Total Blindness -50, Grapple (Wrap) +5, Accuracy Training +5. Les
  `acBonus` durables passent sur la Précision elle-même (`precision.mod.mod`), visibles sur la fiche.
- Textes : 65 documents (ces objets et les Capacités qui les appliquent : Mud-Slap, Flash, Helping
  Hand, Supersonic, Sweet Kiss, Miroir-Tir…).
- Code : l'Esprit (variante playtest) donnait ±1 en `acBonus` → ±5 en Précision (PRE). La Lutte
  générée par le code (Struggle des Aptitudes) avait encore une CA d20 (3 / 4) → 10 / 15.
- **Migration118Accuracy** : une copie sur un acteur reçoit les nouvelles règles si elle vient d'un
  de ces 54 documents et que ses règles n'ont pas été modifiées depuis (table
  `migration/data/accuracy-118.js`, générée avec le lot ; sinon elle est laissée).
- Plus aucune règle `acBonus` dans les compendiums après le lot.

### 10.3 Capacités sans CA : l'icône les lance

Une Capacité sans CA ni Base de dégâts (Calmant, Lecture de combat, Suggestion…) n'avait rien
derrière son icône (fiche et panneau du token) : seules les Capacités communes (Garde, Réaction)
envoyaient leur carte. Toutes le font maintenant :
l'icône envoie la carte dans le chat, avec le bouton « Utiliser » qui pose l'effet sur les cibles
sélectionnées et décompte l'usage. Une Capacité sans CA mais avec dégâts (Aura Sphere) lance comme
avant un jet qui ne rate pas.

### 10.4 Traits dans le chat : texte noir sur fond noir

Deux causes, corrigées toutes les deux :

- la barre de titre et le pied de carte sont sombres, mais leur texte prenait la couleur du thème
  (titre `h3`) ou était forcé en noir (pied de carte) : noir sur fond noir en thème clair ;
- le corps de la carte est clair et son texte n'avait pas de couleur : en thème sombre, texte clair
  sur fond blanc.

Les couleurs des cartes du système sont maintenant des variables (`--pe-chat-*`) définies pour
`.theme-light` et `.theme-dark` (les classes de Foundry v13 ; la plus proche l'emporte) : fond et
texte vont toujours par paire, cartes claires en thème clair, sombres en thème sombre (jets, dégâts,
listes de cibles compris). Le texte d'un objet est aussi rendu en HTML (paragraphes, listes, texte
d'ambiance, liens) : il s'affichait avec ses balises. Vérifié sur une maquette de carte dans les deux
thèmes ; pas dans Foundry même.

### 10.5 Reste à trancher

Plus rien : le lancer de Poké Ball, Frost Slash et Lame d'Air sont traités au §11 ; Large Melee et
Long Ranged (signe du bonus), Total Blindness (-50) et Fire Fang / Ice Fang / Crocs Éclair (deux
seuils) restent tels quels, à votre demande. Écartés aussi : les textes de Traits de PTR restés en
valeurs d20, les évasions de PTR de la fiche de Dresseur (masquées).

### 10.6 À regarder dans Foundry

1. Migration 0.118 au lancement (résumé affiché).
2. Un Pokémon niveau 25 à +2 MdS de Précision : jet « 1d100 + 2d6 + … ». Une cible à -1 MdS
   d'Esquive : ligne « MdS Esquive (ESQ) -1d… » dans sa difficulté.
3. Mud-Slap touche : la cible a -1 MdS de Précision sur sa jauge.
4. Icône de Calmant : carte dans le chat, « Utiliser » pose Confus sur la cible.
5. Un Trait envoyé dans le chat, en thème clair puis sombre : titre, texte et pied lisibles.

## 11. Version 3, fin (30/11/2026)

Même lot `pe-v3`, toujours à importer ; schéma **0.119**.

### 11.1 Lancer de Poké Ball

Le lancer se résout maintenant comme le jet de précision d'une Capacité :

- jet : 1d100 + Précision (PRE) du lanceur + les dés de ses MdS de Précision, à son niveau
  (« 1d100 + 1d4 + 5 ») ; les modificateurs `pokeball-throw` / `attack-roll` comme avant ;
- difficulté : **CA 15** + Esquive (ESQ) de la cible + les dés de ses MdS d'Esquive, à son niveau,
  et ses modificateurs `evasion` ; -10 si elle est prise en tenaille ; sans Esquive si elle est
  Vulnérable. La carte l'affiche comme pour une Capacité (« Esquive de … »).

Avant, le lancer prenait l'ancien `acBonus` de PTR (vide depuis le §10.2) et la CA 4 de PTR comme
malus sur le d100, contre l'évasion de Vitesse de PTR : il touchait presque toujours. La CA 4 de PTR
passe à 15 par la même conversion que les Capacités (`5t - 5`) ; elle se change dans
`POKEBALL_THROW_AC`.

Fichiers : `item/item/pokeball.js` (`throwDifficulty`), `system/check/check.js` (`PTUCheck.roll` :
dés ajoutés au d100, `context.extraDice`).

### 11.2 Frost Slash : « utilisée en Capacité de passage »

Frost Slash n'avait aucune règle. Son texte dépend de l'usage choisi au lancement : en Capacité de
passage, critique sur 85+ ; en mêlée sur une cible, Gelé sur 90+. Le système n'avait aucun moyen de
demander ce choix ; il en a un :

- une règle **`RollOption` avec `"toggleable": true`** devient une case à cocher dans la fenêtre du
  jet de son domaine (`{item|id}-attack` : le jet de précision de la Capacité qui la porte),
  décochée au départ, avec son `label` ;
- cochée, l'option s'ajoute au jet : les modificateurs qui la testent s'activent dans la fenêtre, le
  taux de critique est recalculé, la carte porte l'étiquette, et les dégâts et les effets appliqués
  la voient aussi.

Règles de Frost Slash : la case « Utilisée en Capacité de passage (Pass) » (option
`move:mode:pass`), taux de critique +10 si elle est cochée, Gelé sur 90+ si elle ne l'est pas (pas
les types Glace, comme les autres Capacités qui gèlent). `Migration119Rules` donne ces règles aux
copies déjà sur les Pokémon, si elles n'en avaient pas.

Fichiers : `rules/rule-element/roll-option.js` (`toggleable`, `toggleFor`, domaine injecté),
`system/check/check.js` (`collectToggles`, `applyToggles`), `system/check/attack.js`
(`applyToggles`, `computeCritMod`), `system/check/dialogs/dialog.js`,
`static/templates/chat/check/check-modifiers-dialog.hbs`, `migration/migrations/119-rules.js`,
`migration/data/rules-119.js` (générée avec le lot). Tests : `scripts/test-d100.mjs` (Migration119,
prédicats de Frost Slash).

### 11.3 Lame d'Air

Apeuré sur 70+ (PTR 15+) : la règle l'était déjà, le correctif 70 → 95 est retiré du lot ; le texte
français « sur 95+ » devient « sur 70+ ».

### 11.4 Vérifications

Les 13 suites `test-*.mjs` passent ; import simulé de `pe-v3` sur une copie des packs du poste :
345 correctifs, 0 conflit, second passage sans effet. Non testé dans Foundry (fenêtre de jet, carte,
lancer).

### 11.5 À regarder dans Foundry

1. Migration 0.119 au lancement (résumé affiché).
2. Lancer une Poké Ball sur un Pokémon à +1 MdS d'Esquive : difficulté « Esquive de … » = 15 + son
   Esquive (ESQ) + 1 dé ; un lanceur à +1 MdS de Précision : « 1d100 + 1d… » sur la carte.
3. Frost Slash : la fenêtre de jet montre la case « Utilisée en Capacité de passage (Pass) ».
   Cochée : étiquette sur la carte, critique dès 85 ; décochée : Gelé sur 90+ à l'application des
   dégâts.

## 12. Motivation Solaire et Atout (10/12/2026, lot `pe-motivation-atout`, schéma 0.120)

### 12.1 Motivation Solaire (Éleveur)

Nouveau texte : à chaque Entraînement, un autre jet d'Entraînement pour créer une Quête Personnelle
pour un autre de vos Pokémon (le Pokémon entraîné au départ peut en bénéficier) ; +20 aux
Entraînements visant à créer une Quête Personnelle réalisés en présence du Dresseur. (Première
version du texte : « augmenter la Loyauté », ce qui n'avait pas de sens, aucun Entraînement ne
visant la Loyauté : corrigé le 13/12/2026, §12.6.)

| Partie | Automatisation |
|---|---|
| +20 | `FlatModifier` `slug` `motivation-solaire`, selector `training-quest-check`, `"scope": "party"` : la ligne « Motivation Solaire — Dresseur présent ? » est cochée d'office sur les Entraînements [QUÊTE] des Pokémon de l'équipe, à décocher si le Dresseur est absent |
| Jet supplémentaire | L'option `trainer:motivation-solaire` (déjà là, portée « party ») fait afficher un rappel sur la carte de chaque Entraînement, réussi ou raté (`hasExtraTrainingRoll`, clé `PTU.Epopee.Training.ExtraRoll`). Le jet se lance depuis la fiche du Pokémon choisi |

L'ancienne automatisation (+20 sur un Entraînement de Loyauté) avait disparu avec la refonte de
l'Entraînement (types [NIVEAU]… [CLASSE]) ; l'option de jet restait sans effet.

### 12.2 Atout (Trump Card)

« Chaque fois que le lanceur utilise Atout, il gagne un Compteur d'Atout une fois l'attaque
résolue. La Base de Dégâts d'Atout est augmentée de +2 pour chaque Compteur d'Atout. » Ajouté : les
Compteurs disparaissent à la fin du combat (le texte ne disait pas quand ils s'arrêtent).

- Capacité : `system.slug` `atout`, règle `ApplyEffect` `affects: "origin"`, selector
  `{item|id}-resolved`, vers le nouvel Effet « Effet : Compteur d'Atout » (`23zqdbbXHCVP7QLQ`,
  dossier Normal Moves, durée `encounter`).
- Effet : `FlatModifier` +2 sans slug sur `atout-damage-base` et `trump-card-damage-base` (copies
  encore nommées en anglais) ; chaque exemplaire compte.
- Nouveau domaine `<id>-resolved` / `<slug>-resolved` (`PTUMove#resolveUse`) : une fois par
  utilisation, après le jet de dégâts (`PTUDamageCheck#afterRoll`), ou après le jet de précision
  s'il ne touche personne ou si la Capacité n'inflige pas de dégâts (`PTUAttackCheck#afterRoll`).
  Rien si la fenêtre de jet est fermée, rien sur une relance. Le Compteur posé par une utilisation
  ne compte donc qu'à partir de la suivante.
- Correctif : la Base de Dégâts gardait **une** valeur par slug (`prepareStatistic` de
  `system/check/damage.js`), donc deux Compteurs donnaient +2. Elle garde maintenant une valeur par
  clé de cumul, comme `StatisticModifier` (§4.2) : sans slug explicite, chaque objet compte.

### 12.3 Migration 0.120

`Migration120Rules` (table `migration/data/rules-120.js`), sur le modèle de 0.119 : une copie de
Motivation Solaire ou d'Atout posée sur un acteur, dont les règles n'ont pas été modifiées, reçoit
les nouvelles règles. Le texte (`system.effect`) des copies n'est pas réécrit.

### 12.4 Vérifications

`test-d100.mjs` et `test-training.mjs` passent (5 tests ajoutés). Import simulé sur une copie des
packs du poste : 3 + 4 modifications, 1 création, 0 conflit ; second passage sans effet.
Vérificateur : 0 erreur, 0 avertissement. Non testé dans Foundry.

### 12.5 À regarder dans Foundry

1. Migration 0.120 au lancement.
2. Entraînement [QUÊTE] d'un Pokémon d'un Éleveur qui a Motivation Solaire : ligne +20 cochée ;
   autre type : pas de ligne ; carte : rappel du jet supplémentaire.
3. Atout : jet de précision puis dégâts → un « Effet : Compteur d'Atout » sur le lanceur ;
   deuxième utilisation : Base de Dégâts 6 + 2 ; troisième : 6 + 4. Un jet de précision raté pose
   aussi un Compteur. Fin du combat : les Compteurs expirent.

### 12.6 Motivation Solaire : le jet supplémentaire crée une Quête (13/12/2026, lot `pe-motivation-solaire-quete`)

Le premier effet parlait d'augmenter la Loyauté, mais l'Entraînement n'a pas de type « Loyauté » :
le jet supplémentaire sert à **créer une Quête Personnelle** pour un autre de vos Pokémon (le
Pokémon entraîné au départ peut en bénéficier). Changements : le texte du Trait (correctif
`system.effect` en compare-and-set) et le rappel de la carte d'Entraînement (`PTU.Epopee.Training.ExtraRoll`,
`fr.json` et `en.json`, ainsi que la clé `SolarExtra` de la fiche, qui n'est plus utilisée par le code).
Aucune règle ne change : pas de migration. Import : `.\scripts\pack-tools\pack.ps1 import pe-motivation-solaire-quete`.

## 13. Compteurs et choix de Base de Dégâts (13/12/2026, lot `pe-bdd-choix`, schéma 0.121)

Demande : monter la Base de Dégâts (BDD) par des Effets, « de la même manière qu'Atout » (Taillade et
les autres), et, pour les Capacités à plusieurs BDD selon le contexte (Poursuite…), un choix de BDD
annoté de la source dans la fenêtre du jet.

### 13.1 Compteurs par Effet

| Capacité | BDD | Compteur | Effet créé |
|---|---|---|---|
| Taillade (`fury-cutter`) | 4, +4 par coup réussi, 16 au maximum | `flags.pe.taillade`, 3 au plus | « Effet : Compteur de Taillade » |
| Strafing | 3, +4 par utilisation, 15 au maximum | `flags.pe.strafing`, 3 au plus | « Effet : Compteur de Strafing » |
| Rollout, Ice Ball | déjà automatisés (compteurs existants) | — | remise à zéro ajoutée ; slug de l'Effet d'Ice Ball corrigé (`effect-ice-ball-combo`, il partageait celui de Rollout) |
| Shadow Reprisal | 7 + 1 par Blessure du lanceur | — (lit `system.health.injuries`, comme Gigotage) | — |

Chaque coup qui inflige des dégâts pose un exemplaire de l'Effet (comme Rollout) ; la BDD lit le
nombre d'exemplaires (`min(max(@actor.flags.pe.<drapeau>,0), N) * X`). **Remise à zéro** : nouvelle
règle `RemoveEffect` (`rules/rule-element/remove-effect.js`) sur le domaine `{item|id}-missed`, que
`PTUMove#resolveUse` exécute quand le jet de précision ne touche personne (avant la pose d'un
éventuel compteur). `resolveUse` prend un paramètre `{hit}` ; `PTUAttackCheck#afterRoll` le
renseigne, `PTUDamageCheck#afterRoll` appelle `resolveUse()` (touché).

Restent à la main : changer de cible (Taillade : « même cible »), ne pas utiliser la Capacité durant
son tour (Rollout, Ice Ball, Strafing), toucher sans infliger de dégâts (immunité) : retirer l'Effet.

### 13.2 Choix de BDD dans la fenêtre du jet de précision

Les modificateurs de BDD ne figurent pas dans la fenêtre des dégâts : la BDD est fixée avant
qu'elle s'ouvre. Le choix se fait donc dans la fenêtre du **jet de précision**, par le mécanisme de
Frost Slash (§11.2) : une case `RollOption` `toggleable` par BDD possible, libellée
« BDD N (au lieu de B) — <condition de la source> », et un `FlatModifier` de N - B sur
`{item|id}-damage-base`. Plusieurs BDD possibles (Écho) : même slug, la plus haute compte
(`PTUDamageCheck#prepareStatistic` garde maintenant le **meilleur** modificateur d'une clé de cumul,
et non plus le premier). 28 Capacités :

| Capacité | Choix |
|---|---|
| Poursuite | BDD 8 — Réaction : un adversaire adjacent s'est éloigné de la mêlée avec vous avant que vous ayez joué ; vous vous êtes déplacé à portée de mêlée et lancez Poursuite |
| Assurance | BDD 12 — la cible a déjà subi des dégâts d'une Capacité durant cette manche (une fois par Scène et par cible) |
| Karma Beam | BDD 14 — le lanceur a subi des dégâts d'une Capacité super efficace depuis la fin de son dernier tour |
| Lash Out | BDD 15 — le lanceur a perdu des Niveaux de Combat à cause d'une autre source que lui-même depuis la fin de son dernier tour (une fois par Scène et par adversaire) |
| Avalanche | BDD 12 — la cible a infligé des dégâts au lanceur durant cette manche |
| Revenge | BDD 12 — la cible a infligé des dégâts au lanceur durant cette manche |
| Barreling Charge [CR] | BDD 11 — le lanceur s'est déplacé (Shift) avant d'utiliser cette Capacité |
| Brine | BDD 13 — les Points de Vie de la cible sont sous 50 % |
| Facade | BDD 14 — le lanceur est affecté par une Affliction de Statut persistante |
| Façade | BDD 14 — le lanceur est affecté par une Affliction de Statut persistante |
| Fickle Beam | BDD 16 — le d10 lancé avant l'attaque donne 8 ou plus |
| Hex | BDD 13 — la cible a une Affliction de Statut (une fois par Scène) |
| Infernal Parade | BDD 12 — au moins une cible a une Condition de Statut (une fois par Scène) |
| Payback | BDD 10 — la cible a touché le lanceur avec une Capacité de dégâts au tour précédent |
| Perplex | BDD 13 — la cible est Confuse |
| Psyblade | BDD 12 — le lanceur se trouve sur un Terrain Électrique |
| Retaliate | BDD 14 — un allié a été mis K.O. par une Capacité de dégâts de la cible durant les 2 dernières manches |
| Smelling Salts | BDD 14 — la cible est Paralysée (la Paralysie est guérie) |
| Temper Flare | BDD 15 — la dernière Capacité du lanceur au tour précédent a raté, n'a affecté aucune de ses cibles ou n'a pas pu être utilisée |
| Trépignement | BDD 15 — la dernière attaque du lanceur a échoué ou raté |
| Tornade | BDD 8 — la cible est dans les airs suite à Rebond, Vol ou Chute Libre (la Portée est ignorée) |
| Twister | BDD 8 — la cible est en l'air suite à Bounce, Fly ou Sky Drop au-dessus de l'explosion (la Portée est ignorée) |
| Venoshock | BDD 13 — la cible est Empoisonnée |
| Wake-Up Slap | BDD 10 — la cible est Endormie (le Sommeil est guéri) |
| Wind Shear | BDD 10 — la cible n'a pas encore agi durant cette manche |
| Acrobatics | BDD 11 — le lanceur ne tient aucun objet |
| Echo | BDD 8 — Écho a été utilisé par un autre Pokémon ou Dresseur de la Rencontre à une manche précédente (+4) ; BDD 12 — Écho a été utilisé par un autre Pokémon ou Dresseur de la Rencontre durant les deux manches précédentes (+8) |
| Éclair Croix | BDD 13 — Flamme Croix a été utilisée ce tour ou le précédent par un participant de la Rencontre (+3) |

Non couvertes : les Capacités à BDD « X, See Effect » (Round, Relâche, Frustration, Retour,
Magnitude, Nœud Herbe, Essorage, Presse, Punishment, Tacle Lourd, Behemoth Bash…), dont la BDD de la fiche
n'existe pas ou dépend d'un compteur par cible ; Drag Under, Sky Drop, Solar Beam, Terrain Pulse
et Weather Ball (leur type ou leur déroulé change aussi).

Limites : « une fois par Scène », « guérit la Paralysie / le Sommeil » sont écrits dans le libellé,
non appliqués.

### 13.3 Migration 0.121

`Migration121Rules` (`migration/data/rules-121.js`, générée avec le lot), sur le modèle de 0.120 : une
copie de ces Capacités sur un acteur, dont les règles n'ont pas été modifiées, reçoit les nouvelles
règles. Les copies de Rollout / Ice Ball posées avant le lot gardent leur ancien Effet (le slug
partagé) : seul Rollout les retire.

### 13.4 Vérifications

`test-d100.mjs` (4 tests ajoutés : migration, libellés / valeurs des cases, compteurs, `RemoveEffect`)
et `test-training.mjs` passent. Import simulé de `pe-bdd-choix` sur une copie des packs du poste :
33 Capacités et 2 Effets corrigés, 2 Effets créés, 0 conflit ; second passage sans effet.
Vérificateur : aucun message sur les documents du lot. Non testé dans Foundry.

### 13.5 À regarder dans Foundry

1. Migration 0.121 au lancement.
2. Poursuite : la fenêtre du jet de précision montre « BDD 8 (au lieu de 4) — Réaction : … » ; cochée,
   les dégâts sont lancés en BDD 8 ; décochée, en BDD 4.
3. Taillade : un coup qui touche et inflige des dégâts → « Effet : Compteur de Taillade » sur le lanceur ;
   deuxième utilisation BDD 8, troisième 12, quatrième 16 ; un jet qui rate : les Effets disparaissent.
4. Echo : deux cases, cocher les deux = BDD 12 (pas 16).

## 14. Numérotation, catégorie « Capacités de <Classe> » (13/12/2026, lot `pe-classes-numerotation`, schéma 0.122)

### 14.1 Données

| Changement | Documents |
|---|---|
| Traits numérotés « <Traits nécessaires><lettre> - Nom » (lettre seulement s'il y en a plusieurs) | 35 Traits |
| Classes (nom sans numéro), emplacement gratuit, Traits listés par condition de déblocage | 7 Classes |
| Capacités de Trait en type `Untyped`, avec `flags.pe.traitClass` | 20 Capacités (dossier « Traits PE ») |

Seul le Trait de base (aucun prérequis) porte « 00 - » ; la Classe n'est pas numérotée.
Les Capacités que les Traits apprennent sans les créer (Bluff, Choc Mental, Télékinésie,
Rengorgement, les 5 de Manipulation de l'Attention) sont des entrées communes du compendium : leur
type ne change pas. Règles de rédaction : guide de rédaction 1.2, 1.3 et 6.4.

### 14.2 Code

| Changement | Fichiers |
|---|---|
| Catégorie « Capacités de <Classe> » dans le bloc Capacités des deux fiches, absente s'il n'y en a pas ; sur un Pokémon, hors Naturelles / Techniques et sans emplacement | `actor/class-moves.js` (nouveau, pur), `actor/character/sheet.js`, `actor/pokemon/sheet.js`, les deux gabarits compacts, `item-display-partial.hbs` (`hide-add`), `PTU.Epopee.Sheet.ClassMovesTitle` |
| Le numéro est ignoré pour rattacher un Trait à sa Classe (création, édition, glisser-déposer) et dans le suffixe « [origine] » d'un objet donné | `item/feat/numbering.js` (nouveau), `item/feat/document.js`, `rules/rule-element/grant-item/rule-element.js` |
| Migration 122 : copies sur les acteurs (noms, emplacement gratuit, liste de la Classe si elle n'a pas été modifiée, type et Classe des Capacités) | `migration/migrations/122-classes.js`, `migration/data/classes-122.js` (générée avec le lot), `migration/runner/base.js` |
| Vérificateur : numéro des Traits, Classe sans numéro et gratuite, Capacité de Trait `Untyped` | `scripts/check-content.mjs` |

En Mode Concours, le tableau garde toutes les Capacités ensemble.

### 14.3 Vérifications

`test-classes.mjs` (nouveau, 5 cas) et `test-d100.mjs` passent. Import simulé sur une copie des
packs du poste : 42 Traits et Classes et 20 Capacités corrigés, 0 conflit ; second passage sans
effet. Vérificateur : 0 erreur, 0 avertissement sur les 62 documents obtenus. Gabarits rendus avec
Handlebars. Non testé dans Foundry.

### 14.4 À regarder dans Foundry

1. Migration 0.122 au lancement.
2. Dresseur Intello : « Intello » ne prend pas d'emplacement ; ses Capacités sont sous
   « Capacités d'Intello », dans le bloc qui tourne avec les compétences et l'inventaire.
3. Ajouter un Trait à un Dresseur qui a la Classe : il se range sous elle.
4. Un Trait qui donne une Capacité d'un autre nom (Toucher Mental → Choc Mental) : suffixe
   « [Toucher Mental] », sans numéro.

### 14.5 Correctif : noms de Classe et élision (lot `pe-classes-sans-numero`, schéma 0.123)

Les 7 Classes perdent le « 00 - » (`Migration123ClassNames` pour les copies des acteurs) ; le titre de
la catégorie s'élide (« Capacités d'Intello », « d'Éleveur », « de Ranger » : `needsElision`,
`PTU.Epopee.Sheet.ClassMovesTitleElided`). À importer après `pe-classes-numerotation`.

## 15. Capture : plus c'est haut, mieux c'est (13/12/2026, lot `pe-capture`, schéma 0.124)

Le lancer de Poké Ball (§11.1) était déjà dans ce sens ; le jet de capture restait celui de PTR,
à faire **sous** un seuil. Il se lit maintenant comme les autres jets.

| | Avant | Maintenant |
|---|---|---|
| Jet | 1d100 - niveau du Dresseur - Ball | 1d100 **+** niveau du Dresseur **+** Ball **+** bonus |
| Seuil | 100 + modificateurs de la cible | Difficulté : **1** + modificateurs de la cible (positif = plus dur) |
| Réussite | jet ≤ seuil, ou 1 ou 100 naturel | jet **≥** difficulté, ou **95+** naturel |
| « Nombre de jets », Fortune | le plus bas gardé (« Nombre de jets ») | le plus haut gardé |

La somme donne les mêmes chances qu'avant (vérifié face par face dans `scripts/test-capture.mjs`).
Ce qui change : un dé naturel de 95 à 100 capture d'office (6 % au minimum), et un 1 naturel ne
capture plus d'office.

Difficulté : 1 ; + 2 × niveau ; PV (> 75 % : +30 ; 50 à 75 % : +15 ; 25 à 50 % : 0 ; < 25 % : -15 ;
1 PV : -30) ; -5 par évolution restante ; chromatique +10 ; légendaire +30 ; statut persistant -15,
autre statut -8 ; MdS de la cible × 2.

Sur la cible, seul le selector `capture-dc` compte désormais (`all` et `capture-roll` s'ajoutaient au
seuil : un bonus de la cible à ses propres jets la rendait plus facile à capturer).

Données (lot `pe-capture`) : Poké Balls (`system.modifier` et règles), Lock Case, Shadow Scope, Type
Study Manual, Acquired Knowledge, Effet « Capture DC: Legendary », textes des objets, Traits et
références, journal « Capturing Pokémon ». **Capture Expert** valait +1 sur le d100 (le +1 de PTR sur
d20) : il vaut +5. `import` accepte maintenant les correctifs de pages de journal.

`Migration124Capture` retourne les mêmes valeurs sur les acteurs et les objets du monde, règles
maison comprises.

Restent à la main : le +10 au jet de capture sur un lancer critique (règle PTR, jamais automatisée),
la portée de critique de Capture Expert, les Balls Heavy, Quick et Timer (valeur qui change selon la
cible ou la manche).

## 16. Initiative et ordre du tour (13/12/2026, lot `pe-initiative`, schéma 0.125)

Les Capacités, Talents, Traits et objets qui déplacent un combattant sont automatisés. Fonctionnement,
table par Capacité et arbitrages à confirmer : [initiative-ordre-du-tour.md](../initiative-ordre-du-tour.md).

- **Décision** : en cas de doute sur la durée, jusqu'à la fin du combat.
- **Code** : `combat/turn-order.js` (calcul), `combat/turn-actions.js` (actions, relais MJ), suivi de
  combat (mention, saisie du MJ, retrait).
- **Données** (lot `pe-initiative`) : 10 Capacités, 1 manœuvre, 9 Talents, 1 Trait, 2 objets, 6 Effets
  (4 nouveaux) ; textes précisés (Après Vous, À la Queue, Speed Swap, Sous les feux…).
- **Acteurs** : `Migration125TurnOrder` reporte les actions sur les copies ; un texte ou des règles
  retouchés à la main sont laissés tels quels.
- **Vérifié** : les tests du dépôt, import simulé du lot sur une copie des packs (aucun conflit),
  `check-content.mjs` (0 erreur, 0 avertissement). **Non vérifié** : en jeu, dans Foundry.

À faire : Foundry fermé, `.\scripts\pack-tools\pack.ps1 import pe-initiative` (après les lots de Classes
et `pe-capture`), puis ouvrir le monde pour la migration.
