/**
 * Epopee, Migration121: the rules the lot pe-bdd-choix gave compendium Moves after schema
 * 0.120 - the Damage Base choices of the roll dialog (Poursuite, Assurance, Karma Beam...)
 * and the counters that raise a Damage Base (Taillade, Strafing, Shadow Reprisal, the reset
 * of Rollout and Ice Ball) - keyed by document id. A copy on an actor whose rules still
 * equal `from` gets `to`.
 * Generated from the lot pe-bdd-choix - keep both in step.
 */
const RULES_121 = {
 "4zyVHZ1t6PJsYzGX": {
  "pack": "moves",
  "name": "Poursuite",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:reaction",
    "toggleable": true,
    "label": "BDD 8 (au lieu de 4) — Réaction : un adversaire adjacent s'est éloigné de la mêlée avec vous avant que vous ayez joué ; vous vous êtes déplacé à portée de mêlée et lancez Poursuite"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-poursuite",
    "label": "BDD 8",
    "predicate": [
     "move:bdd:reaction"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 4
   }
  ]
 },
 "eQqKpKRD5wG1Hg7d": {
  "pack": "moves",
  "name": "Assurance",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-deja-blessee",
    "toggleable": true,
    "label": "BDD 12 (au lieu de 6) — la cible a déjà subi des dégâts d'une Capacité durant cette manche (une fois par Scène et par cible)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-assurance",
    "label": "BDD 12",
    "predicate": [
     "move:bdd:cible-deja-blessee"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 6
   }
  ]
 },
 "CVRqOpSE59rAnGfA": {
  "pack": "moves",
  "name": "Karma Beam",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:degats-super-efficaces",
    "toggleable": true,
    "label": "BDD 14 (au lieu de 7) — le lanceur a subi des dégâts d'une Capacité super efficace depuis la fin de son dernier tour"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-karma-beam",
    "label": "BDD 14",
    "predicate": [
     "move:bdd:degats-super-efficaces"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 7
   }
  ]
 },
 "rwXswCVSP0XtQtHh": {
  "pack": "moves",
  "name": "Lash Out",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:niveaux-perdus",
    "toggleable": true,
    "label": "BDD 15 (au lieu de 8) — le lanceur a perdu des Niveaux de Combat à cause d'une autre source que lui-même depuis la fin de son dernier tour (une fois par Scène et par adversaire)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-lash-out",
    "label": "BDD 15",
    "predicate": [
     "move:bdd:niveaux-perdus"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 7
   }
  ]
 },
 "UcNQuMWgO1s8OxcP": {
  "pack": "moves",
  "name": "Avalanche",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-a-frappe",
    "toggleable": true,
    "label": "BDD 12 (au lieu de 6) — la cible a infligé des dégâts au lanceur durant cette manche"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-avalanche",
    "label": "BDD 12",
    "predicate": [
     "move:bdd:cible-a-frappe"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 6
   }
  ]
 },
 "eWzbtm5EjwcP1GoO": {
  "pack": "moves",
  "name": "Revenge",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-a-frappe",
    "toggleable": true,
    "label": "BDD 12 (au lieu de 6) — la cible a infligé des dégâts au lanceur durant cette manche"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-revenge",
    "label": "BDD 12",
    "predicate": [
     "move:bdd:cible-a-frappe"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 6
   }
  ]
 },
 "e2FzQAiHpLJio4Dm": {
  "pack": "moves",
  "name": "Barreling Charge [CR]",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:deplace",
    "toggleable": true,
    "label": "BDD 11 (au lieu de 6) — le lanceur s'est déplacé (Shift) avant d'utiliser cette Capacité"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-barreling-charge--cr",
    "label": "BDD 11",
    "predicate": [
     "move:bdd:deplace"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 5
   }
  ]
 },
 "5ORKWU9EYYyzJOaH": {
  "pack": "moves",
  "name": "Brine",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:pv-sous-50",
    "toggleable": true,
    "label": "BDD 13 (au lieu de 7) — les Points de Vie de la cible sont sous 50 %"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-brine",
    "label": "BDD 13",
    "predicate": [
     "move:bdd:pv-sous-50"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 6
   }
  ]
 },
 "QhQ2vUo3KMKo4Xou": {
  "pack": "moves",
  "name": "Facade",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:affliction-persistante",
    "toggleable": true,
    "label": "BDD 14 (au lieu de 7) — le lanceur est affecté par une Affliction de Statut persistante"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-facade",
    "label": "BDD 14",
    "predicate": [
     "move:bdd:affliction-persistante"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 7
   }
  ]
 },
 "wXrNC5y4FKgjFtaB": {
  "pack": "moves",
  "name": "Façade",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:affliction-persistante",
    "toggleable": true,
    "label": "BDD 14 (au lieu de 7) — le lanceur est affecté par une Affliction de Statut persistante"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-façade",
    "label": "BDD 14",
    "predicate": [
     "move:bdd:affliction-persistante"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 7
   }
  ]
 },
 "ZcQjAMnTIghXQQhs": {
  "pack": "moves",
  "name": "Fickle Beam",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:d10-8-plus",
    "toggleable": true,
    "label": "BDD 16 (au lieu de 8) — le d10 lancé avant l'attaque donne 8 ou plus"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-fickle-beam",
    "label": "BDD 16",
    "predicate": [
     "move:bdd:d10-8-plus"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 8
   }
  ]
 },
 "XbAfCHhH425Ldmj4": {
  "pack": "moves",
  "name": "Hex",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-affligee",
    "toggleable": true,
    "label": "BDD 13 (au lieu de 7) — la cible a une Affliction de Statut (une fois par Scène)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-hex",
    "label": "BDD 13",
    "predicate": [
     "move:bdd:cible-affligee"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 6
   }
  ]
 },
 "kVi9L3pHt4UQIo1F": {
  "pack": "moves",
  "name": "Infernal Parade",
  "from": [
   {
    "key": "ApplyEffect",
    "predicate": {
     "not": "target:types:fire"
    },
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.NA1Vn8A2h6JIIUhj",
    "range": "80",
    "value": "",
    "affects": "target"
   }
  ],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": {
     "not": "target:types:fire"
    },
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.NA1Vn8A2h6JIIUhj",
    "range": "80",
    "value": "",
    "affects": "target"
   },
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-statut",
    "toggleable": true,
    "label": "BDD 12 (au lieu de 6) — au moins une cible a une Condition de Statut (une fois par Scène)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-infernal-parade",
    "label": "BDD 12",
    "predicate": [
     "move:bdd:cible-statut"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 6
   }
  ]
 },
 "8frJ1rnKqBmGvKC0": {
  "pack": "moves",
  "name": "Payback",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-a-frappe",
    "toggleable": true,
    "label": "BDD 10 (au lieu de 5) — la cible a touché le lanceur avec une Capacité de dégâts au tour précédent"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-payback",
    "label": "BDD 10",
    "predicate": [
     "move:bdd:cible-a-frappe"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 5
   }
  ]
 },
 "gj6as9GvkRfrEoWI": {
  "pack": "moves",
  "name": "Perplex",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-confuse",
    "toggleable": true,
    "label": "BDD 13 (au lieu de 7) — la cible est Confuse"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-perplex",
    "label": "BDD 13",
    "predicate": [
     "move:bdd:cible-confuse"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 6
   }
  ]
 },
 "dfossE0l2c5ncR5O": {
  "pack": "moves",
  "name": "Psyblade",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:terrain-electrique",
    "toggleable": true,
    "label": "BDD 12 (au lieu de 8) — le lanceur se trouve sur un Terrain Électrique"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-psyblade",
    "label": "BDD 12",
    "predicate": [
     "move:bdd:terrain-electrique"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 4
   }
  ]
 },
 "P0VBbEO76A1KyQIM": {
  "pack": "moves",
  "name": "Retaliate",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:allie-ko",
    "toggleable": true,
    "label": "BDD 14 (au lieu de 7) — un allié a été mis K.O. par une Capacité de dégâts de la cible durant les 2 dernières manches"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-retaliate",
    "label": "BDD 14",
    "predicate": [
     "move:bdd:allie-ko"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 7
   }
  ]
 },
 "PAuP48f24pXrdEft": {
  "pack": "moves",
  "name": "Smelling Salts",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-paralysee",
    "toggleable": true,
    "label": "BDD 14 (au lieu de 7) — la cible est Paralysée (la Paralysie est guérie)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-smelling-salts",
    "label": "BDD 14",
    "predicate": [
     "move:bdd:cible-paralysee"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 7
   }
  ]
 },
 "njDhrwdkaxptmo9D": {
  "pack": "moves",
  "name": "Temper Flare",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:derniere-ratee",
    "toggleable": true,
    "label": "BDD 15 (au lieu de 8) — la dernière Capacité du lanceur au tour précédent a raté, n'a affecté aucune de ses cibles ou n'a pas pu être utilisée"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-temper-flare",
    "label": "BDD 15",
    "predicate": [
     "move:bdd:derniere-ratee"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 7
   }
  ]
 },
 "2sgLgahHycXD5OuT": {
  "pack": "moves",
  "name": "Trépignement",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:derniere-ratee",
    "toggleable": true,
    "label": "BDD 15 (au lieu de 8) — la dernière attaque du lanceur a échoué ou raté"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-trépignement",
    "label": "BDD 15",
    "predicate": [
     "move:bdd:derniere-ratee"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 7
   }
  ]
 },
 "XFAP16yE2fKZRExS": {
  "pack": "moves",
  "name": "Tornade",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-en-l-air",
    "toggleable": true,
    "label": "BDD 8 (au lieu de 4) — la cible est dans les airs suite à Rebond, Vol ou Chute Libre (la Portée est ignorée)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-tornade",
    "label": "BDD 8",
    "predicate": [
     "move:bdd:cible-en-l-air"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 4
   }
  ]
 },
 "CCtm8sYMR7X45ZwK": {
  "pack": "moves",
  "name": "Twister",
  "from": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-received",
    "uuid": "Compendium.pe.effects.Item.xE6uIFWZoYXAZQxA",
    "range": "85",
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
    "range": "85",
    "value": "",
    "affects": "target"
   },
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-en-l-air",
    "toggleable": true,
    "label": "BDD 8 (au lieu de 4) — la cible est en l'air suite à Bounce, Fly ou Sky Drop au-dessus de l'explosion (la Portée est ignorée)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-twister",
    "label": "BDD 8",
    "predicate": [
     "move:bdd:cible-en-l-air"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 4
   }
  ]
 },
 "DKcoWwUTCJWg58nw": {
  "pack": "moves",
  "name": "Venoshock",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-empoisonnee",
    "toggleable": true,
    "label": "BDD 13 (au lieu de 7) — la cible est Empoisonnée"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-venoshock",
    "label": "BDD 13",
    "predicate": [
     "move:bdd:cible-empoisonnee"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 6
   }
  ]
 },
 "i8Tk10Ud6ybLXxzE": {
  "pack": "moves",
  "name": "Wake-Up Slap",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-endormie",
    "toggleable": true,
    "label": "BDD 10 (au lieu de 5) — la cible est Endormie (le Sommeil est guéri)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-wake-up-slap",
    "label": "BDD 10",
    "predicate": [
     "move:bdd:cible-endormie"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 5
   }
  ]
 },
 "K0FacvVgLhcFubUs": {
  "pack": "moves",
  "name": "Wind Shear",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:cible-pas-agi",
    "toggleable": true,
    "label": "BDD 10 (au lieu de 5) — la cible n'a pas encore agi durant cette manche"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-wind-shear",
    "label": "BDD 10",
    "predicate": [
     "move:bdd:cible-pas-agi"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 5
   }
  ]
 },
 "VsFJounIwoSOu8g4": {
  "pack": "moves",
  "name": "Acrobatics",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:sans-objet",
    "toggleable": true,
    "label": "BDD 11 (au lieu de 6) — le lanceur ne tient aucun objet"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-acrobatics",
    "label": "BDD 11",
    "predicate": [
     "move:bdd:sans-objet"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 5
   }
  ]
 },
 "gOhBiJMpOl84MLaX": {
  "pack": "moves",
  "name": "Echo",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:manche-precedente",
    "toggleable": true,
    "label": "BDD 8 (au lieu de 4) — Écho a été utilisé par un autre Pokémon ou Dresseur de la Rencontre à une manche précédente (+4)"
   },
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:deux-manches",
    "toggleable": true,
    "label": "BDD 12 (au lieu de 4) — Écho a été utilisé par un autre Pokémon ou Dresseur de la Rencontre durant les deux manches précédentes (+8)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-echo",
    "label": "BDD 8",
    "predicate": [
     "move:bdd:manche-precedente"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 4
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-echo",
    "label": "BDD 12",
    "predicate": [
     "move:bdd:deux-manches"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 8
   }
  ]
 },
 "SCpGuDX62ib2szJ4": {
  "pack": "moves",
  "name": "Éclair Croix",
  "from": [],
  "to": [
   {
    "key": "RollOption",
    "domain": "{item|id}-attack",
    "option": "move:bdd:flamme-croix",
    "toggleable": true,
    "label": "BDD 13 (au lieu de 10) — Flamme Croix a été utilisée ce tour ou le précédent par un participant de la Rencontre (+3)"
   },
   {
    "key": "FlatModifier",
    "slug": "bdd-éclair-croix",
    "label": "BDD 13",
    "predicate": [
     "move:bdd:flamme-croix"
    ],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": 3
   }
  ]
 },
 "4W8tzNRKdmn0WRYd": {
  "pack": "moves",
  "name": "Taillade",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": [
     "{item|id}-damage-dealt"
    ],
    "uuid": "Compendium.pe.effects.Item.fBdpmf2NPsVqcjYs",
    "affects": "origin"
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": "min(max(@actor.flags.pe.taillade,0), 3) * 4",
    "label": "Compteurs de Taillade"
   },
   {
    "key": "RemoveEffect",
    "predicate": [],
    "selectors": [
     "{item|id}-missed"
    ],
    "effect": "effet-compteur-de-taillade"
   }
  ]
 },
 "He1H4l9py8OcGKHs": {
  "pack": "moves",
  "name": "Strafing",
  "from": [],
  "to": [
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": [
     "{item|id}-damage-dealt"
    ],
    "uuid": "Compendium.pe.effects.Item.tDgCqLndEkceffLw",
    "affects": "origin"
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": "min(max(@actor.flags.pe.strafing,0), 3) * 4",
    "label": "Compteurs de Strafing"
   },
   {
    "key": "RemoveEffect",
    "predicate": [],
    "selectors": [
     "{item|id}-missed"
    ],
    "effect": "effet-compteur-de-strafing"
   }
  ]
 },
 "nzhedIfXpsZWaEx9": {
  "pack": "moves",
  "name": "Rollout",
  "from": [
   {
    "key": "FlatModifier",
    "predicate": {
     "and": [
      "effect:defense-curl"
     ]
    },
    "hideIfDisabled": false,
    "selectors": "rollout-damage-roll",
    "value": 10,
    "label": "Defense Curl"
   },
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-dealt",
    "uuid": "Compendium.pe.effects.Item.B9MPZ7Xns8D0AtR3",
    "range": "1",
    "value": "",
    "affects": "origin"
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "selectors": "rollout-damage-base",
    "value": "min(max(@actor.flags.pe.rollout,0), 3) * 4"
   }
  ],
  "to": [
   {
    "key": "FlatModifier",
    "predicate": {
     "and": [
      "effect:defense-curl"
     ]
    },
    "hideIfDisabled": false,
    "selectors": "rollout-damage-roll",
    "value": 10,
    "label": "Defense Curl"
   },
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-dealt",
    "uuid": "Compendium.pe.effects.Item.B9MPZ7Xns8D0AtR3",
    "range": "1",
    "value": "",
    "affects": "origin"
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "selectors": "rollout-damage-base",
    "value": "min(max(@actor.flags.pe.rollout,0), 3) * 4"
   },
   {
    "key": "RemoveEffect",
    "predicate": [],
    "selectors": [
     "{item|id}-missed"
    ],
    "effect": "effect-rollout-combo"
   }
  ]
 },
 "ex74EBhS1mJeFGhG": {
  "pack": "moves",
  "name": "Ice Ball",
  "from": [
   {
    "key": "FlatModifier",
    "predicate": {
     "and": [
      "effect:defense-curl"
     ]
    },
    "hideIfDisabled": false,
    "selectors": "ice-ball-damage-roll",
    "value": 10,
    "label": "Defense Curl"
   },
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-dealt",
    "uuid": "Compendium.pe.effects.Item.TLumhP0tLbp1YgsE",
    "range": "1",
    "value": "",
    "affects": "origin"
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "selectors": "ice-ball-damage-base",
    "value": "min(max(@actor.flags.pe.iceBall,0), 4) * 3"
   }
  ],
  "to": [
   {
    "key": "FlatModifier",
    "predicate": {
     "and": [
      "effect:defense-curl"
     ]
    },
    "hideIfDisabled": false,
    "selectors": "ice-ball-damage-roll",
    "value": 10,
    "label": "Defense Curl"
   },
   {
    "key": "ApplyEffect",
    "predicate": [],
    "selectors": "{item|id}-damage-dealt",
    "uuid": "Compendium.pe.effects.Item.TLumhP0tLbp1YgsE",
    "range": "1",
    "value": "",
    "affects": "origin"
   },
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "selectors": "ice-ball-damage-base",
    "value": "min(max(@actor.flags.pe.iceBall,0), 4) * 3"
   },
   {
    "key": "RemoveEffect",
    "predicate": [],
    "selectors": [
     "{item|id}-missed"
    ],
    "effect": "effect-ice-ball-combo"
   }
  ]
 },
 "D6nEygRIeiUOgUDJ": {
  "pack": "moves",
  "name": "Shadow Reprisal",
  "from": [],
  "to": [
   {
    "key": "FlatModifier",
    "predicate": [],
    "hideIfDisabled": false,
    "label": "Blessures du lanceur",
    "selectors": [
     "{item|id}-damage-base"
    ],
    "value": "{actor|system.health.injuries}"
   }
  ]
 }
};

export { RULES_121 };
