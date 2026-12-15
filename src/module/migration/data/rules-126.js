/**
 * Epopee, Migration126: the secondary effects the lot pe-effets-secondaires fixed on compendium
 * Moves (wrong threshold, or no rule at all), keyed by document id. A copy on an actor whose
 * rules still equal `from` gets `to`; its text is replaced only if it still equals `effect.from`.
 * Generated from the lot pe-effets-secondaires - keep both in step.
 */
const RULES_126 = {
 "Zl9s4r9bKURTf07l": {
  "pack": "moves",
  "name": "Lame d’Air",
  "from": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.xE6uIFWZoYXAZQxA",
    "range": "95",
    "value": "",
    "affects": "target"
   }
  ],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.xE6uIFWZoYXAZQxA",
    "range": "70",
    "value": "",
    "affects": "target"
   }
  ]
 },
 "gjJCmUqOke3rU4WR": {
  "pack": "moves",
  "name": "Storm of Gold",
  "from": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.pLKjxFPUOZQHAcXH",
    "range": "1",
    "value": "",
    "affects": "target"
   }
  ],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.pLKjxFPUOZQHAcXH",
    "range": "90",
    "value": "",
    "affects": "target"
   }
  ]
 },
 "cK0zGcRAhb26xJor": {
  "pack": "moves",
  "name": "Resonance Beam",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.oZPhOudnv1KvXxMS",
    "range": "95",
    "value": "",
    "affects": "target"
   }
  ],
  "effect": {
   "from": "All targets have their Special Defense lowered by 1 Combat Stage on 95+. This Effect Range is extended by +1 for each foe targeted by this Move.",
   "to": "All targets have their Special Defense lowered by 1 Combat Stage on 95+. This Effect Range is extended by +5 for each foe targeted by this Move."
  }
 },
 "LUIEdoSRzg2bt0Xp": {
  "pack": "moves",
  "name": "Shadow Corruption",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": {
     "not": "target:types:fire"
    },
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.NA1Vn8A2h6JIIUhj",
    "range": "90",
    "value": "",
    "affects": "target"
   },
   {
    "key": "ApplyEffect",
    "predicate": {
     "not": "target:types:poison"
    },
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.299X6pActAV8ITz7",
    "range": "90",
    "value": "",
    "affects": "target"
   }
  ]
 },
 "MQBFwd6gyr0JtnVf": {
  "pack": "moves",
  "name": "Springtide Storm",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:mode:therian",
    "toggleable": true,
    "label": "Lanceur en Forme Thérian"
   },
   {
    "key": "ApplyEffect",
    "predicate": [
     {
      "not": "move:mode:therian"
     }
    ],
    "selectors": "{item|id}-damage-dealt",
    "uuid": "Compendium.pe.effects.Item.VpHLQKjdMiwwVGRQ",
    "range": "75",
    "value": "",
    "affects": "origin"
   },
   {
    "key": "ApplyEffect",
    "predicate": [
     "move:mode:therian"
    ],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.0oEMBmP0vF9hyYeS",
    "range": "75",
    "value": "",
    "affects": "target"
   }
  ]
 }
};

export { RULES_126 };
