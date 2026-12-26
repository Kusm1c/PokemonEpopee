# Audit d'automatisation : Capacités, Aptitudes, Talents

> **Correctif du 24/12/2026.** Ce rapport surestimait les écarts. Sur les 415 Capacités « sans règle », **111 étaient déjà automatisées** par leur effet de référence (Swords Dance, Bulk Up…) ou par un drapeau `turnAction` / `environmentEffect`. En particulier, la section 4.2 est fausse pour les 15 Capacités de Climat, de Champ et de Zone qui portent ce drapeau : elles lancent bien leur Effet. La « précision » annoncée en section 1 ne tenait pas compte de ces deux mécanismes.
> Les lots `pe-capacites-auto` et `pe-puissance-modere` ont depuis traité les sections 3, 4 et 7 (voir `guide-automatiser-une-capacite.md`). Le lot `pe-talents-auto` (soir du 24/12) a repris les Talents (section 6) : 463 des 575 Talents utilisés par des espèces ont maintenant une règle, dont 16 un simple rappel. Les Aptitudes (section 5) n'ont pas été reprises.

Généré le 24/12/2026 à partir des packs `moves`, `capabilities` et `abilities` tels qu'ils sont sur le disque (fichiers du 22/12/2026 pour moves et abilities, du 23/12/2026 pour capabilities). Détail ligne à ligne : `audit-automatisation-2026-12-24.csv`.

## 1. Méthode et limites

- **Lecture** : `system.rules` de chaque objet, comparé au texte de l'effet (anglais et français) par des motifs de recherche : statut, MdS, soin, critique, BDD conditionnelle, météo/terrain, pièges, type ou catégorie variable, choix, invocation, « Confère », « Ignore ».
- **Classes** : `GAP_SANS_REGLE` (le texte décrit un mécanisme, aucune règle) ; `GAP_PARTIEL` (des règles existent mais pas pour tous les mécanismes détectés) ; `TEXTE_SANS_SIGNAL` (aucune règle, et l'analyse n'a rien détecté : **non vérifié un par un**, souvent narratif) ; `REFERENCE_AILLEURS` (Talent ou Aptitude sans règle propre, mais cité par un prédicat ou un UUID d'un autre objet, ou par son slug dans le code) ; `OK_AUTOMATISE` (règles présentes pour chaque mécanisme détecté ; **les valeurs ne sont pas vérifiées**) ; `OK_AUCUNE_NECESSAIRE` (texte vide).
- **Hors périmètre** : les 110 Capacités de Concours (dossier « Contest Moves »), listées en classe `CONTEST`. Les mécanismes de déplacement (Poussée, Passage…) ne sont pas automatisables aujourd'hui et ne comptent pas comme écart.
- **Précision** : 22 écarts tirés au hasard avec les motifs définitifs (10 Capacités, 12 Talents) décrivent tous un mécanisme sans règle (ex. Swords Dance, Bulk Up, Venom : +5 dégâts, Simple, Big Pecks). Rappel plus faible : la classe `TEXTE_SANS_SIGNAL` contient de vrais écarts que les motifs n'ont pas vus (Inspire, Encornebois, Lame en Peine, Calcination). Ne pas la lire comme « sans besoin ».
- **Code** : les slugs sont cherchés dans les 8 packs lus (moves, abilities, capabilities, effects, feats, edges, poke-edges, items) et dans 27 fichiers de `src/` seulement. Pour les Aptitudes listées en 5.1 et 5.2, j'ai relancé une recherche texte sur tout `src/` : seule Arme Vivante a du code dédié (`living-weapon*.js`, règle `LivingWeapon`) ; Téléporteur est une Aptitude de déplacement lue par le code. Les Talents n'ont pas eu cette seconde recherche : un Talent classé « sans règle » peut être codé en dur.

## 2. Chiffres

| Classe | Capacités (moves) | Talents | Aptitudes |
|---|---:|---:|---:|
| GAP_SANS_REGLE | 415 | 256 | 23 |
| GAP_PARTIEL | 31 | 54 | 2 |
| TEXTE_SANS_SIGNAL | 220 | 144 | 82 |
| SANS_TEXTE | 0 | 0 | 19 |
| REFERENCE_AILLEURS | 0 | 78 | 19 |
| OK_MARQUEUR | 0 | 0 | 1 |
| OK_AUTOMATISE | 406 | 100 | 22 |
| OK_AUCUNE_NECESSAIRE | 140 | 0 | 0 |
| CONTEST | 110 | 0 | 0 |
| **Total** | 1322 | 632 | 168 |

Les 168 Aptitudes du compendium sont toutes « non numérotées » (aucune n'a de chiffre dans son nom).

## 3. Capacités à variants

**Critère demandé** : générer ses variants, ou ouvrir un prompt de choix (option favorisée). Le modèle de prompt existant est la case `RollOption` `toggleable` du jet de précision (28 Capacités : Poursuite, Assurance, Brine…).

**Constat sur Draco-Rage** : dans le pack lu, Draco-Rage ne porte qu'un `EphemeralEffect` (ignorer Armure et MdS de Défense). Sa mention « peut être utilisée comme une capacité physique ou spéciale » n'a aucune case de choix, comme les 20 autres Capacités à catégorie au choix. Poursuite, elle, est bien un modèle (case de BDD).

**Blocage technique commun** : le code lit une catégorie et un type fixes (`system.category`, `system.type` dans `item/move/document.js` et `system/check/damage.js`). Une case de choix ne peut donc pas, **par les données seules**, faire passer une Capacité de Physique à Spéciale ni changer son type. Il faut une petite extension du code (une option de jet qui remplace catégorie ou type avant le calcul), ou deux entrées par Capacité. Je ne l'ai pas écrite : elle touche le calcul des dégâts et je ne peux pas lancer Foundry ni les tests d'ici.

### 3.1 Catégorie Physique ou Spéciale au choix (21) : aucun prompt

| Capacité | Type/Catégorie | BDD | Fréq. | Règles |
|---|---|---|---|---|
| Bloom Doom (Pétalexplosion Éblouissante) | Grass/Physical | 18 | Daily | — |
| Inferno Overdrive (Pyro-Explosion Cataclysmique) | Fire/Physical | 18 | Daily | — |
| Twinkle Tackle (Impact Choupinova) | Fairy/Physical | 18 | Daily | — |
| Savage Spinout (Cocon Fatal) | Bug/Physical | 18 | Daily | — |
| Tectonic Rage (Éruption Géo-Sismique) | Ground/Physical | 18 | Daily | — |
| Shattered Psyche (Psycho-Pulvérisation EX) | Psychic/Physical | 18 | Daily | — |
| Gigavolt Havoc (Fulguro-Lance Gigavolt) | Electric/Physical | — | Daily | — |
| Continental Crush (Apocalypse Gigalithique) | Rock/Physical | 18 | Daily | — |
| Subzero Slammer (Laser Cryogénique) | Ice/Physical | 18 | Daily | — |
| Devastating Drake (Chaos Draconique) | Dragon/Physical | 18 | Daily | — |
| Supersonic Skystrike (Piqué Supersonique) | Flying/Physical | 18 | Daily | — |
| Black Hole Eclipse (Trou Noir des Ombres) | Dark/Physical | 18 | Daily | — |
| Searing Sunraze Smash (Hélio-Choc Dévastateur) | Steel/Physical | 20 | Daily | — |
| Draco-Rage | Dragon/Special | 5 | At-Will | EphemeralEffect |
| All-Out Pummeling (Combo Hyper-Furie) | Fighting/Physical | 18 | Daily | — |
| Hydro Vortex (Super Tourbillon Abyssal) | Water/Physical | 18 | Daily | — |
| Light That Burns The Sky (Apocalypsis Luminis) | Psychic/Physical | 22 | Daily | — |
| Corkscrew Crash (Vrille Maximum) | Steel/Physical | 18 | Daily | — |
| Déluge Causti-Toxique | Poison/Physical | 18 | Daily | — |
| Breackneck Blitz | Normal/Physical | 18 | Daily | — |
| Neverending Nightmare (Appel des Ombres Éternelles) | Ghost/Physical | 18 | Daily | — |

À noter : Gigavolt Havoc n'a pas de BDD renseignée (champ vide).

### 3.2 Type variable (aucun prompt, ni variants générés)

| Capacité | Type/Catégorie | BDD | Fréq. | Règles |
|---|---|---|---|---|
| Weather Ball (Ball'Météo) | Normal/Special | 5 | EOT | — |
| Terrain Pulse (Champlification) | Normal/Special | 5 | EOT | — |
| Jugement | Normal/Special | 10 | Daily | — |
| Techno Blast (Techno-Buster) | Normal/Special | 12 | Scene | — |
| Coup Varia-Type | Normal/Physical | 12 | Scene x2 | — |
| Danse Éveil | Normal/Special | 9 | EOT | — |
| Prism Beam | Untyped/Special | 9 | EOT | — |
| Taurogne | Normal/Physical | 9 | Scene x2 | — |
| Tera Blast (Téra Explosion) | Normal/Physical | 8 | Scene x2 | — |
| Hidden Power (Puissance Cachée) | Normal/Special | 6 | EOT | — |
| Natural Gift (Don Naturel) | Normal/Physical | See Effect | Scene | — |
| Aura Wheel (Roue Libre) | Electric/Physical | 11 | Scene x2 | ApplyEffect |
| Massue Liane | Grass/Physical | 10 | Scene x2 | FlatModifier |
| Flying Press | Fighting/Physical | 10 | EOT | — |
| Tera Starstorm (Pluie Térastrale) | Normal/Special | 12 | Scene | — |

- **Weather Ball** : le dossier « Weather Balls » contient déjà 10 variants faits à la main (un par météo), mais la Capacité de base ne les donne pas (aucun `GrantItem`) et ne choisit pas selon la météo active. Même constat pour la version « [Weather Playtest] ».
- **Hidden Power** : le type se tire au d20 à la première acquisition ; il n'y a pas de tirage ni de variants générés.
- Massue Liane a des règles (critique) mais pas de choix de type selon Ogerpon.

### 3.3 Statistique variable ou dérivée

| Capacité | Type/Catégorie | BDD | Fréq. | Règles |
|---|---|---|---|---|
| Photon Geyser (Photo-Geyser) | Psychic/Special | 10 | Scene | — |
| Kokiyarme | Poison/Special | 9 | EOT | ApplyEffect+FlatModifier |
| Strength Sap (Vole-Force) | Grass/Status | -- | Daily x2 | — |

Photon Geyser et Kokiyarme utilisent la plus haute de l'ATQ et de l'ATQ Spé : calculable sans prompt (`max(...)`), mais `damage.js` choisit la statistique d'après la catégorie, donc c'est aussi une extension du code.

### 3.4 Choix d'effet (prompt réalisable avec les données actuelles)

| Capacité | Type/Catégorie | BDD | Fréq. | Règles |
|---|---|---|---|---|
| Inspire | Fairy/Status | -- | Scene | — |
| Sparkling Aria (Aria de l'Écume) | Water/Special | 9 | EOT | — |
| Barb Barrage (Multitoxik) | Poison/Physical | 2 | EOT | ApplyEffect |
| Magné-Contrôle | Electric/Status | -- | Scene x2 | — |
| Feu Envieux | Fire/Special | 7 | EOT | — |
| Gliss’Herbe | Grass/Physical | 7 | EOT | — |
| Reflect Type (Copie-Type) | Normal/Status | -- | Scene | — |
| Soucigraine | Grass/Status | -- | Scene | — |
| Suc Digestif | Poison/Status | -- | Scene | — |
| Core Enforcer (Sanction Suprême) | Dragon/Special | 10 | Daily x2 | — |

Ici le modèle Poursuite suffit (case `RollOption` + `FlatModifier`/`ApplyEffect` qui la teste), sauf Inspire (choix d'une statistique : `ChoiceSet`) et Soucigraine, Suc Digestif, Core Enforcer, Reflect Type (choix portant sur la cible : non automatisable proprement).

## 4. Capacités (moves) sans automatisation évidente

- **415** sans aucune règle alors que le texte décrit un mécanisme, **31** avec règles incomplètes. Liste complète : CSV (tri : écarts d'abord).
- Mécanismes détectés sans règle correspondante, sur les écarts sans règle :

| Mécanisme | Capacités |
|---|---:|
| MdS / Niveaux de combat | 129 |
| Statut | 94 |
| Soin / PV | 71 |
| Météo / Terrain | 66 |
| Pièges / Barrières | 41 |
| BDD conditionnelle | 36 |
| Choix | 34 |
| « Confère » une Aptitude | 26 |
| Catégorie au choix | 20 |
| « Ignore » (exception) | 17 |
| Type variable | 9 |
| Critique | 8 |
| Invocation / Clone | 8 |
| Stat variable | 3 |

(une Capacité peut cumuler plusieurs mécanismes)

### 4.1 « Confère une Aptitude » sans `GrantItem` (33)

Le texte porte une ligne « *Grants X » ou « *Confère X », mais la Capacité ne donne pas l'Aptitude. Rock Tomb, Aurora Beam, Flash… ont leur `GrantItem` ; les suivantes non :

- Coup d'Jus : Paralyse toutes les Cibles Valides sur 70+. ** Confère : Ind
- Splash (Trempette) : Movement Action - The user may make a single Jump, adding +1
- Dive (Plongée) : Set-Up Effect: The user moves underwater and its turn ends. 
- Power Whip (Mégafouet) : *Grants: Threaded
- Dig (Tunnel) : Set-Up Effect: The user shifts 25 meters underground and the
- Éclair : Paralyse la cible sur 80+. **Confère : Induction
- Vol Magnétik : Le lanceur gagne le Talent Lévitation pendant 5 tours. Vol M
- Bombe Aimant : Bombe Aimant ne peut pas échouer. *Confère : Magnétisme
- Rock Blast (Boule Roc) : *Grants Materializer
- Magnitude (Ampleur) : When you use Magnitude, roll 1d6. Magnitude's Damage Base is
- Fly (Vol) : Set-Up Effect: The user is moved up 25 meters into the air. 
- Lilliputh. : L'utilisateur gagne +20 en Esquive (ESQ), et la taille de l'
- Stockpile (Stockage) : The user adds 1 to their Stockpiled count to a maximum of 3.
- Land's Wrath (Force Chtonienne) : *Grants: Groundshaper
- Tornade : Si la cible est dans les airs suite à Rebond, Vol ou Chute L
- Fissure (Abîme) : Roll 1d100. This roll may not be modified in any way. If you
- Camouflage : The user changes their Type to match the field. Forests and 
- Water Sport (Tourniquet) : All targets in the burst, including the user, gain a Coat wh
- Spider Web (Toile) : Spider Web cannot miss. The target is Stuck and Trapped. If 
- Fouet Lianes : *Confère : Au Fil
- Sheer Cold (Glaciation) : Roll 1d100. This roll may not be modified in any way. If you
- Powder Snow (Poudreuse) : Powder Snow Freezes all Legal Targets on 90+. *Grants: Freez
- Sweet Scent (Doux Parfum) : Targets hit by Sweet Scent gain a -10 Penalty to Esquive (ES
- Earthquake (Séisme) : Earthquake can hit targets that are underground, including t
- Chargeur : Si le lanceur exécute une Capacité Électrik qui inflige des 
- Ondes Étranges : Réduit la MdS en Attaque Spéciale de la cible de -2. *Confèr
- Pistolet à O : *Confère Fontaine
- Telekinesis (Lévikinésie) : The target becomes Lifted. While Lifted, they gain the Levit
- Rock Wrecker (Roc-Boulet) : *Grants Materializer
- Strength (Force) : You may immediately initiate a Push Maneuver as a Free Actio
- Sticky Web (Toile Gluante) : Set 8 square meters of Sticky Web hazards within your range 
- Clairvoyance : Peut être activé en tant qu'Action de Dresseur ou Action de 
- Tonnerre : Paralyse la cible sur 90+. **Confère : Induction

### 4.2 Météo et Terrain posés par un lien dans le texte, sans règle (28)

Le texte contient un lien `@UUID` vers l'Effet de météo ou de terrain, mais aucune règle ne le pose : le joueur le glisse à la main. Exemples : Tailwind (Vent Arrière), G-Max Wind Rage (Rage du vent G-Max), Shadow Sky [Weather Playtest] (Ciel Noir [Test Météo]), Sandstorm [Weather Playtest] (Tempête de Sable [Test Météo]), Rolling Fog [Weather Playtest] (Brouillard roulant [Test Météo]), Hail [Weather Playtest] (Grêle [Test Météo]), Fallout, Defog (Anti-Brume), Acid Rain (Pluie acide), New Moon (Nouvelle Lune), Misty Terrain (Champ Brumeux), Thunderstorm (Orage).

## 5. Aptitudes sans automatisation évidente

### 5.1 Écart de règle probable (22)

- **Caméléon** (cs) : Pokémon with Blender are capable of changing their color to match their surroundings. As a Movement Action, th
- **Confined (Confiné)** (status) : If this Pokémon’s Confined Form is exposed to its Prison Bottle and the bottle is uncorked, the dark spirit wi
- **Venom Sac** (status) : Multiple Poison-Type moves grant Venom Sac.
- **Sens de la Vie** (status) : Un Pokémon avec l'Aptitude Sens de la Vie peut sentir la localisation, le nombre et la taille générale des êtr
- **Marsupial [F&S Playtest] (Marsupial [Test F&S])** (choose) : Kangaskhan is always born with the Baby Template (see Optional Rules), subtracting 5 from each of its Base Sta
- **Floraison** (weather) : When a Pokémon with Bloom, Cherrim, is in Sunny weather it transforms; changing its appearance from the closed
- **Hazard Tolerance (Tolérance au danger)** (ignore) : Lowers the toxicity of all environments by one step. High toxicity becomes medium, medium becomes low, and low
- **Évolution Séparée** (choose) : Le Pokémon a plus d'une Évolution. Quand il évolue, il peut choisir dans laquelle de ses évolutions il évolue,
- **Forme Météo** (weather) : Castform’s appearance changes with the weather around it. It changes to its orange form in Sunny weather, its 
- **Lecteur de Rêve** (status) : Pokémon with the Dream Reader Capability may view the dreams of Sleeping Pokémon and Trainers. If the Pokémon 
- **Letter Press (Presse Lettres)** (choose) : Unown with the Letter Press capability may be combined with other Unown, creating a Prime Unown, or adding to 
- **Sans-Âme** (heal) : Shedinja is a unique Pokémon. Its default Ability will always be Wonder Guard and Shedinja’s Max Hit Points is
- **Wavesense** (status) : Pokémon with the Wavesense Capability can sense the location, number, and general size of all objects in water
- **Rétractable** (cs) : Un Pokémon avec cette Aptitude peut se rétrécir à 25% de sa taille normale en utilisant une Action de Dresseur
- **Maîtrise de la Terre** (weather|choose) : A Pokémon with the Groundshaper Capability can transform the terrain around them to create Rough Terrain or Sl
- **Pokebot** (status) : Pokébots can gain Injuries but are immune to all Status Effects except for Burn, Frozen, Paralysis, Disabled, 
- **Intangible** (status|heal|weather) : Un Pokémon avec cette aptitude peut se Déplacer à travers des Terrains Ralentissant sans que sa Vitesse de dép
- **Soul Seer** (heal) : A User with this Capability can see the souls of creatures around them. The lighter the soul is then the more 
- **Pokébot** (status) : Pokébots can gain Injuries but are immune to all Status Effects except for Burn, Frozen, Paralysis, Disabled, 
- **Sens Aveugle** (status) : Ces Pokémons sont aveugles, mais peuvent généralement fonctionner grâce à des sens augmentés. Cela peut prendr
- **Marsupial** (choose) : Kangaskhan is always born with the Baby Template (see Optional Rules), subtracting 5 from each of its Base Sta
- **Vision Nocturne** (status) : Un Pokémon avec l'Aptitude Vision dans le Noir n'a jamais sa vision rendue difficile par le manque de luminosi

Faux positifs retirés de la liste : Sensibilité (Poison) (motif sur le mot « poison », son `FlatModifier` est correct), Téléporteur (règle + code de déplacement) et **Arme Vivante** (automatisée dans le code, voir section 1).

### 5.2 Sans texte ni règle (19)

Tera Type: Psychic (Type Téra : Psy), Tera Type: Dark (Type Téra : Ténèbres), Tera Type: Electric (Type Téra : Électrik), Tera Type: Ghost (Type Téra : Spectre), Tera Type: Stellar (Type Téra : Stellaire), Tera Type: Ice (Type Téra : Glace), Tera Type: Flying (Type Téra : Vol), Tera Type: Normal (Type Téra : Normal), Tera Type: Poison (Type Téra : Empoisonnement), Tera Type: Fire (Type Téra : Feu), Tera Type: Fighting (Type Téra : Combat), Tera Type: Dragon (Type Téra : Dragon), Tera Type: Rock (Type Téra : Roche), Tera Type: Bug (Type Téra : Insecte), Tera Type: Fairy (Type Téra : Fée), Tera Type: Ground (Type Téra : Sol), Tera Type: Water (Type Téra : Eau), Tera Type: Steel (Type Téra : Acier), Tera Type: Grass (Type Téra : Plante).
Aucune règle des packs lus ni aucun fichier de combat de `src/` ne semble les lire : ce sont des marqueurs vides.

### 5.3 Texte sans règle, mécanisme non détecté (82)

Herb Growth (Herb croissance), Mandibles (Mandibules), Silence de Mort, Prémonition, Tera Shift (Téramorphose), Mystical (Mystique), Chilled (Réfrigérés), Vacuum Tolerance (Tolérance sous vide), Coin Collector (Collecteur de pièces), Nectar Dancer, Invisibilité, Malevolent (Malveillant), Weapon Bond (Bond d'arme), Juicer (Presse-agrumes), Jardinier, Keystone Warp, Volatile Bomb (Bombe volatile), Gluant, Parole, Viral Fusion, Hazard Immunity (Immunité de danger), Changement de Forme, Pokémeute, Shed Evolution, Soul Siphon, Sans Souffle, Drake-Touched, Milk Collection (Collecte du lait), Undergrowth (Sous-bois), Masked Moves (Les mouvements masqués), Trusting (Confiance), Fusion du Tao, Leaf Crafter, Multiforme, Magnétique, Zygarde Cells (Cellules Zygarde), Récolte de Champignons, Bidouille-Moteur, Branchie, Porteur, As One (Osmose Équine), Lecteur d'Aura, Brume de Rêve, Traqueur, Vacuum Immunity (Immunité au vide), Mountable X (Montable X), Line Charge (Charge de ligne), Planter (Planteur), Heart Gift (Coeur cadeau), Forme Originelle, Linked Evolution, Sinister Aura, Well-Built (Bien construit), Germination, Shadow Meld, Celestial Shifter, Delta Evolution, Fortune [F&S Playtest] (Fortune [Test F&S]), Legs Up (Jambes levées), Fission Instable  (Fission Instable), Bioluminescence, Shapeshifter, Pearl Creation (Pearl Création), Volatile Bomb [F&S Playtest] (Bombe volatile [Test F&S]), Attirant, Honey Gather (Cherche Miel), Allume-Feu, Malléable, Esprit Clos, Allonge, Chauffe-Oeuf, Parole humaine, Dust Up, Connecté, Hive Matron, Trusting [F&S Playtest] (Confiance [Test F&S]), Forme Céleste, Fontaine, Induction, Forme Totémique, Massive Weight (Poids Massif), Ruined (Ruiné).

Trois familles :
- **Marqueurs donnés par des Capacités** (« Multiple X-Type moves grant Y ») : Mandibles, Mystical, Malevolent, Soul Siphon, Drake-Touched, Undergrowth, Well-Built, Dust Up, Fontaine. Rien ne les attribue (voir 4.1).
- **Production quotidienne ou hebdomadaire d'un objet** (Herb Growth, Coin Collector, Milk Collection, Heart Gift, Honey Gather, Brume de Rêve, Récolte de Champignons, Fortune…) : candidates à une Capacité-compteur.
- **Changements de forme** (Multiforme, Celestial Shifter, Shapeshifter, Forme Céleste, Forme Totémique, Forme Originelle, Tera Shift…) : règle `TemporarySpecies` possible.

### 5.4 Référencées ailleurs : non comptées comme écart (19)

Tremorsense → feats/Earthen Bond ; Bouillotte → feats/Fiery Soul [CR] ; Aspirant →  | slug dans le code ; Au Fil → feats/How To Shoot Web ; Concrétiseur → moves/Rock Tomb ; Froideur → moves/Aurora Beam; moves/Frost Breath ; Télépathe → effects/Effet : Toucher Mental ; Bourrasque → moves/Tailwind ; Fortune →  | slug dans le code ; X-Ray Vision → items/X-Ray Goggles ; Pulsion d'Aura → feats/Aura Guardian [CR]; poke-edges/Aura Pulse ; Gonflement → moves/Croissance ; Discrétion → edges/Art of Stealth ; Télékinétique → moves/Psychic ; Naturewalk → feats/Earthen Bond ; Illusioniste → feats/Lucent Mirage ; Grimpeur de Mur → feats/How To Shoot Web ; Brillant → moves/Flash ; Appel Zarbi → feats/Rune Master.

Attention : « référencé » veut dire cité, pas automatisé. Naturewalk, Tremorsense, Wavesense, Grimpeur de Mur n'ont pas de règle propre (le voyage et les terrains les lisent peut-être dans le code : à confirmer).

## 6. Talents sans automatisation évidente

- **256** Talents sans règle alors que le texte décrit un mécanisme, **54** avec règles incomplètes, **144** sans règle et sans mécanisme détecté (non vérifiés un par un).
- 78 Talents n'ont pas de règle propre mais sont cités ailleurs (prédicats `ability:<slug>`, UUID, code) : non comptés comme écart.

| Mécanisme sans règle (Talents sans règle) | Talents |
|---|---:|
| MdS / Niveaux de combat | 102 |
| Statut | 74 |
| Soin / PV | 54 |
| Météo / Terrain | 51 |
| Choix | 28 |
| « Ignore » (exception) | 13 |
| Pièges / Barrières | 8 |
| Critique | 6 |
| Type variable | 3 |
| Catégorie au choix | 3 |
| BDD conditionnelle | 3 |
| « Confère » une Aptitude | 1 |

Liste complète dans le CSV (filtrer `Pack = abilities`, classe `GAP_SANS_REGLE`).

## 7. Passe « Puissant »

**Règle du moteur** (`combat-math/config.js`) : toute Capacité est Modérée par défaut (le Fragment de l'ATQ, 25 %) ; seul « Puissant » ajoute l'ATQ entière, « Puissant » l'emporte sur « Modéré », et « Modéré » n'est que de la documentation.

**Prototypes existants** : Giga Impact et Ultralaser (BDD 15, Daily x2, Exhaust).

**Critères appliqués** (Capacités qui infligent des dégâts, hors Concours) :
1. mot-clé **Exhaust** ;
2. ou **BDD numérique ≥ 14 ET fréquence Daily / Daily x2 / Daily x3**, hors mot-clé Max (Z-Moves, Explosion, Self-Destruct, Atom Split, Meltdown…).

**Résultat : 59 Capacités passent à Puissant** (lot `pe-puissant-passe1`, 59 correctifs en compare-and-set, 0 conflit sur le pack lu). Aucune ne portait « Modéré » : rien à retirer. La seule Capacité qui le porte est **Rock Blast** (BDD 3, EOT), que je n'ai pas touchée. Aucune Capacité de statut ne porte l'un ou l'autre tag.

| Capacité | Dossier | Type/Cat. | BDD | Fréq. | Motif |
|---|---|---|---:|---|---|
| Bloom Doom | Z Moves | Grass/Physical | 18 | Daily | BDD 18 · Daily |
| Inferno Overdrive | Z Moves | Fire/Physical | 18 | Daily | BDD 18 · Daily |
| Menacing Moonraze Maelstrom | Z Moves | Psychic/Special | 20 | Daily | BDD 20 · Daily |
| Twinkle Tackle | Z Moves | Fairy/Physical | 18 | Daily | BDD 18 · Daily |
| Savage Spinout | Z Moves | Bug/Physical | 18 | Daily | BDD 18 · Daily |
| Lune Rouge | Gen 9 Moves (DLC) | Normal/Special | 14 | Daily | BDD 14 · Daily |
| Eternabeam | - | Dragon/Special | 16 | Scene | Exhaust (récupération obligatoire) |
| V-Create | - | Fire/Physical | 18 | Daily | BDD 18 · Daily |
| Splintered Stormshards | Z Moves | Rock/Physical | 19 | Daily | BDD 19 · Daily |
| Clangorous Soulblaze | Z Moves | Dragon/Special | 16 | Daily | BDD 16 · Daily |
| Hydro Cannon | - | Water/Special | 15 | Daily x2 | Exhaust (récupération obligatoire) |
| Tectonic Rage | Z Moves | Ground/Physical | 18 | Daily | BDD 18 · Daily |
| Shattered Psyche | Z Moves | Psychic/Physical | 18 | Daily | BDD 18 · Daily |
| Dragon Energy | - | Dragon/Special | 15 | Daily x2 | BDD 15 · Daily x2 |
| Frenzy Plant | - | Grass/Special | 15 | Daily x2 | Exhaust (récupération obligatoire) |
| Destruction | - | Normal/Physical | 20 | Daily | BDD 20 · Daily |
| Blast Burn | - | Fire/Special | 15 | Daily x2 | Exhaust (récupération obligatoire) |
| Continental Crush | Z Moves | Rock/Physical | 18 | Daily | BDD 18 · Daily |
| Éruption | - | Fire/Special | 15 | Daily | BDD 15 · Daily |
| Fission Burst | Fan Game Moves | Nuclear/Physical | 15 | Daily | BDD 15 · Daily |
| Water Spout | - | Water/Special | 15 | Daily | BDD 15 · Daily |
| Subduction | Fan Game Moves | Ground/Physical | 14 | Daily x2 | BDD 14 · Daily x2 |
| Subzero Slammer | Z Moves | Ice/Physical | 18 | Daily | BDD 18 · Daily |
| Roar of Time | - | Dragon/Special | 15 | Daily x2 | Exhaust (récupération obligatoire) |
| Devastating Drake | Z Moves | Dragon/Physical | 18 | Daily | BDD 18 · Daily |
| Supersonic Skystrike | Z Moves | Flying/Physical | 18 | Daily | BDD 18 · Daily |
| Black Hole Eclipse | Z Moves | Dark/Physical | 18 | Daily | BDD 18 · Daily |
| Pikachute Foudroyante | Z Moves | Electric/Physical | 21 | Daily | BDD 21 · Daily |
| Searing Sunraze Smash | Z Moves | Steel/Physical | 20 | Daily | BDD 20 · Daily |
| Self-Destruct [F&S Playtest] | Playtest | Normal/Physical | 20 | Daily | BDD 20 · Daily |
| Let's Snuggle Forever | Z Moves | Fairy/Physical | 19 | Daily | BDD 19 · Daily |
| Atom Split | Fan Game Moves | Normal/Special | 25 | Daily | BDD 25 · Daily |
| Soul-Stealing 7-Star Strike | Z Moves | Ghost/Physical | 19 | Daily | BDD 19 · Daily |
| Pulverizing Pancake | Z Moves | Normal/Physical | 21 | Daily | BDD 21 · Daily |
| 10, 000, 000 Volt Thunderbolt | Z Moves | Electric/Special | 19 | Daily | BDD 19 · Daily |
| All-Out Pummeling | Z Moves | Fighting/Physical | 18 | Daily | BDD 18 · Daily |
| Storm of Gold | Fan Game Moves | Steel/Physical | 14 | Daily | BDD 14 · Daily |
| Hydro Vortex | Z Moves | Water/Physical | 18 | Daily | BDD 18 · Daily |
| Prismatic Laser | - | Psychic/Special | 16 | Daily x2 | Exhaust (récupération obligatoire) |
| Meltdown | Fan Game Moves | Poison/Special | 25 | Daily | BDD 25 · Daily |
| Light That Burns The Sky | Z Moves | Psychic/Physical | 22 | Daily | Exhaust (récupération obligatoire) |
| Corkscrew Crash | Z Moves | Steel/Physical | 18 | Daily | BDD 18 · Daily |
| Stoked Sparksurfer | Z Moves | Electric/Special | 17 | Daily | BDD 17 · Daily |
| Explosion [F&S Playtest] | Playtest | Normal/Physical | 25 | Daily | BDD 25 · Daily |
| Déluge Causti-Toxique | Z Moves | Poison/Physical | 18 | Daily | BDD 18 · Daily |
| Genesis Supernova | Z Moves | Psychic/Special | 19 | Daily | BDD 19 · Daily |
| Métalaser | - | Steel/Special | 14 | Daily | BDD 14 · Daily |
| Breackneck Blitz | Z Moves | Normal/Physical | 18 | Daily | BDD 18 · Daily |
| Neverending Nightmare | Z Moves | Ghost/Physical | 18 | Daily | BDD 18 · Daily |
| Shadow Devastation | Shadow Subsystem | Shadow/Special | 14 | Daily | BDD 14 · Daily |
| Rock Wrecker | - | Rock/Physical | 15 | Daily x2 | Exhaust (récupération obligatoire) |
| Explosion | - | Normal/Physical | 25 | Daily | BDD 25 · Daily |
| Sinister Arrow Raid | Z Moves | Ghost/Physical | 17 | Daily | BDD 17 · Daily |
| Meteor Assault | - | Fighting/Physical | 15 | Daily x2 | Exhaust (récupération obligatoire) |
| Caboche-Kaboum | - | Fire/Special | 15 | Daily | BDD 15 · Daily |
| Shadow Wrath | Shadow Subsystem | Shadow/Special | 15 | Scene | Exhaust (récupération obligatoire) |
| Genesis Shackles | Fan Game Moves | Psychic/Special | 14 | Daily | BDD 14 · Daily |
| Malicious Moonsault | Z Moves | Dark/Physical | 19 | Daily | BDD 19 · Daily |
| Oceanic Operetta | Z Moves | Water/Special | 17 | Daily | BDD 17 · Daily |

### 7.1 Candidates **non appliquées** (à trancher)

**Scene ou Scene x2 avec BDD ≥ 14** (11) : plus fréquentes, donc plus risquées pour l'équilibre ; certaines ont un coût (recul, charge) :

| Capacité | Type/Cat. | BDD | Fréq. | Mots-clés |
|---|---|---:|---|---|
| Shell Trap | Fire/Special | 15 | Scene | Interrupt, Trigger |
| Boomburst | Normal/Special | 14 | Scene | Sonic |
| Head Smash | Rock/Physical | 15 | Scene | Dash, Push, Recoil 1/3 |
| Focus Punch | Fighting/Physical | 15 | Scene x2 | Priority, Aura, Punch |
| Light of Ruin | Fairy/Special | 14 | Scene | Recoil 1/2 |
| Gigaton Hammer | Steel/Physical | 16 | Scene x2 | — |
| Sky Attack | Flying/Physical | 14 | Scene x2 | — |
| Psycho Boost | Psychic/Special | 14 | Scene | — |
| Doom Desire | Steel/Special | 14 | Scene x2 | — |
| Freeze Shock | Ice/Physical | 14 | Scene | — |
| Ice Burn | Ice/Special | 14 | Scene | Set-Up, Full Action |

Mon penchant : oui pour Head Smash (recul 1/3), Light of Ruin (recul 1/2), Ice Burn (tour de charge), Shell Trap ; non pour Boomburst, Focus Punch et Sky Attack tant que leur fréquence reste Scene.

**Capacités Max / G-Max (BDD 14, À volonté)** : G-Max Rapid Flow, G-Max Fireball, G-Max Hydrosnipe, G-Max Cuddle, G-Max One Blow, G-Max Volt Crash, G-Max Gold Rush, G-Max Drum Solo. Décision de conception : la forme Dynamax justifie-t-elle Puissant ? Non appliqué.

**Données à compléter** : Gigavolt Havoc (BDD vide, Z-Move Daily : candidate dès que la BDD est renseignée).

**Déjà Puissantes** : Giga Impact, Ultralaser.

### 7.2 Application

Foundry fermé, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-puissant-passe1
```

Les correctifs sont en compare-and-set sur `system.keywords` : un mot-clé modifié dans Foundry depuis la lecture est signalé en conflit et laissé tel quel. Non lancé d'ici (pas d'accès à PowerShell) : l'import et la relecture dans Foundry restent à faire.

## 8. Reste à la main (après les lots du 24/12/2026)

193 Capacités n'ont toujours aucune automatisation : placement et poussées, interruptions et réactions (Abri, Détection…), rappels, vol ou perte d'objet, échanges de MdS, copie de Capacités ou de Talents, dégâts différés, Climats sans Effet dans le compendium (Pluie Acide, Nouvelle Lune…).

Abri, Affilage, Air Veinard, Aire d'Eau, Aire d'Herbe, Aire de Feu, Anti-Air, Anti-Soin, Ascent Cosmique, Assistance, Astuce Force, Balayage grève, Batting Ram, Bec-Canon, Beguile, Blabla Dodo, Bombe vapeur [CR], Boost, Botte Sucrette, Bouclier, Brouhaha, Canon lunaire, Carapiège, Casse-Brique, Catalogue, Cavalerie Lourde, Ceinture astéroïdes, Champ Bénédiction, Change-Côté, Change-Éclair, Charge Glaive, Chargeur, Cheap Shot, Choc Météore, Chute Libre, Ciel Noir, Clairvoyance, Claquoir, Clepto-Mânes, Coordination Psychique, Copie, Copie-Type, Corps Perdu, Coup Bas, Croque Fort, Crystal Rush, Cyclone, Débit rapide G-Max, Décalquage, Dégommage, Demi-Tour, Dernier Recours, Détection, Dissonance Psy, Douceur G-Max, Drum Solo G-Max, Dust Devil, Eau Revoir, Échange, Échange Force, Échange Psy, Électrisation, Embargo, Encore, Engulf, Éructation, Étreinte, Exécu-Son, Fallout, Fêtes, Fireball G-Max, Flair, Force Cachée, Force Nature, Furie-Bond, Furious Strikes, Garde, Garde Large, Gaz Corrosif, Glissez sous, Golden Fist, Gouge, Gribouille, Hantise, Hurlement, Hydrocanon, Hydrosnipe G-Max, Hyperceuse, Imitation, Implore, In Extremis, Interversion, Jackpot, Joie Exubérante, Lame Puissante, Larcin, Lecture de combat, Lien du Destin, Lire-Esprit, Lutte, Magic Burst, Max Desolation, Mégacorne, Mégaphone, Métronome, Mimique, Mitra-Poing, Moi d'Abord, Morph, Morphing, Myria-Flèches, Nitro Crash, Nouvelle Lune, Nuée de Poudre, Null Room, Œil Miracle, One Blow G-Max, Orage, Par Ici, Paré à tout, Partage Force, Partage Garde, Passe-Cadeau, Passe-Passe, Permucœur, Permuforce, Permugarde, Photocopie, Picore, Pierce !, Piqûre, Plasma Punch, Pluie acide, Pluie Térastrale, Possessif, Prescience, Prévention, Psycho-Croc, Puissance Autoritaire, Quantum Leap, Ralliement, Rancune, Rayon Simple, Rayon Spectral, Rayons Séléno-Explosifs, Réaction, Rebondifeu, Recyclage, Reflet, Reflet Magik, Relais, Renversement, Retenue, Revenant, Riposte, Riposte, Ruse, Sabotage, Saisie, Sanction Suprême, Shadow Crash, Shadow Surge, Singularité, Slick [CR], Sommation, Soucigraine, Souplesse, Spellbolt [CR], Spirit Lance, Standoff, Sticky Terrain, Stratopercut, Suc Digestif, Suggestion, Surf, Synchropeine, Tatamigaeshi, Téléguidage, Télékinésie, Tempest [Test Météo], Ten-Danse, Thérémonie, Tour de Magie, Triple Axel, Triple Pied, Triple Plongeon, TrouDimensionnel, Turbo Volt, Ultimawashi, Verrouillage, Vif Éclair, Vigilance, Vœu Destructeur.
