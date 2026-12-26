# Index de référence : intégrer du contenu dans Pokémon Épopée

Où trouver quoi pour ajouter des Traits, Capacités, Talents, Aptitudes ou Effets avec leur
automatisation. Les numéros de ligne correspondent au commit `b69608a` augmenté des
modifications du lot `pe-classes-base` v2 (29/11/2026).

Guides : [guide-redaction-effets.md](guide-redaction-effets.md) (lexique, recettes texte → règles),
[guide-regles.md](guide-regles.md) (champs Path / Selectors / Value / Predicate),
[guide-capacites.md](guide-capacites.md) (compendium Moves, Capacités communes, extract / compile).

---

## 1. Ce qui est long à assimiler

Classé du plus coûteux au moins coûteux à comprendre.

1. **Le chemin d'une règle jusqu'au jet.** Une règle n'agit pas quand on la lit : elle dépose une
   fabrique dans `actor.synthetics` (`statisticsModifiers`, `applyEffects`, `ephemeralEffects`)
   pendant la préparation de l'acteur, puis chaque jet reconstruit sa liste de *selectors* et va
   chercher ces fabriques (`extractModifiers`). Pour savoir si un modificateur s'applique, il faut
   donc connaître : le hook de la règle (`beforePrepareData`, `onApplyActiveEffects`…), les
   selectors construits par le jet (différents pour précision, dégâts, compétence), et le test du
   prédicat contre des options de jet qui ne sont pas les mêmes à la préparation et au jet.
2. **À qui s'applique une règle.** Par défaut à l'acteur qui porte l'objet. Une règle d'un objet du
   Dresseur marquée `"scope": "party"` est recopiée sur chaque Pokémon de son équipe
   (`PTUPokemonActor#preparePartyRuleElements`), le Dresseur étant lu dans le dossier du Pokémon,
   ses drapeaux puis son propriétaire (`actor/pokemon/party.js`) ; `GrantItem`, `TempHP` et `ChoiceSet`, qui
   agissent à la création, ne se propagent pas : pour eux, un Effet posé sur le Pokémon.
3. **La double couche PTR / Épopée.** Le système est un fork de PTR : une partie du code suit
   encore PTR (évasions physique/spéciale/vitesse, STAB sur la base de dégâts), une autre la
   remplace (d100, Esquive (ESQ) unique, STAB en valeur fixe, compétences en d20+10). Les
   commentaires `Epopee:` marquent les remplacements. Depuis le schéma 0.116, les seuils, CA, taux
   de critique et portées d'effet des données sont en points de d100 (`migration/d100.js`) ; depuis
   0.117, les évasions de PTR des données sont devenues l'Esquive (ESQ) ; depuis 0.118, leurs bonus
   de précision sont des MdS de Précision (un dé par MdS) ou des valeurs d100 (rapport §10) ; 0.119
   donne ses règles à Frost Slash (rapport §11) ; 0.120 celles de Motivation Solaire et d'Atout
   (rapport §12) ; 0.121 les compteurs et les choix de Base de Dégâts (rapport §13).
4. **Les valeurs injectées et leurs limites.** `{actor|…}`, `{item|…}`, `{rule|…}` sont résolues
   dans les labels, selectors, chemins, prédicats, valeurs et le `slug` d'un `FlatModifier` ; un prédicat
   objet est modifié en place à la résolution ; une valeur texte passe par
   `Roll.replaceFormulaData` puis `Roll.safeEval` (fonctions `Math` disponibles).
5. **Le cycle de création d'un objet.** `PTUItem.createDocuments` instancie les règles et appelle
   `preCreate` (ChoiceSet affiche son choix, GrantItem ajoute l'objet donné à la création), puis
   `_onCreate` appelle `onCreate` (TempHP). La suppression passe par `processGrantDeletions`
   (cascade / détachement / restriction).
6. **Les packs LevelDB.** La base est la source de vérité, le JSON extrait n'est qu'une copie de
   travail ; `compile` supprime les entrées absentes du dossier. D'où l'import additif
   (`pack.ps1 import`). **Ne jamais commiter un pack pendant que LevelDB fusionne ses
   fichiers** (Foundry ouvert, ou import pas encore terminé) : le commit emporte des `.ldb` à
   moitié écrits ou orphelins. Foundry les efface sans rien dire au démarrage, mais l'outil
   de gestion des compendiums de l'équipe casse dessus (incident du 12/2026). Depuis le
   20/12/2026, `import` et `compile` compactent puis vérifient le pack (`check-pack.mjs`) et
   échouent bruyamment ; `.\pack.ps1 check all` le vérifie à la main ; le hook
   `scripts/git-hooks/pre-commit` refuse le commit (à activer une fois :
   `git config core.hooksPath scripts/git-hooks`). Un import fait hors de `pack.ps1` (script
   ClassicLevel maison) doit finir par `compactAndClose` d'`import-docs.mjs`.
7. **Le texte libre.** Fréquences, portées, mots-clés et prérequis sont des chaînes que le code
   analyse à sa façon (premier entier d'une portée, jetons anglais avant le premier `-` d'une
   fréquence, mots-clés traduits via une table d'alias).
8. **Libellés et cumul.** `RuleElementPTU.reducedLabel` coupe tout ce qui précède « : » et une
   parenthèse finale. Deux modificateurs de même clé de cumul (`stackKey` : le slug explicite, ou
   slug + id de l'objet sans slug) ne s'additionnent pas : le meilleur de ceux qui s'appliquent
   compte (`calculateTotal`), l'autre reste affiché « non cumulable ».
9. **Créer chez quelqu'un d'autre.** Un client ne crée d'objet que dans un acteur qu'il possède ;
   pour la cible d'un joueur, passer par `createItemsOn` (relais MJ, `system/gm-relay.js`).
10. **Deux langues, un seul nom stocké.** Tout ce qu'un joueur voit existe en français et en
   anglais (règle du 20/12/2026). Le contenu garde son nom stocké (`_source.name`, d'où le slug et
   la clé du Pokédex) et porte ses traductions dans `flags.pe.i18n.<fr|en>` ; `PTUItem#prepareBaseData`
   affiche celle du client (`system/content-i18n.js`). Conséquences : comparer des noms avec
   `item.baseName` / `_source.name` ou un slug, jamais avec `item.name` seul ; dans un index de
   compendium, `entry.name` est localisé et `entry.peBaseName` garde le nom stocké. La recherche
   par l'autre nom est branchée sur la barre latérale, Quick Insert et le navigateur de compendiums.
   Détail : [guide-redaction-effets.md](guide-redaction-effets.md) §5.1.

---

## 2. Index par besoin

### 2.1 Données et compendiums

| Besoin | Où |
|---|---|
| Champs de chaque type d'objet / d'acteur | `template.json` |
| Liste des compendiums, dossiers | `system.json` (`packs`, `packFolders`) |
| Extraire, compiler, importer un lot | `scripts/pack-tools/pack.ps1`, `run-cli.mjs`, `import-docs.mjs` (documents, journaux avec leurs pages, marqueurs `_delete`, correctifs `_ops`) ; `docs/guide-capacites.md` §5 |
| Passage au d100 (conversion, migration) | `src/module/migration/d100.js`, `migration/migrations/116-d100.js` ; lot `packs/_import/pe-d100` |
| Esquive (ESQ) au lieu des évasions de PTR, textes au d100, règles fausses, bonus de précision | `migration/migrations/117-esquive.js`, `118-accuracy.js` (table `migration/data/accuracy-118.js`), `119-rules.js` (table `migration/data/rules-119.js`), `120-rules.js` (table `migration/data/rules-120.js`), `121-rules.js` (table `migration/data/rules-121.js`), `126-rules.js` (table `migration/data/rules-126.js`, effets secondaires, lot `pe-effets-secondaires`), `127-rules.js` (table `migration/data/rules-127.js`, critiques et portées d'effet, lot `pe-critique-portee`), tables générées avec le lot ; lots `packs/_import/pe-v3` (son README liste les valeurs et les Capacités), `pe-motivation-atout` et `pe-bdd-choix` |
| Capacités à précision 20 après le d100 | `docs/integration/d100-precision-20.md` |
| Lots de contenu à importer | `packs/_import/<lot>/<pack>/` |
| Pack sûr à commiter ? (MANIFEST, `.ldb` orphelins ou tronqués) | `scripts/pack-tools/check-pack.mjs` ; `.\pack.ps1 check <pack\|all>` ; hook `scripts/git-hooks/pre-commit` ; compaction après import : `compactAndClose` (`import-docs.mjs`) |
| Données The World of Pokémon (notes de recherche, alimentation, soins, précautions, comportement) | `scripts/twop/crawl-twop.mjs` (télécharge les 7 scripts de données du site, sortie `packs/_source/twop/twop.json`) ; lot `scripts/twop/build-species-lot.mjs` → `packs/_import/pe-recherche` (son README donne les règles) ; paragraphes ≤ 350 car. et résumés ≤ 250 : `scripts/twop/text.mjs`, tests `scripts/test-twop-text.mjs` |
| Noms et textes en français et en anglais (contenu) | `src/module/system/content-i18n.js` (affichage, index, recherche) ; table `scripts/i18n/names.json` → lot `pe-noms` (`scripts/i18n/build-names-lot.mjs`) ; textes d'espèces → lot `pe-recherche` ; mode d'emploi `scripts/i18n/README.md` |
| Textes écrits pour Pokémon Épopée (Teleta, légendaires) | `scripts/twop/authored/*.json` (lus par `build-species-lot.mjs`) |
| Ce que les joueurs voient d'une espèce non scannée | réglage monde `pe.speciesVisibility`, menu « Fiches d'espèce non scannées » : `src/module/apps/species-visibility/` |
| Fusion CT/CS → Capacités de Maîtrise (données) | `scripts/species/build-mastery-lot.mjs` → lot `pe-maitrise` |
| Vérifier un lot (structure + lexique) | `node scripts/check-content.mjs <dossier> --existing packs/_source/<pack>` |
| Livre de règles (joueurs et MJ) | chapitres `docs/livre-de-regles/NN-*.md`, tableaux calculés depuis le code entre `<!-- gen:nom -->` et `<!-- /gen -->` ; `node scripts/livre/build.mjs` met à jour les tableaux et écrit le lot `packs/_import/pe-livre-regles` (journal) ; tableaux `scripts/livre/tables.mjs`, HTML `markdown.mjs` ; tests `scripts/test-livre.mjs` ; questions ouvertes `docs/livre-de-regles/a-trancher.md` |
| Capacités communes (Lutte, Garde, Réaction) | `src/module/moves/common.js` |
| Rattachement Trait ↔ Classe | `src/module/item/feat/document.js:20` (`_preCreate`, par `sluggify(system.class)`) |
| Numéro d'un Trait de Classe (« 01a - ») | `src/module/item/feat/numbering.js` (`stripTraitNumber`) ; guide de rédaction 1.3 |
| Capacités issues d'un Trait (« Capacités de <Classe> ») | `src/module/actor/class-moves.js` (chaîne `grantedBy`, sinon `flags.pe.traitClass`) ; `actor/character/sheet.js`, `actor/pokemon/sheet.js`, gabarits compacts ; tests `scripts/test-classes.mjs` |
| Slug d'un objet | `src/module/item/base.js:18` ; algorithme `src/util/misc.js` (`sluggify`, accents conservés) |
| Mots-clés multilingues | `src/module/keywords/index.js` ; table `PTU.Epopee.Keywords` dans `static/lang/*.json` |
| Libellés FR (compétences, types, statuts) | `static/lang/fr.json` (`PTU.Skills`, `PTU.Type`, `PTU.Epopee.*`) |

### 2.2 Règles d'automatisation

| Besoin | Où |
|---|---|
| Registre des règles | `src/module/rules/index.js` |
| Base commune : injection, valeurs, prédicat, label | `src/module/rules/rule-element/base.js` (`test` :212, `resolveInjectedProperties` :235, `resolveValue` :289, `reducedLabel` :112, `scope` dans le constructeur) |
| Modificateur fixe (`FlatModifier`) | `rule-element/flat-modifier.js` (`stackable`, `variable`, `isManual`, slug injecté) |
| Règles d'équipe (`scope`) | `rule-element/base.js` (constructeur), `actor/pokemon/document.js` (`partyTrainer`, `preparePartyRuleElements`), `actor/pokemon/party.js` (`resolvePartyTrainer` : dossier → drapeaux → propriétaire), `scripts/hooks/trainer-pokemon-sync.js` (rafraîchissement : objets, dossier, propriétaire, dossiers, personnage du joueur) |
| Recharger des usages (`ResetUses`) | `rule-element/reset-uses.js` |
| Donner un objet (`GrantItem`) | `rule-element/grant-item/rule-element.js` (clé `allowduplicate`, alias `allowDuplicate` dans le constructeur ; éditeur `item/sheet/rule-elements/grant-item-form.js`, renommage `[Trait]` :102, sauf même nom) ; suppressions `grant-item/helper.js` |
| Choix (`ChoiceSet`) | `rule-element/choice-set/rule-element.js` (`#setDefaultFlag` :193 retire les accents du flag) ; fenêtre `choice-set/prompt.js` |
| Appliquer un effet (`ApplyEffect`) | `rule-element/apply-effect.js` (seuil d100 + portée d'effet) ; déclenché par `src/module/item/move/document.js` (`use` :140, `_applyRuleEffects`) et `src/module/message/damage.js:185` ; création via `system/gm-relay.js` |
| Effet le temps d'un jet (`EphemeralEffect`) | `rule-element/ephemeral-effect.js` |
| Modifier un champ (`ActiveEffectLike`) | `rule-element/ae-like.js` (modes, phases) |
| PV temporaires (`TempHP`) | `rule-element/temp-hp.js` (`onCreate`, `removeOnDelete`) |
| Option de jet (`RollOption`) | `rule-element/roll-option.js` (`toggleable` : case de la fenêtre de jet, `toggleFor` ; choix de Base de Dégâts : guide de rédaction 6.9 ; `domain` accepte `{item\|id}`) ; cases proposées et ajoutées au jet : `system/check/check.js` (`collectToggles`, `applyToggles`), `dialogs/dialog.js` (`CheckDialog`), taux de critique recalculé : `attack.js` (`applyToggles`) |
| Capacités et Talents automatisés (`MoveEffect`, `MoveVariant`, `MoveDamageBase`, `MassApplyEffect`) | `docs/guide-automatiser-une-capacite.md` (§5 Talents, §6 côté code) ; `rule-element/move-effect.js`, `src/module/moves/outcomes.js`, `variants.js`, `damage-base.js` ; Talents, schéma 0.131 : `migration/migrations/131-talents.js` (table `migration/data/talents-131.js`), lots `pe-talents-auto` puis `pe-capacites-auto-2` ; tests `scripts/test-move-effects.mjs`, `scripts/test-move-rules.mjs` |
| Prédicats (`and`, `or`, `gte`…) | `src/module/system/predication.js` |
| Préparation des synthetics | `src/module/actor/base.js:388` (`prepareSynthetics`) ; `src/module/rules/helpers.js` (`extractModifiers`, `extractApplyEffects`) |
| Cycle création / suppression des règles | `src/module/item/base.js:214` (`createDocuments` → `preCreate`), `:340` (`_onCreate` → `onCreate`) |

### 2.3 Jets et fenêtres

| Besoin | Où |
|---|---|
| Selectors d'une Capacité (précision) | `src/module/actor/base.js:1125` (`prepareAttack`) : `<id>-attack`, `<slug>-attack`, catégorie, type, fréquence, `attack-roll`, `attack`, `all`, `melee/ranged/self-attack` |
| Selectors d'un jet de compétence | `src/module/actor/base.js:1301` (`prepareSkill`) : `all`, `check`, `skill-check`, `skill-<clé>` |
| Jet de précision (d100, Esquive, critiques) | `src/module/system/check/attack.js` (mot-clé Soutien `isSupportFor` :23, Esquive et ses dés de MdS dans `execute`, dés de MdS de Précision `extraDice` dans `prepareModifiers`) ; formule `system/check/check.js` (`withExtraDice`) ; CA lue par `src/module/item/move/accuracy.js` (`moveAc` : `--`, `None`, vide = pas de jet) |
| Jet de dégâts (formule Épopée, STAB) | `src/module/system/check/damage.js` (`prepareModifiers` :72, `epopee-stab` :99, `system.stab` ; Base de Dégâts : une valeur par clé de cumul dans `prepareStatistic`) |
| Attaque résolue (domaines `<id>-resolved` et, si personne n'est touché, `<id>-missed` ; Atout, compteurs de Base de Dégâts) | `src/module/item/move/document.js` (`resolveUse` : `RemoveEffect` puis `ApplyEffect` d'origine) ; règle `rules/rule-element/remove-effect.js` (`RemoveEffect`), `rules/helpers.js` (`extractRemoveEffects`), `actor/base.js` (`synthetics.removeEffects`) ; appelé par `PTUDamageCheck#afterRoll` et `PTUAttackCheck#afterRoll` (aucune cible touchée, ou Capacité sans dégâts) |
| Jet de compétence (dés d20 + 10/rang) | `src/module/system/check/skill.js` ; `src/module/skills/config.js` ; options de jet de l'appelant : `actor/base.js` (`prepareSkill`, `extraRollOptions`) |
| Modificateurs : cumul, choix du joueur, valeur saisie | `src/module/actor/modifiers.js` (`StatisticModifier` :210, `calculateTotal` :269, `pickStackingModifiers`) ; `src/module/system/check/dialogs/modifier-rows.js`, `dialog.js` ; `static/templates/chat/check/check-modifiers-dialog.hbs`, `chat/damage/damage-modifiers-dialog.hbs` |
| Constantes de combat (STAB, d100, critiques en points de d100, MdS) | `src/module/combat-math/config.js` (`critFaces`), `formula.js` |
| Options de jet d'une Capacité (`move:contest:<style>`…) | `src/module/item/move/document.js` (`prepareBaseData`) |
| Lancer de Poké Ball (PRE et ses dés contre CA 15 + Esquive (ESQ) et ses dés) | `src/module/item/item/pokeball.js` (`POKEBALL_THROW_AC`, `throwDifficulty`, `_createAction`) ; dés ajoutés au d100 : `system/check/check.js` (`PTUCheck.roll`, `context.extraDice`) |
| Jet de capture (1d100 + bonus ≥ difficulté) | `src/module/system/capture.js` (pur), `item/item/pokeball.js` (`action.capture`), schéma 0.124 (`migration/capture-124.js`), tests `scripts/test-capture.mjs` |
| Précision (PRE) / Esquive (ESQ) | `src/module/stats/secondary.js` (clé interne `esquive` ; total = base + mod, MdS à part : `secondaryStages`) ; dés de MdS `combat-math/formula.js` (`mdsTerm`, `MDS_DIE_BY_LEVEL`) |
| Total d'une statistique | `src/module/actor/helpers.js:154` (`calculateStatTotal`) |

### 2.4 Usages, effets, statuts

| Besoin | Où |
|---|---|
| Lecture des fréquences (anglais, français, `1/tour`) | `src/module/usage/frequency.js:56` (`parseFrequency`) |
| Compteurs d'usages, recharges | `src/module/usage/engine.js` (`TRACKED_TYPES` dont `feat`, `spendUse` :46, `resetUses` :118, `refreshEotUses`, `refreshTurnUses`) ; `scripts/hooks/usage.js` ; Trait : `item/feat/document.js` (`roll`) |
| Ordre du tour (placements, Distorsion, Après Vous…) | `src/module/combat/turn-order.js` (pur), `turn-actions.js` (`flags.pe.turnAction`, relais MJ), `document.js`, `tracker.js` ; `docs/initiative-ordre-du-tour.md` ; migration 0.125 ; tests `scripts/test-turn-order.mjs` |
| Durées et expiration des effets | `src/module/item/effect-types/base.js` |
| Statuts, Pièges, Manteaux : effets par résultat | `src/module/statuses/definitions.js` (bandes Aucune → Complète par slug de condition, ex. `burned`, `flame-dance`, `mist-coat`), seuils et constantes `config.js`, calculs purs `roll.js`, `apply-effect.js`, `duration.js` ; tests `scripts/test-status-engine.mjs` |
| Statut déjà présent quand on le repose | `src/module/statuses/definitions.js` (`whenReapplied` : prolongé, intensité +1 ou inchangé), appelé par `item/base.js` (`createDocuments`), comparaison par slug |
| Jets de statut (début du tour) | `src/module/statuses/engine.js` (`runStatusResistances` : pop-up de sacrifice d'Actions, un jet par statut, PV appliqués en dégâts fixes ; appelé par `combat/combatant.js` `startTurn`) ; fenêtre de jet `src/module/system/check/status.js` (`PTUStatusCheck`, selectors `status-check`, `status-<slug>-check`, options `status:<slug>`, `status:kind:<kind>`, `status:sacrifice:<action>`) ; boutons de fiche `src/module/statuses/sheet-buttons.js` (en-tête « Jets de statut » et « Rappel », dé de la liste des statuts dans `partials/item-display-partial.hbs`) ; lien « Passer tous les statuts » dans la pop-up |
| Résultat du dernier jet de statut (malus de compétence de Paralysie, Peur) | `flags.pe.status.band` écrit par `engine.js` ; option de jet `status:<slug>:<bande>` posée par `item/effect-types/condition/document.js` (`prepareActorData`) |
| Statistique divisée par 2 (Paralysie : Vitesse) | `system.stats.<stat>.halved` (+1 par division, règle `ActiveEffectLike` `add`) lu par `actor/helpers.js` (`calculateStatTotal`, avant `preStage`) ; tests `scripts/test-stat-halving.mjs` |
| Capacité donnée par un statut (Nuée de Poudre → Détonation de Poudre) | `flags.pe.statusAction` de la Capacité, lu par `item/move/document.js` (`use`) → `statuses/engine.js` (`runStatusAction`) |
| Icônes de statut du HUD (dont Peur, Engelure) | `src/scripts/config/effects.js` (`statusEffects`, l'id = slug de la fiche du compendium) ; images `static/images/conditions/` |
| Dégâts de fin de tour (Brûlure, Engelure), Sécrétion prolongée, clone de Clonage | `item/effect-types/condition/document.js` (`onTurnEnd`, `_preCreate`, nom « Clonage (12 PV) » dans `prepareBaseData` via `valueUnit` de `definitions.js`) ; `actor/base.js` (`applyDamage`, bloc Clonage) |
| Fiches des statuts | compendium Effets, dossiers Conditions → Statuts / Pièges / Manteaux ; Capacités, dossier « Statuts PE » ; lot `packs/_import/pe-statuts` (généré, README) |
| Pokémon : Dresseur, Loyauté, Moments d'Éclat | `src/module/actor/pokemon/document.js:42`, `pokemon/sheet.js` (`.loyalty-cell`, `.moment-create`) |
| Entraînement | Règles `src/module/actor/pokemon/training.js` (types, DD, bonus spontanés, `hasExtraTrainingRoll`) ; jet `src/module/system/check/training.js` (`runTraining`, selectors `training-check` et `training-<type>-check`, rappel de Motivation Solaire dans `resultHtml`) |
| Message Finis-le ! | `src/module/message/damage.js` (`notifyFinishThem`, Dresseur = `partyTrainer`) |
| Carte d'un objet dans le chat (texte HTML, bouton « Utiliser ») | `src/module/item/base.js` (`sendToChat`) ; `static/templates/chat/chat-items.hbs` ; couleurs claires / sombres `static/css/main.less` (bloc « chat card colours », variables `--pe-chat-*`, recopié dans `main.css`) ; icône d'une Capacité sans CA ni DB → carte : `actor/base.js` (`prepareAttack`) |
| Migrations d100 / Esquive (ESQ) / règles | `src/module/migration/d100.js` (`convertItemToD100`, `convertItemEvasionToEsquive`), `migrations/116-d100.js`, `migrations/117-esquive.js`, `118-accuracy.js`, `119-rules.js`, `120-rules.js`, `121-rules.js` ; tests `scripts/test-d100.mjs` |
| Déplacements du Dresseur | `src/module/actor/character/capabilities.js` (`modifiers.capabilities.all`) |
| Navigation / voyage | `src/module/travel/navigation.js` (`performNavigationRoll`, options `travel:*`) |
| Socket du système | `src/module/travel/socket.js` (`onSocket`, `emitSocket`) ; relais MJ `src/module/system/gm-relay.js` |

### 2.5 Fiches

| Besoin | Où |
|---|---|
| Fiche de Trait | `static/templates/item/feat-sheet.hbs` (affiche `referenceEffect` sous la description) |
| Fiche de Capacité | `static/templates/item/move-sheet.hbs` (fréquence et portée en texte libre) |
| Données de fiche commune | `src/module/item/sheet/sheet.js` |
| Fiche Dresseur : Traits, points | `src/module/actor/character/sheet.js` (Traits non `free` décomptés ; les Classes sont `free`) |
| Fiche d'espèce (Aperçu / Inné / Progression, colonne Gameplay MJ sur tous les onglets, CT/CS + Maîtrise fusionnées) | `static/templates/item/species-sheet.hbs`, `src/module/item/species/sheet.js` ; libellés et paragraphes `src/module/item/species/labels.js` ; style `static/css/species.css` ; champs `snippet`, `research`, `gameplay` dans `template.json` |
| Capacité garantie d'un Pokémon sauvage | `system.gameplay.guaranteedMoves` ; `src/module/actor/pokemon/guaranteed-moves.js` (appelé par `generator.js`, `wild = false` pour l'équipe d'un PNJ) ; tests `scripts/test-guaranteed-moves.mjs` |
| Pokédex commun à la table | `src/module/apps/dex/shared-dex.js` (réglage monde `pe.pokedex`, relais MJ par socket `dex.set`, fusion des anciens Pokédex de Dresseur au premier lancement) ; fenêtre `src/module/apps/dex/sheet.js`, `static/templates/apps/dex-sheet.hbs` ; tests `scripts/test-shared-dex.mjs` |
| Info-bulle du résumé d'un objet référencé (liens @UUID, listes d'espèce, Pokédex) | `src/scripts/hooks/snippet-tooltips.js` ; info-bulles construites au survol : `registerLazyTooltip` dans `src/module/item/move/tooltips.js` |

---

## 3. Recettes rapides

- **Bonus situationnel** : `FlatModifier` + prédicat contenant `manual` ; `slug` explicite si
  plusieurs choix s'excluent, sans slug s'ils doivent s'additionner (guide de rédaction 6.3).
- **Bonus à valeur variable** : `"variable": true` (champ dans la fenêtre de jet).
- **Action limitée** : Capacité `Status`, `ac: "0"`, `Range 15`, fréquence `Daily x3 - Standard
  Action`, donnée par `GrantItem` ; effet via `ApplyEffect` (6.4) ; Trait en `Static`.
- **« Vos Pokémon … »** : règle `"scope": "party"` sur l'objet du Dresseur ; un Effet seulement
  s'il faut donner un objet (6.1).
- **Choix à l'acquisition** : `ChoiceSet` (flag ASCII) + valeur `{item|flags.pe.rulesSelections.<flag>}`.
- **Corriger un document existant** : `{"_key", "_id", "_ops": [{"path", "expect", "set"}]}` dans
  le lot (un fichier par document, ou un tableau de documents dans un fichier) ; retirer un
  document : `{"_key", "_id", "_delete": true}`.
- **Livraison** : JSON dans `packs/_import/<lot>/<pack>/`, `node scripts/check-content.mjs`,
  Foundry fermé, `.\scripts\pack-tools\pack.ps1 import <lot>` (compacte et vérifie le pack),
  `.\scripts\pack-tools\pack.ps1 check all`, puis commit des `.ldb` — jamais Foundry ouvert.
