/**
 * Epopee, Migration127: the critical and effect ranges the lot pe-critique-portee fixed (missing
 * or too broad rules, d20 values left in texts), keyed by document id. A copy on an actor whose
 * rules still equal `from` gets `to`; its text is replaced only if it still equals `effect.from`.
 * Generated from the lot pe-critique-portee - keep both in step.
 */
const RULES_127 = {
 "TbqvNIqswHYAVHOW": {
  "pack": "moves",
  "name": "Focus Energy",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-dealt",
    "uuid": "Compendium.pe.effects.Item.GGzbwfYV5wqMIF9u",
    "range": "1",
    "value": "",
    "affects": "origin"
   }
  ]
 },
 "ocMZ5Ntq5UZkCUHI": {
  "pack": "moves",
  "name": "Dragon Cheer",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [
     {
      "not": "target:types:dragon"
     }
    ],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.GGzbwfYV5wqMIF9u",
    "range": "1",
    "value": "",
    "affects": "target"
   },
   {
    "key": "ApplyEffect",
    "predicate": [
     "target:types:dragon"
    ],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.peMotiveDragon01",
    "range": "1",
    "value": "",
    "affects": "target"
   },
   {
    "key": "ApplyEffect",
    "predicate": [
     {
      "not": "self:types:dragon"
     }
    ],
    "selectors": "{item|id}-damage-dealt",
    "uuid": "Compendium.pe.effects.Item.GGzbwfYV5wqMIF9u",
    "range": "1",
    "value": "",
    "affects": "origin"
   },
   {
    "key": "ApplyEffect",
    "predicate": [
     "self:types:dragon"
    ],
    "selectors": "{item|id}-damage-dealt",
    "uuid": "Compendium.pe.effects.Item.peMotiveDragon01",
    "range": "1",
    "value": "",
    "affects": "origin"
   }
  ]
 },
 "wfPqkBCNoGkNVDeS": {
  "pack": "moves",
  "name": "Maneuver: Hide",
  "from": [],
  "to": [],
  "effect": {
   "from": "You may Shift as if you are Slowed. If you end this movement behind Blocking Terrain or in Obscuring Terrain, make a Stealth skill check with a DC of 14 plus 1 for every creature that can observe you. On a success you become Hidden. While Hidden, you have +10 Évasion (ÉVA) against single-target attacks. Area of effect attacks do not suffer this penalty. Additionally, your next single target attack against a creature while Hidden has an increased +2 bonus to Accuracy checks, and an increased Critical and Effect Range of +1.\n\nA creature can make a contested Perception Skill Check against your Stealth Skill Check to remove your Hidden condition. Your Hidden condition is also removed if you take a hostile action against a creature, or you are damaged by a direct attack.",
   "to": "You may Shift as if you are Slowed. If you end this movement behind Blocking Terrain or in Obscuring Terrain, make a Stealth skill check with a DC of 14 plus 1 for every creature that can observe you. On a success you become Hidden. While Hidden, you have +10 Esquive (ESQ) against single-target attacks. Area of effect attacks do not suffer this penalty. Additionally, your next single target attack against a creature while Hidden has an increased +10 bonus to Accuracy checks, and an increased Critical and Effect Range of +5.\n\nA creature can make a contested Perception Skill Check against your Stealth Skill Check to remove your Hidden condition. Your Hidden condition is also removed if you take a hostile action against a creature, or you are damaged by a direct attack."
  }
 },
 "bHFPSVqFwplErRwk": {
  "pack": "effects",
  "name": "Effect: Trick Shot",
  "from": [
   {
    "key": "ActiveEffectLike",
    "predicate": [],
    "mode": "add",
    "path": "system.modifiers.critRange.mod",
    "phase": "applyAEs",
    "value": 15,
    "priority": null
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "label": "Trick Shot",
    "hideIfDisabled": false,
    "selectors": "ranged-attack",
    "value": -10
   }
  ],
  "to": [
   {
    "key": "FlatModifier",
    "predicate": [
     {
      "not": "move:range:melee"
     },
     {
      "not": "move:range:self"
     },
     {
      "not": "move:category:status"
     }
    ],
    "hideIfDisabled": false,
    "selectors": "crit-range",
    "value": 15,
    "label": "Trick Shot"
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "label": "Trick Shot",
    "hideIfDisabled": false,
    "selectors": "ranged-attack",
    "value": -10
   }
  ]
 },
 "hKDt3x8jXspwaFA2": {
  "pack": "effects",
  "name": "Effect: Beam Cannon",
  "from": [
   {
    "key": "ActiveEffectLike",
    "predicate": [],
    "mode": "add",
    "path": "system.modifiers.critRange.mod",
    "phase": "applyAEs",
    "value": 15
   },
   {
    "key": "ActiveEffectLike",
    "predicate": [],
    "mode": "add",
    "path": "system.modifiers.effectRange.mod",
    "phase": "applyAEs",
    "value": 15
   }
  ],
  "to": [
   {
    "key": "FlatModifier",
    "predicate": [
     {
      "not": "move:range:melee"
     },
     {
      "not": "move:range:self"
     },
     {
      "not": "move:area"
     }
    ],
    "hideIfDisabled": false,
    "selectors": "crit-range",
    "value": 15,
    "label": "Beam Cannon"
   },
   {
    "key": "FlatModifier",
    "predicate": [
     {
      "not": "move:range:melee"
     },
     {
      "not": "move:range:self"
     },
     {
      "not": "move:area"
     }
    ],
    "hideIfDisabled": false,
    "selectors": "effect-range",
    "value": 15,
    "label": "Beam Cannon"
   }
  ]
 },
 "i8425lVaQaZt2U1H": {
  "pack": "effects",
  "name": "Effect: Eclipse",
  "from": [
   {
    "key": "FlatModifier",
    "predicate": [],
    "selectors": [
     "ghost-damage-base",
     "dark-damage-base",
     "fairy-damage-base"
    ],
    "hideIfDisabled": false,
    "value": 3
   }
  ],
  "to": [
   {
    "key": "FlatModifier",
    "predicate": [],
    "selectors": [
     "ghost-damage-base",
     "dark-damage-base",
     "fairy-damage-base"
    ],
    "hideIfDisabled": false,
    "value": 3
   },
   {
    "key": "ActiveEffectLike",
    "predicate": [
     {
      "or": [
       "self:types:ghost",
       "self:types:dark",
       "self:types:fairy"
      ]
     }
    ],
    "mode": "add",
    "path": "system.modifiers.effectRange.mod",
    "phase": "applyAEs",
    "value": 10
   }
  ]
 },
 "uw7VK1VsedaJlhl2": {
  "pack": "effects",
  "name": "Effect: Heavy Fog",
  "from": [],
  "to": [
   {
    "key": "ActiveEffectLike",
    "predicate": [
     "self:types:psychic"
    ],
    "mode": "add",
    "path": "system.modifiers.effectRange.mod",
    "phase": "applyAEs",
    "value": 5
   }
  ]
 },
 "sY0fzMJmAQ5N9Vty": {
  "pack": "effects",
  "name": "Effect: Tule Fog",
  "from": [],
  "to": [
   {
    "key": "ActiveEffectLike",
    "predicate": [
     "self:types:psychic"
    ],
    "mode": "add",
    "path": "system.modifiers.effectRange.mod",
    "phase": "applyAEs",
    "value": 10
   }
  ]
 },
 "LNI32pzlJX2yqBlu": {
  "pack": "abilities",
  "name": "Razor Edge",
  "from": [],
  "to": [
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "selectors": "crit-range",
    "value": 10,
    "slug": "razor-edge"
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "selectors": [
     "poison-tail-crit-range",
     "aqua-tail-crit-range",
     "iron-tail-crit-range",
     "tail-slap-crit-range",
     "dragon-tail-crit-range"
    ],
    "value": 15,
    "slug": "razor-edge"
   }
  ],
  "effect": {
   "from": "Connection - Poison Tail. The user's Critical Hit Range on all Moves is increased by +2; any Moves with \"Tail\" in their name have their Critical Hit Range increased by +3 instead.",
   "to": "Connection - Poison Tail. The user's Critical Hit Range on all Moves is increased by +10; any Moves with \"Tail\" in their name have their Critical Hit Range increased by +15 instead."
  }
 },
 "mTkL67jPVruV3TVD": {
  "pack": "abilities",
  "name": "Ugly",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "damage-received",
    "uuid": "Compendium.pe.effects.Item.xE6uIFWZoYXAZQxA",
    "range": "90",
    "value": "",
    "affects": "target"
   }
  ],
  "effect": {
   "from": "The Pokémon’s Moves Flinch Targets on a roll of 19+. If a move already has a chance of Flinching foes, The effect Range is increased by +2. During the Introduction Stage of a Contest using this Pokémon, any 6s that are rolled instead count as 1s.",
   "to": "The Pokémon’s Moves Flinch Targets on a roll of 90+. If a move already has a chance of Flinching foes, The effect Range is increased by +10. During the Introduction Stage of a Contest using this Pokémon, any 6s that are rolled instead count as 1s."
  }
 },
 "I0qzmUj5HSvUYTKX": {
  "pack": "abilities",
  "name": "Frostbite",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "ice-damage-received",
    "uuid": "Compendium.pe.effects.Item.I2nVAxBFKDMe8EQt",
    "range": "85",
    "value": "",
    "affects": "target"
   }
  ],
  "effect": {
   "from": "The user's damaging Ice-Type attacks cause the target to become Slowed on 18+, and the Effect Range for Freeze on these Moves is increased by +1. If the Move does not cause Freezing, it now causes Freezing on a roll of 20.",
   "to": "The user's damaging Ice-Type attacks cause the target to become Slowed on 85+, and the Effect Range for Freeze on these Moves is increased by +5. If the Move does not cause Freezing, it now causes Freezing on a roll of 95+."
  }
 },
 "yZiHvAvegkNMcJxu": {
  "pack": "abilities",
  "name": "Fiery Crash",
  "from": [
   {
    "key": "FlatModifier",
    "predicate": [
     "move:dash"
    ],
    "hideIfDisabled": false,
    "selectors": "damage-base",
    "value": 2
   }
  ],
  "to": [
   {
    "key": "FlatModifier",
    "predicate": [
     "move:dash"
    ],
    "hideIfDisabled": false,
    "selectors": "damage-base",
    "value": 2
   },
   {
    "key": "ApplyEffect",
    "predicate": [
     "move:dash",
     {
      "not": "target:types:fire"
     }
    ],
    "selectors": "fire-damage-received",
    "uuid": "Compendium.pe.effects.Item.NA1Vn8A2h6JIIUhj",
    "range": "90",
    "value": "",
    "affects": "target"
   }
  ],
  "effect": {
   "from": "Whenever the user uses a Move with the Dash keyword, they may either increase that Move’s Damage Base by +2, or change the Move to be Fire-Type if it was not already. All Moves with the Dash keyword performed as Fire-Typed burn their target on 19+, or increase the effect range by +2 if they could already inflict Burn.\n<blockquote><b>Automation Tip:</b> The damage-base increase is automated, so when making a variant for a non-Fire type move to make it a Fire-type move; it shouldn't benefit from the Damage Base bonus, so lower the base-DB by 2 and the automation will work flawlessly!</blockquote>",
   "to": "Whenever the user uses a Move with the Dash keyword, they may either increase that Move’s Damage Base by +2, or change the Move to be Fire-Type if it was not already. All Moves with the Dash keyword performed as Fire-Typed burn their target on 90+, or increase the effect range by +10 if they could already inflict Burn.\n<blockquote><b>Automation Tip:</b> The damage-base increase is automated, so when making a variant for a non-Fire type move to make it a Fire-type move; it shouldn't benefit from the Damage Base bonus, so lower the base-DB by 2 and the automation will work flawlessly!</blockquote>"
  }
 },
 "75v2VtTChiVSf9oh": {
  "pack": "abilities",
  "name": "Ragelope",
  "from": [],
  "to": [],
  "effect": {
   "from": "The user’s Physical Attacks gain the following effect Range: On 18+, the user becomes Enraged and gains +1 Speed CS. If the user is already Enraged, they gain +1 Attack CS instead.",
   "to": "The user’s Physical Attacks gain the following effect Range: On 85+, the user becomes Enraged and gains +1 Speed CS. If the user is already Enraged, they gain +1 Attack CS instead."
  }
 },
 "Pa0AfSlUnIRrorkc": {
  "pack": "abilities",
  "name": "Lancer",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "attack",
    "option": "lancer:shift",
    "toggleable": true,
    "label": "Lancer : déplacé d'au moins 3 m"
   },
   {
    "key": "FlatModifier",
    "predicate": [
     "lancer:shift"
    ],
    "hideIfDisabled": false,
    "selectors": "crit-range",
    "value": 15,
    "label": "Lancer"
   }
  ],
  "effect": {
   "from": "During their turn, if the user Shifts at least 3 meters, they gain a +3 Bonus to Critical Hit Range until the beginning of their next turn. If they do not Shift or Disengage at all, they gain +5 Damage Reduction until the beginning of their next turn.",
   "to": "During their turn, if the user Shifts at least 3 meters, they gain a +15 Bonus to Critical Hit Range until the beginning of their next turn. If they do not Shift or Disengage at all, they gain +5 Damage Reduction until the beginning of their next turn."
  }
 },
 "GRNFFXDGwgfFxqeh": {
  "pack": "items",
  "name": "Dire Hit",
  "from": [],
  "to": [],
  "effect": {
   "from": "Increases Critical Hit Range of all moves by +2.",
   "to": "Increases Critical Hit Range of all moves by +10."
  }
 },
 "1DRUhFxU6Y72ODAA": {
  "pack": "items",
  "name": "Lansat Berry",
  "from": [],
  "to": [],
  "effect": {
   "from": "Increases Critical Range by +1 for the remainder of the encounter. Goûts : Épicé, Sucré, Acide, Sec, Amer. Tier 2.",
   "to": "Increases Critical Range by +5 for the remainder of the encounter. Goûts : Épicé, Sucré, Acide, Sec, Amer. Tier 2."
  }
 },
 "wSkGt15izAhUNZEr": {
  "pack": "edges",
  "name": "Demoralize",
  "from": [],
  "to": [],
  "effect": {
   "from": "Whenever you land a Critical Hit on a foe, that foe becomes Vulnerable. Status-Class Moves with an Accuracy Roll can “Crit” for the purposes of activating this effect on a natural roll of 19 or higher, and any effects that expand your Critical-Hit Range also expand this range.",
   "to": "Whenever you land a Critical Hit on a foe, that foe becomes Vulnerable. Status-Class Moves with an Accuracy Roll can “Crit” for the purposes of activating this effect on a natural roll of 90 or higher, and any effects that expand your Critical-Hit Range also expand this range."
  }
 }
};

export { RULES_127 };
