/**
 * Epopee, Migration120: the rules of the compendium documents the lot pe-motivation-atout
 * changed after schema 0.119 (Motivation Solaire, Atout), keyed by document id. A copy on an
 * actor whose rules still equal `from` gets `to`.
 * Written with the lot pe-motivation-atout - keep both in step.
 */
const RULES_120 = {
 "EwRmPy3U7goZDgjW": {
  "pack": "feats",
  "name": "Motivation Solaire",
  "from": [
   {
    "key": "RollOption",
    "domain": "all",
    "option": "trainer:motivation-solaire",
    "predicate": [],
    "scope": "party"
   }
  ],
  "to": [
   {
    "key": "RollOption",
    "domain": "all",
    "option": "trainer:motivation-solaire",
    "predicate": [],
    "scope": "party"
   },
   {
    "key": "FlatModifier",
    "slug": "motivation-solaire",
    "label": "Motivation Solaire — Dresseur présent ?",
    "selectors": [
     "training-quest-check"
    ],
    "value": 20,
    "predicate": [],
    "scope": "party"
   }
  ]
 },
 "Eq9EWGK88eM4HOh8": {
  "pack": "moves",
  "name": "Atout",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": [
     "{item|id}-resolved"
    ],
    "uuid": "Compendium.pe.effects.Item.23zqdbbXHCVP7QLQ",
    "affects": "origin"
   }
  ]
 }
};

export { RULES_120 };
