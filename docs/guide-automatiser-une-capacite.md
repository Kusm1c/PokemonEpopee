# Automatiser une Capacité depuis FoundryVTT

Tout se fait dans l'onglet **Règles** de la fiche de la Capacité. Trois règles couvrent la plupart des cas, sans sélecteur à écrire ni Effet à créer d'abord.

| Je veux… | Règle |
|---|---|
| un statut, des MdS, des PV, une guérison, un Climat, un piège, un Mur | **Effet de Capacité** (`MoveEffect`) |
| « Physique ou Spéciale », « du Type de votre choix », plusieurs formes | **Variante de Capacité** (`MoveVariant`) |
| une Base de Dégâts qui dépend du poids, des PV, d'un dé, d'un compte | **Base de Dégâts calculée** (`MoveDamageBase`) |

## 1. Effet de Capacité

En trois choix : **quand**, **à qui**, **quoi**.

1. *Moment* : quand elle touche, quand elle est utilisée (touche ou rate), ou quand elle ne touche personne. « Sur 70+ » : écrivez 70. La Portée d'Effet du lanceur s'ajoute d'elle-même.
2. *À qui* : la cible ou le lanceur.
3. *Quoi* : un statut, des MdS, des PV… Plusieurs à la fois si besoin.

| Texte | Réglage |
|---|---|
| Brûle sur 90+ | sur 90, Cible, statut Brûlure |
| +2 MdS en Attaque | quand elle est utilisée, Lanceur, ATQ 2 |
| Récupère la moitié des dégâts infligés | Lanceur, PV `50` % des dégâts infligés |
| Contrecoup d'un tiers | Lanceur, PV `-@damage/3`, en PV |
| Perd des PV égaux au niveau du lanceur | Cible, PV `-@user.level`, en PV |
| Au choix : ATQ ou DÉF | deux règles avec le même texte dans « Au choix » |
| Lancez 1d6 : sur 1… | la même chose, avec « Au hasard » coché |
| Peut Brûler | « Demander avant » |
| Lance un Climat ou un Champ | glissez l'Effet du dossier Environnement sur la règle |

- Les Types immunisés à un statut sont gérés sans rien écrire (« Ignorer les immunités » pour passer outre).
- Sur un **Talent** ou un **Effet**, la règle vaut pour toutes les Capacités du porteur. Limitez-la avec la Condition : `move:type:fire`.
- Conditions utiles : `target:types:grass`, `self:condition:burned`, `weather:sunny`, `terrain:grassy`, `target:hp:half`, `target:ko`.

## 2. Variante de Capacité

Choisissez une liste toute prête (Physique ou Spéciale, n'importe quel Type, un Type du lanceur, selon le Climat, selon le Champ) ou « Ma propre liste… ». La question est posée avant le jet de précision, et tout le reste suit la variante choisie. La Capacité elle-même n'est pas modifiée.

- **Une fois pour toutes** : le premier choix est gardé sur cette copie (Puissance Cachée). « Choix fixé » permet de le changer.
- **Automatique** : prend le premier choix dont la condition est remplie, sans question.
- Un choix peut aussi changer la stat d'attaque (Big Splash, Tricherie) ou la défense visée (Choc Psy).

## 3. Base de Dégâts calculée

Une formule : `2*@target.weight`, `5+1d6`, `15-floor(@user.hpLostPercent/10)`. Avec des **Paliers** : `0=20, 10=15, 35=8`.

Si la formule contient `@ask`, le nombre est demandé au joueur, avec le texte de « Question » (alliés K.O., dégâts subis…). `@ask` marche aussi dans les PV d'un Effet de Capacité.

## 4. Garder la main

| Besoin | Où |
|---|---|
| Revenir sur ce qui vient d'être fait | bouton **Annuler** de la carte |
| Ignorer une règle sans la perdre | interrupteur à droite du titre de la règle |
| Tout faire à la main | réglage « Effets automatiques des Capacités » |
| Modifier l'automatisation d'un Pokémon | changez ses règles : elles sont à lui |
| Revenir aux règles du compendium | **Rétablir les règles d'origine**, en bas de l'onglet |
| Mettre à jour en masse | macro « Actualiser les objets liés aux compendiums » : colonne **Règles**. Des règles réécrites à la main y sont marquées « réécrit » et ne sont pas cochées |

## 5. Automatiser un Talent

Même onglet, même règle **Effet de Capacité**. Sur un Talent, elle vaut pour toutes les Capacités du porteur, et elle connaît cinq moments de plus :

| Moment | Le « Lanceur » est | La « Cible » est | Exemple |
|---|---|---|---|
| Quand le porteur est touché | le porteur | l'attaquant | Statik, Peau Dure, Motorisé |
| Quand le Talent est utilisé | le porteur | vos cibles | Intimidation, Hydratation |
| Au début / à la fin de son tour | le porteur | — | Turbo, Lunatique |
| Quand il entre en combat | le porteur | — | Épée du Fléau |

- **Alliés, adversaires ou tous autour** : le champ « À qui » demande alors un rayon en mètres. La condition parle d'eux avec `nearby:` (`nearby:condition:sleep`).
- **Fréquence** : un Talent à usages limités demande à son joueur avant d'agir, puis décompte une utilisation. Épuisé, il se tait. Un Talent à usages limités sans aucune règle a aussi un bouton « Utiliser » : il ne fait que décompter.
- **Bonus fixes** : ESQ, PRÉ, réduction de dégâts, dégâts, critique… dans le même Effet que les MdS, pour la même durée.
- **Stats qui dépendent du moment** : « meilleure stat », « ATQ de la Capacité », « DÉF de la Capacité ».
- **Échange de MdS** : copier, échanger ou inverser celles de la cible (Boost, Permugarde, Renversement).
- **Changer le Type des Capacités** (Peau Gelée) : une règle **Variante de Capacité** sur le Talent.

Conditions utiles quand le porteur est touché : `struck:damaged` (il a perdu des PV), `struck:critical`, `struck:inflicted:burned` (ce coup l'a brûlé), `move:range:melee`, `move:type:fire`. Quand il touche : `target:ko`, `hit:critical`, `hit:inflicted:poisoned`. Capacité précise : `move:slug:lick`.

### Protections : une règle « Option de jet » (`RollOption`, domaine `all`)

| Option | Effet | Exemple |
|---|---|---|
| `immunity:status:<statut>` | le statut n'est pas posé (tout état du compendium, `trapped` compris) | Insomnia, Fuite |
| `immunity:stages`, `immunity:stages:<stat>` | MdS que les autres ne peuvent pas baisser | Corps Sain, Hyper Cutter |
| `stages:answer:<stat>:<n>` | +n MdS quand un autre en baisse une | Acharné, Battant |
| `stages:double`, `stages:invert`, `stages:no-raise` | doublées, inversées, bloquées à la hausse | Simple, Contestation, Tension |
| `immunity:move:<mot-clé>` | la Capacité n'a aucun effet | Anti-Bruit (`sonic`), Envelocape (`powder`) |
| `immunity:hp-loss`, `immunity:hp-loss:<cause>` | pas de PV perdus : `weather`, `status`, `hazard` ou un statut | Garde Magik, Ignifugé |
| `immunity:recoil`, `immunity:heal` | pas de contrecoup ; pas de soin | Tête de Roc, Anti-Soin |
| `self:immunity:secondary` | ignore les effets « sur N+ » des attaques | Écran Poudre |
| `damage:cap:half` | jamais plus de la moitié des PV max d'un coup | Fermeté |
| `self:ignores:defensive`, `self:ignores:stages` | ignore les Talents Défensifs ; ignore les MdS adverses | Brise Moule, Inconscient |

Et aussi : `Effectiveness` de type `critical-hit`, valeur 0 (Armurbaston) ; `FlatModifier` sur `crit-damage-dice` (Sniper) ; `RemoveEffect` sur `attack-resolved` pour un Effet qui dure une attaque (Affilage).

### Ce qui reste à la main

112 Talents utilisés par des espèces n'ont pas de règle : priorités, redirections, annulations d'attaque, échanges de Talents ou d'objets, changements de forme, Bonus de Nourriture.

<details><summary>Liste</summary>

Fouille, Gloutonnerie, Ramassage (Pickup), Garde du corps (Bodyguard), Garde-Ami (Friend Guard), Farceur (Prankster), Embuscade (Ambush), Travail d'équipe (Teamwork), Prédiction, Délestage (Unburden), Miroir Magik (Magic Bounce), Calque, Electrodash, Récolte (Harvest), Cluster (Cluster Mind), Contrôle de probabilité (Probability Control), Pack Hunt, Fade loin (Fade Away), Lunchbox, Noyer dehors (Drown Out), Spinning Dance, Empower, Multi-Coups (Skill Link), Moins (Minus), Magnépiège (Magnet Pull), Polycéphalie (Polycephaly), Danseuse (Dancer), Plus, Illusion, Blur, Malice, Frein (Stall), Symbiose (Symbiosis), Pollution [Test Météo] (Pollution [Weather Playtest]), Brouillard matinal [Test Météo] (Morning Fog [Weather Playtest]), Poussée (Thrust), Brave Heart, Ice Shield, Pumpkingrab, Windvane [Test Météo] (Windvane [Weather Playtest]), Esprit Frappeur (Poltergeist), Noctem [Test Météo] (Noctem [Weather Playtest]), Tchernobyl (Chernobyl), Mûrissement (Ripen), Aura Inversée (Aura Break), Nerfs d'Acier (Stalwart), Combo Striker, Discretion, Force Mémorielle (Embody Aspect), Ruminant (Cud Chew), Arme (Weaponize), Canons d' argile (Clay Cannons), Pleine force (Full Force), Ombre (Overshadow), Weeble, Apprendre (Learn), Sway, Téra-Carapace (Tera Shell), Designer, Splendide cavalier (Splendorous Rider), Stormbringer, Chien de Garde (Guard Dog), Théorie des couleurs (Color Theory), Propulseur (Propeller Tail), Handyman, Poing Invisible (Unseen Fist), Feisty, Déclic Tactique (Stance Change), Gaz Inhibiteur (Neutralizing Gas), Prioguérison (Triage), Saisonnier (Seasonal), Mooch, Brise-Barrière (Screen Cleaner), Normalise (Normalize), Artiste graphique (Graphic Artist), Supermutation (Zero to Hero), Dent de Dragon (Dragon's Maw), Type Aura (X), Marée orbitale (Orbital Tide), Osmose (Power of Alchemy), Forest Lord, Système Alpha (RKS System), Opportuniste (Opportunist), Joueur d'équipe (Team Player), Bouclier-Carcan (Shields Down), Shell Cannon, Empiéter (Encroach), Expert Acier (Steelworker), Transistor, Pattes miel (Honey Paws), Quick Cloak, Batterie (Battery), Ancrée (Anchored), Wily, Amour Filial (Parental Bond), Receveur (Receiver), Révélation (Revelation), La marque du serpent (Serpent's Mark), Eventide, Fabulous Trim, Spectrum, Énergie juteuse (Juicy Energy), Bajoues (Cheek Pouch), Ramasse Ball (Ball Fetch), Armure Miroir (Mirror Armor), Tir Vif (Quick Draw), Shadowbringer [Test Météo] (Shadowbringer [Weather Playtest]), Régurgitation (Regurgitation), Commandant (Commander), Mini-nez (Mini-Noses), Général Suprême (Supreme Overlord), Tir Vif (Quickdraw).

</details>

## 6. Côté code

`src/module/moves/` : `outcomes.js` (exécution, carte, annulation), `variants.js`, `damage-base.js`, `formula.js`, `situation.js`, `placement.js`. Éditeurs : `item/sheet/rule-elements/move-rule-forms.js`. Une variante voyage dans l'option de jet `move:variant:<règle>:<choix>`. Tours et entrée en combat : `combat/combatant.js` (`runTalents`), `scripts/hooks/talents.js`. Protections : `environment/rules.js`, `guardStages` dans `outcomes.js`. Tests : `scripts/test-move-rules.mjs`, `scripts/test-move-effects.mjs`.
