# Lot `pe-v3`

Correctifs champ par champ (compare-and-set), un fichier par pack (`<pack>/v3.patches.json`),
calculés depuis les compendiums du poste après l'import de `pe-classes-base` v2 et `pe-d100`.
345 documents ; chacun reçoit `system.schema.version` 0.119.

| Correction | Documents |
|---|---|
| Évasions de PTR (`system.modifiers.evasion.*`) → Évasion (ÉVA) (`system.secondaryStats.esquive.mod.mod`), la plus haute des valeurs, ×5 | 43 |
| Textes : modificateurs d'Évasion chiffrés → valeurs d100 et « Évasion (ÉVA) » (dont « Esquive » des textes français) | 101 |
| Effets génériques renommés : Evasion +1 / -1 / +2 / -2 → Évasion +5 / -5 / +10 / -10 (slugs inchangés), avec un texte | 4 |
| Textes des Capacités : seuils d20 → d100 (`t → 5t - 5`, critiques compris) | 132 + Flammèche (« +85 » → « 85+ ») |
| Textes hors Capacités dont pe-d100 avait converti la règle (Poison Touch, Stench, Super Luck, Serene Grace, Bad Mood, King's Rock, Rare Leek, Razor Claw, Brutal, Powerful Friend…) | 19 |
| Règles fausses : Choc Mental 95 → 90, Empathy Pulse 90 → 85 et critique limité à la Capacité, Ice Fang (Apeuré) 90 → 85, Heartful Embrace + règle de critique (90+), Cheap Shot (« cannot miss ») CA 5 → « -- » ; Lame d'Air : règle gardée à 70+, texte « sur 95+ » → « sur 70+ » | 6 |
| Frost Slash (aucune règle) : case « Utilisée en Capacité de passage (Pass) » au jet de précision (`RollOption` `toggleable`, option `move:mode:pass`) ; cochée, critique sur 85+ ; sinon Gelé sur 90+ (pas les types Glace) | 1 |
| Traits : Réaction Imprévisible +5 par MdS (Effet, Capacité, Trait) ; Calmant, Lecture de combat, Suggestion ne ratent plus (CA « -- ») | 6 |
| Précision : les `acBonus` et bonus de précision d20 de PTR → MdS de Précision (PRE) ou valeurs d100 (tableau plus bas) | 54 |
| Textes de ces documents et des Capacités qui les appliquent ; effets génériques Accuracy ±1/±2 renommés Précision ±1/±2 MdS | 65 |

Import, Foundry fermé :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-v3
```

Un second import ne change rien. `pe-classes-base` a été régénéré avec les mêmes corrections des Traits :
le réimporter n'est pas nécessaire (si vous le faites, réimportez `pe-v3` ensuite).

## Évasion (ÉVA) : valeurs

| Document | Avant (physique, spéciale, vitesse) | Après |
|---|---|---|
| Illuminate (abilities) | +2, +2, +2 | +10 |
| Instinct (abilities) | +2, +2, +2 | +10 |
| Perception (abilities) | +1, +1, +1 | +5 |
| Sand Veil (abilities) | +1, +1, +1 | +5 |
| Snow Cloak (abilities) | +1, +1, +1 | +5 |
| Tangled Feet (abilities) | +3, +3, +3 | +15 |
| Telepathy (abilities) | +1, +1, +1 | +5 |
| Effect: Allure (effects) | -1, -1, -1 | -5 |
| Effect: Arcane Enforcement (effects) | +2, +2, +2 | +10 |
| Effect: Cone of Force (effects) | -2, -2, -2 | -10 |
| Effect: Decoy (effects) | +2, +2, +2 | +10 |
| Effect: Flutter (effects) | +3, +3, +3 | +15 |
| Effect: G-Max Tartness (effects) | -1, -1, -1 | -5 |
| Effect: Hardened (effects) | +1, +1, +1 | +5 |
| Effect: Hidden (effects) | +2, +2, +2 | +10 |
| Effect: Inflated (effects) | -1, -1, -1 | -5 |
| Effect: Inspired (effects) | +1, +1, +1 | +5 |
| Effect: Invisible (effects) | +4, +4, +4 | +20 |
| Effect: Minimize (effects) | +4, +4, +4 | +20 |
| Effect: Mudslide (effects) | -1, -1, -1 | -5 |
| Effect: Sage's Wards (Safeguard) (effects) | +1, +1, +1 | +5 |
| Effect: Shadow Meld (effects) | +1, +1, +1 | +5 |
| Effect: Shadow Mist (effects) | -2, -2, -2 | -10 |
| Effect: Shelter (effects) | +2, +2, +2 | +10 |
| Effect: Shield (effects) | +3, +3, +3 | +15 |
| Effect: Shrinkable (effects) | +4, +4, +4 | +20 |
| Effect: Sing (Miss) (effects) | -2, -2, -2 | -10 |
| Effect: Snow Cloak (Hail) (effects) | +1, +1, +1 | +5 |
| Effect: Spinning Dance (effects) | +1, +1, +1 | +5 |
| Effect: Splash (effects) | +2, +2, +2 | +10 |
| Effect: Stardust Crunch (effects) | -1, -1, -1 | -5 |
| Effect: Surge of Spirit (effects) | +1, +1, +1 | +5 |
| Effect: Sweet Scent (effects) | -2, -2, -2 | -10 |
| Effet: Voile Sable (Tempête de Sable) (effects) | +1, +1, +1 | +5 |
| Evasion +1 (effects) | +1, +1, +1 | +5 |
| Evasion -1 (effects) | -1, -1, -1 | -5 |
| Evasion -2 (effects) | -2, -2, -2 | -10 |
| Evasion +2 (effects) | +2, +2, +2 | +10 |
| Bright Powder (items) | +2 (vitesse seule) | +10 |
| Focus (Evasion) (items) | +5, +5, +5 | +5 |
| Lax Incense (items) | +1, +1, +1 | +5 |
| Shield (items) | +1, +1, +1 | +5 |
| Stat Booster (Evasion) (items) | +1, +1, +1 | +5 |

Focus (Evasion) garde +5 : le Focus donne « +5 à une statistique », valeur déjà sur l'échelle de l'Évasion (ÉVA).

## Capacités dont le texte est passé au d100

10, 000, 000 Volt Thunderbolt, Ancient Power, Aqua Cutter, Arcane Fury, Asteroid Shot, Atomic Punch, Attack Order, Aurora Beam, Axe Kick, Barb Barrage, Bash!, Bitter Malice, Bleakwind Storm, Blizzard, Bolt Strike, Bone Club, Bounce, Bubble, Bubble Beam, Bubblebeam, Bug Buzz, Bullseye, Caustic Breath, Chatter, Circle Throw, Combat Torque, Crabhammer, Cross Chop, Crunch, Crushing Flames, Dark Pulse, Dragon Breath, Dragon Cheer, Dragon Rush, Dragon Tail, Drill Run, Earth Power, Empathy Pulse, Energy Blast, Energy Sphere, Esper Wing, Extrasensory, Fiery Wrath, Fiery Wrath (Fire), Fire Fang, Focus Blast, Focus Energy, Force Palm, Freeze Shock, Freezing Glare, Freezing Glare (Ice), Frost Slash, G-Max Chi-Strike, Get Lucky, Gunk Shot, Heart Stamp, Heartful Embrace, Hurricane, Ice Beam, Ice Burn, Ice Fang, Ice Punch, Icicle Crash, Imperil Curse [CR], Infernal Blade, Infernal Parade, Lick, Liquidation, Luminaire [CR], Magical Torque, Magick Blaster [CR], Metal Cruncher, Moonblast, Mountain Gale, Mud Bomb, Muddy Water, Night Daze, Night Slash, Nuclear Slash, Ominous Wind, Origin Bolt, Origin Flare, Play Rough, Powder Snow, Psychic, Psycho Cut, Radioacid, Relic Song, Rending Spell, Resonance Beam, Rock Slide, Rolling Kick, Sandsear Storm, Scald, Scorching Sands, Shadow Ball, Shadow Blitz, Shadow Bolt, Shadow Bone, Shadow Break, Shadow Chill, Shadow Claw, Shadow Corruption, Shadow Crush, Shadow Fire, Shadow Rush, Shadow Scythe, Shadow Strike, Signal Beam, Silver Wind, Sky Attack, Sky Fall, Snipe Shot, Spirit Fire, Springtide Storm, Stagnancy Curse [CR], Stardust Crunch, Steam Eruption, Steamroller, Stone Edge, Storm of Gold, Strange Steam, Submission, Terrorize, Triple Arrows, Twineedle, Twister, Water Pulse, Waterfall, Wicked Blow, Wicked Torque, Zen Headbutt.

Non touchées (leur nombre n'est pas un seuil de précision) : Shadow Lift et Telekinesis (1d20 à part), Fickle Beam (d10), Hidden Power, Laser Pulse, Psywave, Griffe Funeste, Triplattaque, Magnitude, Réaction.

Détail : `docs/integration/classes-pe-base.md` §9 et §10.

## Précision : MdS ou valeur d100

Une Capacité, ou un gain ponctuel et temporaire (effet d'un Talent, condition), donne des **MdS de
Précision (PRE)** (`system.secondaryStats.precision.stage.mod`) : chaque MdS est un dé au jet de
précision (1d4 jusqu'au niveau 20, 1d6 jusqu'au 40, 1d8, 1d10, 1d12). Un bonus durable (Talent
passif, objet, posture, météo) reste une valeur fixe, ×5 (+1 → +5) ; « PRE » = modificateur de la
statistique (`system.secondaryStats.precision.mod.mod`).

| Document | Avant | Après |
|---|---|---|
| Accuracy -1 (effects) | attack-roll -1 | MdS PRE -1 |
| Accuracy -2 (effects) | attack-roll -2 | MdS PRE -2 |
| Accuracy +1 (effects) | attack-roll +1 | MdS PRE +1 |
| Accuracy +2 (effects) | attack-roll +2 | MdS PRE +2 |
| Aveuglé (effects) | attack-roll -6 | MdS PRE -2 |
| Effect: Ambush (effects) | attack-roll -2 | MdS PRE -2 |
| Effect: Arcane Empowerment (effects) | acBonus +1 | MdS PRE +1 |
| Effect: Coil (effects) | acBonus +1 | MdS PRE +1 |
| Effect: Flash (effects) | acBonus -1 | MdS PRE -1 |
| Effect: Focused (effects) | attack-roll +1 | MdS PRE +1 |
| Effect: Helper (effects) | attack-roll +1 | MdS PRE +1 |
| Effect: Helping Hand (effects) | attack-roll +2 | MdS PRE +2 |
| Effect: Hone Claws (effects) | acBonus +1 | MdS PRE +1 |
| Effect: Hopeful (effects) | attack-roll +2 | MdS PRE +2 |
| Effect: Leaf Tornado (effects) | acBonus -1 | MdS PRE -1 |
| Effect: Mirror Shot (effects) | acBonus -2 | MdS PRE -2 |
| Effect: Mud Bomb (effects) | acBonus -1 | MdS PRE -1 |
| Effect: Mud-Slap (effects) | acBonus -1 | MdS PRE -1 |
| Effect: Muddy Water (effects) | acBonus -1 | MdS PRE -1 |
| Effect: Night Daze (effects) | acBonus -1 | MdS PRE -1 |
| Effect: Octazooka (effects) | acBonus -1 | MdS PRE -1 |
| Effect: Omen (effects) | acBonus -2 | MdS PRE -2 |
| Effect: Sage's Wards (Lucky Chant) (effects) | acBonus +1 | MdS PRE +1 |
| Effect: Shell Cannon (effects) | attack-roll +2 | MdS PRE +2 |
| Effect: Stench (effects) | attack-roll -2 | MdS PRE -2 |
| Effect: Supersonic (Miss) (effects) | acBonus -2 | MdS PRE -2 |
| Effect: Take Aim (effects) | acBonus +1 | MdS PRE +1 |
| Form Change: Morpeko Full Belly (effects) | acBonus +2 | MdS PRE +2 |
| Accuracy Expert (abilities) | attack +1 | attack +5 |
| Accuracy Training (poke-edges) | Capacité choisie +1 | Capacité choisie +5 |
| Agitation (abilities) | attack-roll -2 | attack-roll -10 |
| Compound Eyes (abilities) | acBonus +3 | PRE +15 |
| Effect: Blistering Heat (effects) | attack+save-check -2 | attack+save-check -10 |
| Effect: Deluge (effects) | ranged-attack -3 | ranged-attack -15 |
| Effect: Dust Bowl (effects) | ranged-attack -3 | ranged-attack -15 |
| Effect: Duststorm (effects) | ranged-attack -1 | ranged-attack -5 |
| Effect: Overleveled (10-15 levels) (effects) | attack -2 | attack -10 |
| Effect: Overleveled (15+ levels) (effects) | attack -4 | attack -20 |
| Effect: Overleveled (5-10 Levels) (effects) | attack -1 | attack -5 |
| Effect: Pinpoint Strike (effects) | acBonus +2 | PRE +10 |
| Effect: Rainy (effects) | electric-attack +1 | electric-attack +5 |
| Effect: Surge of Spirit (effects) | acBonus +1 | PRE +5 |
| Effect: Teamwork (effects) | attack-roll +2 | attack-roll +10 |
| Effect: Thunderstorm (effects) | electric-attack +1, ranged-attack -1 | electric-attack +5, ranged-attack -5 |
| Effect: Trick Shot (effects) | ranged-attack -2 | ranged-attack -10 |
| Effect: Victory Star (effects) | attack-roll +2 | attack-roll +10 |
| Effect: Warrior of Light (effects) | attack-roll +2 | attack-roll +10 |
| Frisk (PTR) (abilities) | attack-roll +2 | attack-roll +10 |
| Large Melee (items) | attack-roll +1 | attack-roll +5 |
| Long Ranged (items) | attack-roll+damage-base +1 | attack-roll +5, damage-base +1 |
| Luck Incense (items) | attack-roll +1 | attack-roll +5 |
| Maneuver: Grapple (moves) | cette Capacité +1 | cette Capacité +5 |
| Stat Booster (Accuracy) (items) | acBonus +1 | PRE +5 |
| Total Blindness (effects) | attack-roll -10 | attack-roll -50 |

Les copies déjà posées sur les acteurs suivent par `Migration118Accuracy` (schéma 0.118), si leurs
règles n'ont pas été modifiées à la main. Celles de Frost Slash par `Migration119Rules` (schéma 0.119,
table `src/module/migration/data/rules-119.js`).
