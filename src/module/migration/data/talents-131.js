// Epopee: the rules of the lots pe-talents-auto and pe-capacites-auto-2, for the copies already on actors (Migration131Talents).
// Generated with the lot. `from`: the rules of the old compendium ; `to`: the new ones, without what only
// works when the item is created (GrantItem, ChoiceSet).
export const RULES_131 = {
    // Abominable
    "W3vM5lPhAp2PKHsh": { from: [{"key": "ActiveEffectLike", "predicate": [], "mode": "add", "path": "system.modifiers.baseStats.hp.mod", "phase": "applyAEs", "value": 5, "priority": null}], to: [{"key": "ActiveEffectLike", "predicate": [], "mode": "add", "path": "system.modifiers.baseStats.hp.mod", "phase": "applyAEs", "value": 5, "priority": null}, {"key": "RollOption", "domain": "all", "option": "immunity:recoil", "predicate": []}] },
    // Absorb Force
    "KjHj0iWe2S1gs9m6": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "note": "Résisté d'un cran de plus : annulez les dégâts, puis appliquez-les avec le bouton « Résisté ».", "predicate": ["move:category:physical", "struck:damaged"]}] },
    // Adorable
    "QcBnCXTD9BZnWysQ": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spdef": 1}}, {"key": "MoveEffect", "on": "activate", "affects": "allies", "radius": 5, "cure": ["infatuation"]}] },
    // Aerilate
    "3PZZw9e2s57SUIbw": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.flying", "value": "flying", "type": "Flying"}], "predicate": ["move:type:normal", {"not": "move:category:status"}], "optional": true}] },
    // Aftermath
    "EAhDfKnNumHpy5QW": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "around", "radius": 1, "hp": -3, "hpUnit": "tick", "predicate": ["self:ko"]}] },
    // Allure
    "Y88ioePHYUXO8UB5": { from: [], to: [{"key": "MoveEffect", "on": "activate", "bonuses": {"esquive": -5}, "note": "Une fois par scène et par cible. Cible de genre opposé."}] },
    // Amplifier
    "PGoLGF0O3D9uOsi5": { from: [], to: [{"key": "FlatModifier", "selectors": ["damage-roll"], "value": 10, "predicate": ["move:sonic"], "hideIfDisabled": true}] },
    // Anger Point
    "l0RWurLqH7ER4k13": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "status": "rage", "stages": {"atk": 6}, "predicate": ["struck:critical"]}] },
    // Anger Shell
    "qufzZI7dlctoYKN2": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"def": -1, "spdef": -1, "atk": 1, "spatk": 1, "spd": 1}, "optional": true, "note": "À retirer si les PV repassent au-dessus de la moitié.", "predicate": ["self:hp:half", "struck:damaged"]}] },
    // Annule Garde
    "muGRkhx0nnHRteP7": { from: [], to: [{"key": "FlatModifier", "selectors": ["attack-roll"], "value": 15, "predicate": [], "hideIfDisabled": false}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "value": -15, "predicate": [], "phase": "applyAEs", "priority": null}] },
    // Anticipation
    "ecHI9zYQZG8UWvuz": { from: [], to: [{"key": "FlatModifier", "selectors": ["evasion"], "value": 10, "predicate": ["move:super-effective"], "hideIfDisabled": true, "label": "Anticipation"}] },
    // Aqua Boost
    "HcmWYYnYlUSLKxpv": { from: [], to: [{"key": "MoveEffect", "on": "activate", "bonuses": {"damage": 5}, "rounds": 1, "note": "Allié adjacent qui utilise une Capacité Eau ; à retirer après l'attaque."}] },
    // Arena Trap
    "X2YtNsIATMTDMR6o": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "foes", "radius": 5, "status": "slowed", "note": "Sans effet sur une cible qui a 4 ou plus en Vol, Lévitation ou Creusement.", "predicate": [{"not": "nearby:types:flying"}]}] },
    // Armurmagma
    "hMzd6dUVY7WpGbfh": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:burned", "predicate": []}, {"key": "MoveEffect", "on": "struck", "hp": -1, "hpUnit": "fragment", "predicate": ["move:range:melee", {"not": "target:types:fire"}]}] },
    // Aroma Veil
    "1YDLQooqs76EMNt1": { from: [], to: [{"key": "MassApplyEffect", "uuid": "Compendium.pe.effects.Item.peTalAromaVoile1", "mode": "emanation", "range": 1, "alliance": "allies", "includeSelf": true, "predicate": []}] },
    // Atomize
    "4N3no6tBYnkaeeAl": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.nuclear", "value": "nuclear", "type": "Nuclear"}], "predicate": ["move:type:normal", {"not": "move:category:status"}], "optional": true}] },
    // Attention
    "uM561WHxXwcdrMWl": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:suppressed", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:fear", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:flinch", "predicate": []}] },
    // Bad Dreams
    "s4tS05rHSzDskJST": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "around", "radius": 5, "hp": -1, "hpUnit": "tick", "predicate": [{"or": ["nearby:condition:sleep", "nearby:condition:bad-sleep"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "note": "Seulement si au moins une cible endormie a perdu des PV."}] },
    // Battle Armor
    "gHfEkYe9Vdc6TqeX": { from: [], to: [{"key": "Effectiveness", "type": "critical-hit", "value": 0, "predicate": []}] },
    // Beads of Ruin
    "Dwx3kL6w2qpS5DfN": { from: [], to: [{"key": "MoveEffect", "on": "enter", "affects": "around", "radius": 5, "stages": {"spdef": -1}}] },
    // Beam Cannon
    "oQGRnCpDOKK3uJgc": { from: [], to: [{"key": "FlatModifier", "selectors": ["crit-range", "effect-range"], "value": 15, "predicate": [{"not": "move:range:melee"}, {"not": "move:area"}], "hideIfDisabled": true, "label": "Beam Cannon"}] },
    // Beast Boost
    "w65GEJmupufS4gK8": { from: [], to: [{"key": "MoveEffect", "affects": "user", "stages": {"highest": 1}, "predicate": ["target:ko", {"not": "move:category:status"}]}] },
    // Beautiful
    "IBPqaFxBY1vSEx2M": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spatk": 1}}, {"key": "MoveEffect", "on": "activate", "affects": "allies", "radius": 5, "cure": ["rage"]}] },
    // Berserk
    "B7b3UK6LvcCqiTAI": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spatk": 1}, "optional": true, "note": "Première fois sous la moitié des PV pendant la rencontre.", "predicate": ["self:hp:half", "struck:damaged"]}] },
    // Big Pecks
    "Deo4fYsYQEKwBe3H": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:stages:def", "predicate": []}] },
    // Blaze Boost
    "htJlklZ7oog0fZfx": { from: [], to: [{"key": "MoveEffect", "affects": "user", "stages": {"atk": 1, "spatk": 1, "spd": 1}, "predicate": ["move:type:fire", {"or": ["hit:critical", "target:ko"]}]}] },
    // Blessed Touch
    "1XxCmfuerxn6eMFl": { from: [], to: [{"key": "MoveEffect", "on": "activate", "hp": 25}] },
    // Bloodlust
    "GuCrDDGtv3C6CCr9": { from: [], to: [{"key": "MoveEffect", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "predicate": ["move:range:melee", {"not": "move:category:status"}]}] },
    // Blow Away
    "AXT5jalun16hVecE": { from: [{"key": "GrantItem", "predicate": [], "allowDuplicate": false, "uuid": "Compendium.pe.moves.Item.DCD0giVPub7Agz5U"}], to: [{"key": "GrantItem", "predicate": [], "allowDuplicate": false, "uuid": "Compendium.pe.moves.Item.DCD0giVPub7Agz5U"}, {"key": "MoveEffect", "hp": -1, "hpUnit": "tick", "note": "Repoussée de 2 m supplémentaires.", "predicate": [{"or": ["move:slug:whirlwind", "move:slug:cyclone"]}]}] },
    // Brimstone
    "LsevtHLkLeZf2FF4": { from: [], to: [{"key": "MoveEffect", "status": "poisoned", "predicate": [{"or": ["move:type:fire", "move:type:poison"]}, {"not": "move:category:status"}, "hit:inflicted:burned"]}, {"key": "MoveEffect", "status": "burned", "predicate": [{"or": ["move:type:fire", "move:type:poison"]}, {"not": "move:category:status"}, "hit:inflicted:poisoned"]}] },
    // Brise Moule
    "XUKqSH4Bt2Ofps47": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "self:ignores:defensive", "predicate": []}] },
    // Bulletproof
    "sK4HKyvIQrumnNOm": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalResist00001", "predicate": [{"not": "move:range:melee"}, {"not": "move:area"}, {"not": "origin:ignores:defensive"}]}] },
    // Bully
    "77wWcWPZRDWaq8Dh": { from: [], to: [{"key": "MoveEffect", "status": "tripped", "note": "La cible est repoussée de 2 m.", "predicate": ["move:range:melee", "move:super-effective", {"not": "move:category:status"}]}] },
    // Capsicum
    "px0Ph9hc3PjA3D5H": { from: [], to: [{"key": "MoveEffect", "range": 85, "status": "burned", "predicate": ["move:range:melee", {"not": "move:category:status"}]}, {"key": "MoveEffect", "range": 85, "status": "seeded", "predicate": [{"not": "move:range:melee"}, {"not": "move:category:status"}]}] },
    // Cave Crasher
    "KbDf9PYW1vwrlAg4": { from: [], to: [{"key": "Effectiveness", "type": "ground", "value": 0.5, "predicate": []}, {"key": "Effectiveness", "type": "rock", "value": 0.5, "predicate": []}] },
    // Celebrate
    "xhjgbopRyNS1nOHB": { from: [], to: [{"key": "MoveEffect", "affects": "user", "note": "Peut se Désengager immédiatement, de 2 m (Action Gratuite).", "predicate": [{"not": "move:category:status"}]}] },
    // Chemical Romance
    "6vEUIlqpSJbIOAO1": { from: [], to: [{"key": "MoveEffect", "status": "infatuation", "optional": true, "note": "Cible masculine seulement.", "predicate": [{"or": ["move:slug:poison-gas", "move:slug:gaz-toxik", "move:slug:smog", "move:slug:purédpois", "move:slug:sweet-scent", "move:slug:doux-parfum", "move:slug:toxic", "move:slug:toxik", "move:slug:venom-drench", "move:slug:piège-de-venin"]}]}] },
    // Cherry Power
    "Ej6QXSx8mj5o5gBd": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "tempHp": 15, "tempHpUnit": "flat", "cure": ["persistent"]}] },
    // Chilling Neigh
    "b3qkInE7eettfwdH": { from: [], to: [{"key": "MoveEffect", "affects": "user", "stages": {"atk": 1}, "predicate": ["target:ko", {"not": "move:category:status"}]}, {"key": "MoveEffect", "affects": "foes", "radius": 3, "bonuses": {"esquive": -10}, "rounds": 1, "predicate": ["target:ko", {"not": "move:category:status"}]}] },
    // Chlorofury
    "xNUrDN3kHhd950Ao": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spatk": 1, "spdef": 1}}] },
    // Clear Body
    "SgZgmNYHuMbt7JF2": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:stages", "predicate": []}] },
    // Coldfire Star
    "EzadWaH8DQwXpo2D": { from: [], to: [{"key": "MoveEffect", "status": "frostbite", "ignoreImmunity": true, "predicate": ["move:type:fire", {"not": "move:category:status"}]}, {"key": "MoveEffect", "status": "burned", "ignoreImmunity": true, "predicate": ["move:type:ice", {"not": "move:category:status"}]}] },
    // Color Change
    "8LHjafD9K0e6b3Ol": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "typeChange": "set", "type": "move", "predicate": ["struck:damaged"]}] },
    // Comatose
    "B0SBftnSfi7AlcaY": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "status": "sleep", "hp": 1, "hpUnit": "tick", "note": "Agit normalement en dormant et ne subit aucune autre pénalité du Sommeil."}] },
    // Competitive
    "x1VbzOOsXuMk9Tzg": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "stages:answer:spatk:2", "predicate": []}] },
    // Conditioning
    "iT5CV1hCPp88Wt1o": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "bonuses": {"reduction": 5}, "rounds": 1, "optional": true, "note": "Contre cette Capacité seulement ; +5 de plus si elle le touche encore.", "predicate": ["struck:damaged"]}] },
    // Confidence
    "dnokBxCkJAn5nqHN": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "allies", "stages": {"atk": 1}, "choice": "Quelle MdS augmenter ?", "radius": 5}, {"key": "MoveEffect", "on": "activate", "affects": "allies", "stages": {"def": 1}, "choice": "Quelle MdS augmenter ?", "radius": 5}, {"key": "MoveEffect", "on": "activate", "affects": "allies", "stages": {"spatk": 1}, "choice": "Quelle MdS augmenter ?", "radius": 5}, {"key": "MoveEffect", "on": "activate", "affects": "allies", "stages": {"spdef": 1}, "choice": "Quelle MdS augmenter ?", "radius": 5}, {"key": "MoveEffect", "on": "activate", "affects": "allies", "stages": {"spd": 1}, "choice": "Quelle MdS augmenter ?", "radius": 5}] },
    // Conqueror
    "Xz4QIzfP5tuvCiaU": { from: [], to: [{"key": "MoveEffect", "affects": "user", "stages": {"atk": 1, "spatk": 1, "spd": 1}, "predicate": ["target:ko", {"not": "move:category:status"}]}] },
    // Content
    "KrrxssWj29T5j65C": { from: [], to: [{"key": "MoveEffect", "on": "turn-end", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "optional": true, "note": "Seulement sans Attaque Physique ou Spéciale à ce tour."}] },
    // Contrary
    "fKuIlxWlLGIgXjVk": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "stages:invert", "predicate": []}] },
    // Conundrum
    "ztIuA3pnEPOoUdeI": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "confused", "predicate": ["move:range:melee"]}] },
    // Copy Master
    "M6sQilkBRtWPkuBP": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "stages": {"atk": 1}, "choice": "Quelle MdS augmenter ?", "predicate": [{"or": ["move:slug:copycat", "move:slug:photocopie", "move:slug:mimic", "move:slug:copie"]}]}, {"key": "MoveEffect", "on": "use", "affects": "user", "stages": {"def": 1}, "choice": "Quelle MdS augmenter ?", "predicate": [{"or": ["move:slug:copycat", "move:slug:photocopie", "move:slug:mimic", "move:slug:copie"]}]}, {"key": "MoveEffect", "on": "use", "affects": "user", "stages": {"spatk": 1}, "choice": "Quelle MdS augmenter ?", "predicate": [{"or": ["move:slug:copycat", "move:slug:photocopie", "move:slug:mimic", "move:slug:copie"]}]}, {"key": "MoveEffect", "on": "use", "affects": "user", "stages": {"spdef": 1}, "choice": "Quelle MdS augmenter ?", "predicate": [{"or": ["move:slug:copycat", "move:slug:photocopie", "move:slug:mimic", "move:slug:copie"]}]}, {"key": "MoveEffect", "on": "use", "affects": "user", "stages": {"spd": 1}, "choice": "Quelle MdS augmenter ?", "predicate": [{"or": ["move:slug:copycat", "move:slug:photocopie", "move:slug:mimic", "move:slug:copie"]}]}] },
    // Corps Ardent
    "vF0vjHMDikFAthFY": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "burned", "predicate": ["move:range:melee"]}] },
    // Cotton Down
    "OGwyI9qtTIdXHfkc": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "around", "radius": 1, "stages": {"spd": -1}, "status": "slowed", "predicate": [{"not": "move:category:status"}]}] },
    // Covert
    "XOgLdxGN7qZaVhQk": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "bonuses": {"esquive": 10}, "note": "Sur un terrain lié à son habitat naturel ; à retirer en le quittant."}] },
    // Crippling Poison
    "UZZ0E1bnjOI9iwDW": { from: [], to: [{"key": "MoveEffect", "range": 85, "status": "paralysis", "predicate": ["move:type:poison", {"not": "move:category:status"}]}] },
    // Cruelty
    "6XpwCLUT2uMAN0aM": { from: [], to: [{"key": "MoveEffect", "on": "activate", "note": "L'Épopée n'a pas de Blessures : les effets « achetés » sont à la discrétion du MJ."}] },
    // Curious Medicine
    "mBCeDJE7pvlt0rYU": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "allies", "radius": 2, "clearStages": "all"}] },
    // Cursed Body
    "eq6HX7kv2a2Fo51U": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "disabled", "note": "La Capacité qui a touché est Entravée.", "predicate": ["struck:damaged"]}] },
    // Cute Charm
    "AgnYj2VubiCsPwJh": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "infatuation", "note": "Adversaire de genre opposé seulement.", "predicate": ["move:range:melee"]}] },
    // Cute Tears
    "dlVPTqac1upNqHFb": { from: [], to: [{"key": "MoveEffect", "on": "struck", "stages": {"moveAttack": -2}, "predicate": ["struck:damaged"]}] },
    // Cérébro-Force
    "8nPRICsIbi4fpoya": { from: [], to: [{"key": "FlatModifier", "selectors": ["damage-roll"], "value": 10, "predicate": ["move:super-effective"], "hideIfDisabled": true, "label": "Cérébro-Force"}] },
    // Danger Syrup
    "JM87rlp0Y9maAWQs": { from: [], to: [{"key": "MoveEffect", "status": "blindness", "note": "Aveuglé pendant 1 manche.", "predicate": [{"or": ["move:slug:sweet-scent", "move:slug:doux-parfum"]}]}] },
    // Dark Shroud
    "BIw7KblluB24yoCb": { from: [{"key": "Effectiveness", "predicate": [], "type": "dark", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "dark", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"def": 1}, "choice": "Quelle MdS augmenter ?", "predicate": ["move:type:dark"]}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spdef": 1}, "choice": "Quelle MdS augmenter ?", "predicate": ["move:type:dark"]}] },
    // Dauntless Shield
    "DWrsl2XJfMPWlhDP": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.def.stage.mod", "value": 1, "predicate": [], "phase": "applyAEs", "priority": null}] },
    // Deadly Poison
    "oA45nsUcwtBPKXnW": { from: [], to: [{"key": "MoveEffect", "cure": ["poisoned"], "status": "badly-poisoned", "predicate": ["hit:inflicted:poisoned"]}] },
    // Deafening Wail
    "Zhi5GqsYAdHaG8pn": { from: [], to: [{"key": "FlatModifier", "selectors": ["damage-base"], "value": 2, "predicate": ["move:sonic"], "hideIfDisabled": true}, {"key": "MoveEffect", "range": 90, "status": "flinch", "predicate": ["move:sonic"]}] },
    // Decoy
    "IFgjMY4bmZjv9gcP": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "bonuses": {"esquive": 10}, "rounds": 1, "note": "Utilise Par Ici comme Action Gratuite."}] },
    // Deep Freeze
    "OT7U6R75akg5oqnG": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "frostbite", "note": "Guérie d'office après une manche complète.", "predicate": ["move:range:melee"]}] },
    // Deep Sleep
    "Ako2T5VcV3KdMOLJ": { from: [], to: [{"key": "MoveEffect", "on": "turn-end", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": [{"or": ["self:condition:sleep", "self:condition:bad-sleep"]}]}] },
    // Defiant
    "IKiA2uqsUeMpDYji": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "stages:answer:atk:2", "predicate": []}] },
    // Defy Death
    "hccoP35m1qpEJxeW": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "hp": 1, "hpUnit": "tick", "note": "L'Épopée n'a pas de Blessures : un Tick par activation."}] },
    // Delayed Reaction
    "3nFjTplgnnScSvaY": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "hp": "@damage/2", "hpUnit": "flat", "note": "Le porteur perdra autant de PV à la fin de son prochain tour.", "predicate": ["struck:damaged"]}] },
    // Desert Weather
    "Zj5ffH0DXjm8WW6O": { from: [], to: [{"key": "Effectiveness", "type": "fire", "value": 0.5, "predicate": ["environment:weather:sunny"]}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "predicate": ["weather:rainy"]}] },
    // Dire Spore
    "i0YDegKH3iLl8NT1": { from: [], to: [{"key": "MoveEffect", "status": "poisoned", "predicate": ["move:slug:spore"]}] },
    // Discipline
    "kHDxnwsm7KNgQuQY": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["confused"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:confused"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["infatuation"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:infatuation"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["rage"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:rage"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["flinch"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:flinch"]}] },
    // Disenchant
    "fwYCaypQKo8ECROR": { from: [], to: [{"key": "Effectiveness", "type": "fairy", "value": 0, "predicate": []}, {"key": "MoveEffect", "on": "struck", "stages": {"moveAttack": -1}, "predicate": ["move:type:fairy", {"not": "move:category:status"}]}] },
    // Disguise
    "p9g254MgGjtGMLSx": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "note": "L'attaque rate : annulez ses dégâts et ses effets (bouton Annuler), puis augmentez une MdS de 1.", "predicate": ["struck:damaged"]}] },
    // Dodge
    "TAtIrb9iZKJLUtQT": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "note": "La Capacité rate : annulez ses dégâts et ses effets (bouton Annuler).", "predicate": ["struck:damaged"]}] },
    // Download
    "2QcBRFuNlyFtyeI8": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"atk": 1}, "choice": "DÉF de la cible plus basse : ATQ. DÉF SPÉ plus basse : ATQ SPÉ."}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spatk": 1}, "choice": "DÉF de la cible plus basse : ATQ. DÉF SPÉ plus basse : ATQ SPÉ."}] },
    // Dream Smoke
    "UYdp8d9xsPx8ctf0": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "sleep", "predicate": ["move:range:melee"]}] },
    // Dreamspinner
    "eGc2EqV466HWVYor": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "foes", "radius": 3, "hp": -1, "hpUnit": "tick", "predicate": [{"or": ["nearby:condition:sleep", "nearby:condition:bad-sleep"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "tempHp": 1, "tempHpUnit": "tick"}] },
    // Dry Skin
    "dfNUGlG3CmFkmvS2": { from: [{"key": "Effectiveness", "predicate": [], "type": "water", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "water", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "hp": -1, "hpUnit": "tick", "predicate": ["move:type:fire", "struck:damaged"]}, {"key": "MoveEffect", "on": "struck", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": ["move:type:water"]}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "hp": -1, "hpUnit": "tick", "predicate": ["weather:sunny"]}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": ["weather:rainy"]}] },
    // Earth Eater
    "0b8forax0LGEg6Mx": { from: [{"key": "Effectiveness", "predicate": [], "type": "ground", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "ground", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "predicate": ["move:type:ground"]}] },
    // Electromorphosis
    "h4I0w5XoJj3vGBGz": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "note": "Peut utiliser Chargeur immédiatement (Action Gratuite).", "predicate": ["struck:damaged"]}] },
    // Emergency Exit
    "Sjj7SPCkwVrv7QzY": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:trapped", "predicate": []}] },
    // Energy Forge
    "ua2nmBNz8xKzw3ED": { from: [], to: [{"key": "MassApplyEffect", "uuid": "Compendium.pe.effects.Item.peAuraTypeSteel1", "mode": "emanation", "range": 3, "alliance": "allies", "includeSelf": true, "predicate": []}, {"key": "MassApplyEffect", "uuid": "Compendium.pe.effects.Item.peTalAuraDragon1", "mode": "emanation", "range": 3, "alliance": "allies", "includeSelf": true, "predicate": []}] },
    // Enfeebling Lips
    "G4I1EyLQfX0w2NhS": { from: [], to: [{"key": "MoveEffect", "stages": {"atk": -2}, "choice": "Quelle MdS baisser ?", "predicate": [{"or": ["move:slug:lovely-kiss", "move:slug:grobisou"]}]}, {"key": "MoveEffect", "stages": {"def": -2}, "choice": "Quelle MdS baisser ?", "predicate": [{"or": ["move:slug:lovely-kiss", "move:slug:grobisou"]}]}, {"key": "MoveEffect", "stages": {"spatk": -2}, "choice": "Quelle MdS baisser ?", "predicate": [{"or": ["move:slug:lovely-kiss", "move:slug:grobisou"]}]}, {"key": "MoveEffect", "stages": {"spdef": -2}, "choice": "Quelle MdS baisser ?", "predicate": [{"or": ["move:slug:lovely-kiss", "move:slug:grobisou"]}]}, {"key": "MoveEffect", "stages": {"spd": -2}, "choice": "Quelle MdS baisser ?", "predicate": [{"or": ["move:slug:lovely-kiss", "move:slug:grobisou"]}]}] },
    // Esprit Vital
    "joYqE7xfjynXgw39": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:sleep", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:bad-sleep", "predicate": []}] },
    // Exploit
    "v7Kuq1b1d7bPqLcU": { from: [], to: [{"key": "FlatModifier", "selectors": ["damage-roll"], "value": 5, "predicate": ["move:super-effective"], "hideIfDisabled": true, "label": "Exploit"}] },
    // Feedback
    "s6eputmo3HPdZ05X": { from: [], to: [{"key": "MoveEffect", "on": "struck", "hp": -1, "hpUnit": "tick", "predicate": [{"not": "move:range:melee"}, "struck:damaged"]}] },
    // Fils de Soie
    "66iTF1CxOWtm2jOY": { from: [], to: [{"key": "MoveEffect", "status": "slowed", "predicate": [{"or": ["move:slug:sécrétion", "move:slug:string-shot"]}]}, {"key": "MoveEffect", "status": "vulnerable", "note": "Ralentie et Vulnérable pendant 1 manche.", "predicate": [{"or": ["move:slug:sécrétion", "move:slug:string-shot"]}]}] },
    // Filtre
    "0cDFgfGwpSj2uYE2": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalReducSE0001", "predicate": ["move:super-effective", {"not": "origin:ignores:defensive"}]}] },
    // Flame Tongue
    "oumBrpoFEc8yQOoR": { from: [], to: [{"key": "MoveEffect", "status": "burned", "predicate": [{"or": ["move:slug:lick", "move:slug:léchouille"]}]}] },
    // Flare Boost
    "LpHNuODReZXbp1Md": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"atk": 3, "spatk": 3}, "predicate": ["self:condition:burned"]}] },
    // Flavorful Aroma
    "WMQkJ7hckztY6xFF": { from: [], to: [{"key": "MoveEffect", "bonuses": {"precision": 5, "damage": 5}, "rounds": 1, "predicate": [{"or": ["move:slug:aromatic-mist", "move:slug:brume-capiteuse"]}]}] },
    // Flower Gift
    "xnDCbGOzFKtyi4LL": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"atk": 2}, "choice": "Première MdS (+2)", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"def": 2}, "choice": "Première MdS (+2)", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spatk": 2}, "choice": "Première MdS (+2)", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spdef": 2}, "choice": "Première MdS (+2)", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spd": 2}, "choice": "Première MdS (+2)", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"atk": 2}, "choice": "Seconde MdS (+2)", "note": "Les personnages à 2 m ou moins gagnent +1 MdS dans les deux mêmes.", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"def": 2}, "choice": "Seconde MdS (+2)", "note": "Les personnages à 2 m ou moins gagnent +1 MdS dans les deux mêmes.", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spatk": 2}, "choice": "Seconde MdS (+2)", "note": "Les personnages à 2 m ou moins gagnent +1 MdS dans les deux mêmes.", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spdef": 2}, "choice": "Seconde MdS (+2)", "note": "Les personnages à 2 m ou moins gagnent +1 MdS dans les deux mêmes.", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spd": 2}, "choice": "Seconde MdS (+2)", "note": "Les personnages à 2 m ou moins gagnent +1 MdS dans les deux mêmes.", "predicate": [{"or": ["weather:sunny", "self:hp:half"]}]}] },
    // Flower Power
    "4h8a0iPSmxjNPhuG": { from: [], to: [{"key": "MoveVariant", "choices": "category", "predicate": ["move:type:grass", {"not": "move:category:status"}]}] },
    // Flower Veil
    "kgOFpvCBfajZXsxQ": { from: [], to: [{"key": "MassApplyEffect", "uuid": "Compendium.pe.effects.Item.peTalFloraVoile1", "mode": "emanation", "range": 5, "alliance": "allies", "includeSelf": true, "predicate": [], "targetPredicate": ["self:types:grass"]}] },
    // Fluffy
    "lH9tO883bqPwIbSP": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalResist00001", "predicate": ["move:range:melee", {"not": "move:type:fire"}, {"not": "origin:ignores:defensive"}]}, {"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.YirEcq7HUwGSPBBO", "predicate": ["move:type:fire", {"not": "move:range:melee"}]}] },
    // Fluffy Charge
    "bUiMiOU66wPoi3Kd": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "stages": {"def": 1}, "predicate": [{"or": ["move:slug:charge", "move:slug:chargeur"]}]}] },
    // Flutter
    "NPu2GzghOUmik64d": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "bonuses": {"esquive": 15}, "rounds": 1, "note": "Ne peut pas être Pris en tenaille."}] },
    // Flying Fly Trap
    "HNT9O61hFs2SnhPG": { from: [], to: [{"key": "Effectiveness", "type": "ground", "value": 0, "predicate": []}, {"key": "Effectiveness", "type": "bug", "value": 0, "predicate": []}] },
    // Forecast
    "B3EynNRHgkuy7J9A": { from: [], to: [{"key": "TypeOverwrite", "overwrite": true, "value": "Fire", "predicate": ["environment:weather:sunny"]}, {"key": "TypeOverwrite", "overwrite": true, "value": "Ice", "predicate": ["environment:weather:snowstorm"]}, {"key": "TypeOverwrite", "overwrite": true, "value": "Water", "predicate": ["environment:weather:rainy"]}, {"key": "TypeOverwrite", "overwrite": true, "value": "Rock", "predicate": ["environment:weather:sandstorm"]}] },
    // Foundry
    "qqMo3m6SL36SrHBz": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.fire", "value": "fire", "type": "Fire"}], "predicate": ["move:type:rock", {"not": "move:category:status"}], "optional": true}] },
    // Frighten
    "eKg9pZRDbRf40GME": { from: [], to: [{"key": "MoveEffect", "on": "activate", "stages": {"spd": -2}}] },
    // Fuite
    "G9hF2ZJDvnrp7Ezx": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:trapped", "predicate": []}] },
    // Full Guard
    "LvWEZmjIhrO9KvXw": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "optional": true, "note": "Seulement s'il n'avait pas de PV temporaires.", "predicate": ["move:super-effective", "struck:damaged"]}] },
    // Full Metal Body
    "RWFrTyQhAlcgWlKd": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:stages", "predicate": []}] },
    // Galvanize
    "nSRrYGQZQt5ve3Ng": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.electric", "value": "electric", "type": "Electric"}], "predicate": ["move:type:normal", {"not": "move:category:status"}], "optional": true}] },
    // Geiger Sense
    "ZFqmIXkHAdGy7fCa": { from: [], to: [{"key": "FlatModifier", "selectors": ["attack-roll"], "value": 10, "predicate": ["target:types:nuclear"], "hideIfDisabled": true, "label": "Geiger Sense"}] },
    // Gentle Vibe
    "g57zV6QaJdzHO2Le": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "around", "radius": 2, "clearStages": "all", "cure": ["confused", "flinch", "infatuation", "rage", "suppressed", "cursed", "fear"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "clearStages": "all", "cure": ["confused", "flinch", "infatuation", "rage", "suppressed", "cursed", "fear"]}] },
    // Glaciation
    "5Ln321PnMGY3NP54": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.modifiers.damageReduction.physical.mod", "value": 5, "predicate": ["environment:weather:snowstorm"], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.modifiers.damageReduction.special.mod", "value": 5, "predicate": ["environment:weather:snowstorm"], "phase": "applyAEs", "priority": null}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Glisten
    "X2GqcrligAh32t4u": { from: [{"key": "Effectiveness", "predicate": [], "type": "fairy", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "fairy", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"def": 1}, "choice": "Quelle MdS augmenter ?", "predicate": ["move:type:fairy"]}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spdef": 1}, "choice": "Quelle MdS augmenter ?", "predicate": ["move:type:fairy"]}] },
    // Good as Gold
    "gr1A3zKeXqMxFO6T": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:move:category:status", "predicate": []}] },
    // Gooey
    "bu0EeMn7eyjLc0gB": { from: [], to: [{"key": "MoveEffect", "on": "struck", "stages": {"spd": -1}, "predicate": ["move:range:melee"]}] },
    // Gorilla Tactics
    "SAXDCOWxO9V5Q9kk": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "bonuses": {"damage": 10}, "note": "Jusqu'à la fin de la scène, seules les Capacités déjà utilisées dans cette scène sont permises."}] },
    // Grim Neigh
    "AvclTZSnxJN5PAJg": { from: [], to: [{"key": "MoveEffect", "affects": "user", "stages": {"spatk": 1}, "predicate": ["target:ko", {"not": "move:category:status"}]}, {"key": "MoveEffect", "affects": "foes", "radius": 3, "bonuses": {"precision": -10}, "rounds": 1, "predicate": ["target:ko", {"not": "move:category:status"}]}] },
    // Gulp Missile
    "8gIvUoh9qffr5Hgq": { from: [], to: [{"key": "MoveEffect", "on": "struck", "hp": -2, "hpUnit": "tick", "optional": true, "note": "Après Stockage, Surf ou Plongée. Jet pair : Paralysie ; impair : -1 MdS DÉF.", "predicate": ["struck:damaged"]}] },
    // Guts
    "MmN3OuS0wuIjvAWR": { from: [{"key": "ActiveEffectLike", "predicate": {"or": ["condition:sleep", "condition:paralysis", "condition:burned", "condition:frozen", "condition:poisoned"]}, "mode": "add", "path": "system.stats.atk.stage.mod", "phase": "applyAEs", "value": 2, "priority": null}], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.atk.stage.mod", "value": 2, "predicate": [{"or": ["condition:sleep", "condition:paralysis", "condition:burned", "condition:frozen", "condition:frostbite", "condition:poisoned", "condition:badly-poisoned"]}], "phase": "applyAEs", "priority": null}] },
    // Hay Fever
    "nTKSaZlSiZZD842D": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "around", "radius": 2, "hp": -1, "hpUnit": "tick", "predicate": [{"not": "nearby:types:bug"}, {"not": "nearby:types:grass"}, {"not": "nearby:types:poison"}, {"not": "weather:rainy"}, {"not": "weather:sandstorm"}, {"not": "weather:snowstorm"}]}] },
    // Healer
    "FFAtOaEA7Ta5J6oA": { from: [], to: [{"key": "MoveEffect", "on": "activate", "cure": ["all"]}] },
    // Heat Mirage
    "Q6PcPE8sqmueDGHe": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "bonuses": {"esquive": 15}, "rounds": 1, "predicate": ["move:type:fire"]}] },
    // Heatproof
    "0EwtVaObxl7Rimhb": { from: [], to: [{"key": "Effectiveness", "type": "fire", "value": 0.5, "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:burned", "predicate": []}] },
    // Heavy Metal
    "af9Spqi2HBsMlq5r": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.modifiers.baseStats.def.mod", "value": 2, "predicate": [], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.modifiers.baseStats.spd.mod", "value": -2, "predicate": [], "phase": "applyAEs", "priority": null}] },
    // Heliophobia
    "Z0sHuCVJPHO1KTra": { from: [], to: [{"key": "Effectiveness", "type": "dark", "value": 0, "predicate": []}, {"key": "MoveEffect", "on": "struck", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": ["move:type:dark"]}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "hp": -1, "hpUnit": "tick", "predicate": ["weather:sunny"]}] },
    // Heliovolt
    "11dDuaezjpl8hwNG": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "bonuses": {"esquive": 5}, "rounds": 1, "note": "Considéré comme sous un Climat Ensoleillé pendant 1 manche.", "predicate": ["move:type:electric"]}] },
    // Helper
    "wxQ2OjTbX4tdeTkV": { from: [], to: [{"key": "MoveEffect", "stages": {"precision": 1}, "rounds": 1, "optional": true, "note": "Capacité qui vise un seul allié.", "predicate": ["move:category:status"]}] },
    // Horde Break
    "PnRCmJCXBAq5QQm0": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["all"]}] },
    // Hospitality
    "7XVQThc81TCeIypE": { from: [], to: [{"key": "MoveEffect", "on": "activate", "hp": 3, "hpUnit": "tick", "note": "À l'arrivée en combat, sur un allié."}] },
    // Hunger Switch
    "puTGxpPSu6cws6KB": { from: [], to: [{"key": "MoveEffect", "on": "turn-start", "affects": "user", "stages": {"precision": 2}, "rounds": 1, "choice": "Mode Rassasié (+2 MdS PRÉ) ou Affamé (+5 aux dégâts) ?"}, {"key": "MoveEffect", "on": "turn-start", "affects": "user", "bonuses": {"damage": 5}, "rounds": 1, "choice": "Mode Rassasié (+2 MdS PRÉ) ou Affamé (+5 aux dégâts) ?"}] },
    // Hydration
    "a1zxQOsfN2PjKUQ7": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["burned"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:burned"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["paralysis"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:paralysis"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["poisoned", "badly-poisoned"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:poisoned", "self:condition:badly-poisoned"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["frostbite", "frozen"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:frostbite", "self:condition:frozen"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["sleep", "bad-sleep"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:sleep", "self:condition:bad-sleep"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["confused"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:confused"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["infatuation"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:infatuation"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["fear"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:fear"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["rage"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:rage"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["suppressed"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:suppressed"]}] },
    // Hyper Cutter
    "eoWJKlqNW1U8O18q": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:stages:atk", "predicate": []}] },
    // Ice Body
    "frxDUj1Z8z3I7HHm": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": [{"or": ["self:hp:half", "weather:snowstorm"]}]}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Ice Face
    "ylT7dKJeRCFA4hRH": { from: [], to: [{"key": "MoveEffect", "on": "enter", "affects": "user", "tempHp": 2, "tempHpUnit": "tick"}, {"key": "MoveEffect", "on": "activate", "affects": "user", "tempHp": 2, "tempHpUnit": "tick", "predicate": ["weather:snowstorm"]}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Ice Scales
    "ll7bb9nIArjA6tF3": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["special-damage-received"], "uuid": "Compendium.pe.effects.Item.peTalResist00001", "predicate": [{"not": "origin:ignores:defensive"}]}] },
    // Impudence
    "LKlXsNHcGUO0NVKe": { from: [], to: [{"key": "MoveEffect", "affects": "user", "stages": {"atk": 1}, "predicate": ["target:ko"]}] },
    // Infiltration
    "9nkIfAs2uDYCUGfb": { from: [], to: [{"key": "FlatModifier", "selectors": ["skill-stealth"], "value": 10, "predicate": [], "hideIfDisabled": false}] },
    // Infuriate
    "Nq7IDqMOXUEmkwDb": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"atk": 1}, "predicate": ["move:category:physical", "struck:damaged"]}] },
    // Innards Out
    "nJoG6bBXIFBMxvQh": { from: [], to: [{"key": "MoveEffect", "on": "struck", "hp": "-2*@damage", "hpUnit": "flat", "note": "Attaquant à 2 m ou moins. Les dégâts subis sont d'abord résistés d'un cran.", "predicate": ["struck:damaged"]}] },
    // Insomnia
    "Do6jdFRUO7lt5kz1": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:sleep", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:bad-sleep", "predicate": []}] },
    // Interference
    "NGesozzcq6yYzALH": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "foes", "radius": 3, "bonuses": {"precision": -10}, "rounds": 1}] },
    // Intimidation
    "NnYU42v8Ge5lmPQF": { from: [], to: [{"key": "MoveEffect", "on": "activate", "stages": {"atk": -1}, "note": "Une fois par scène et par cible."}] },
    // Intoxicate
    "1zpahapWsus1oIao": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.poison", "value": "poison", "type": "Poison"}], "predicate": ["move:type:normal", {"not": "move:category:status"}], "optional": true}] },
    // Intrepid Sword
    "yvg3PI7qWBPlcE6g": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.atk.stage.mod", "value": 1, "predicate": [], "phase": "applyAEs", "priority": null}] },
    // Iron Barbs
    "JaCmBKcCCyFeASLS": { from: [], to: [{"key": "MoveEffect", "on": "struck", "hp": -1, "hpUnit": "tick", "predicate": ["move:range:melee", "struck:damaged"]}] },
    // Justified
    "TWqOpCg6UmlH5dy9": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"atk": 1}, "predicate": ["move:type:dark", "struck:damaged"]}] },
    // Klutz
    "v3cXCpyr3KY3RiCR": { from: [], to: [{"key": "MoveEffect", "note": "Un Objet Tenu ou un Accessoire de la cible, au choix, tombe au sol.", "predicate": ["move:range:melee", {"not": "move:category:status"}]}] },
    // Landslide
    "IKHfcq3MDIrpNDKs": { from: [], to: [{"key": "FlatModifier", "selectors": ["ground-damage"], "value": {"brackets": [{"start": -100, "end": 33, "value": 10}, {"start": 34, "end": 100, "value": 5}], "field": "actor|system.health.percent"}, "predicate": [], "hideIfDisabled": false}] },
    // Lazy
    "lPluxWwEboBdgSl8": { from: [], to: [{"key": "MoveEffect", "on": "enter", "affects": "user", "status": "slowed", "bonuses": {"reduction": 5}}] },
    // Lead Skin
    "OH8MjYk5zxQgdXzn": { from: [], to: [{"key": "Effectiveness", "type": "nuclear", "value": 0, "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:poisoned", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:badly-poisoned", "predicate": []}] },
    // Leaf Guard
    "wwGnvLri2jpoS0RP": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["burned"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:burned"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["paralysis"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:paralysis"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["poisoned", "badly-poisoned"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:poisoned", "self:condition:badly-poisoned"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["frostbite", "frozen"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:frostbite", "self:condition:frozen"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["sleep", "bad-sleep"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:sleep", "self:condition:bad-sleep"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["confused"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:confused"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["infatuation"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:infatuation"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["fear"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:fear"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["rage"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:rage"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["suppressed"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:suppressed"]}] },
    // Leaf Rush
    "QUCn6unNVp9DNke4": { from: [], to: [{"key": "RollOption", "domain": "attack", "option": "leaf-rush:used", "toggleable": true, "label": "Leaf Rush : Capacité Plante utilisée en Priorité", "predicate": ["move:type:grass"]}, {"key": "FlatModifier", "selectors": ["grass-damage"], "value": "floor(@actor.system.stats.spd.total / 2)", "predicate": ["leaf-rush:used"], "hideIfDisabled": true, "label": "Leaf Rush"}] },
    // Life Force
    "bpK8mB9HhdS1vybW": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "hp": 1, "hpUnit": "tick"}] },
    // Light Metal
    "sK8f1Q4WGmqWVoXF": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.modifiers.baseStats.spd.mod", "value": 2, "predicate": [], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.modifiers.baseStats.def.mod", "value": -2, "predicate": [], "phase": "applyAEs", "priority": null}] },
    // Lightning Kicks
    "U1njFt3YcwCL0dNr": { from: [], to: [{"key": "RollOption", "domain": "attack", "option": "lightning-kicks:used", "toggleable": true, "label": "Lightning Kicks : Capacité « Kick » utilisée en Priorité (+20 en précision)", "predicate": ["move:category:physical"]}, {"key": "FlatModifier", "selectors": ["attack-roll"], "value": 20, "predicate": ["lightning-kicks:used"], "hideIfDisabled": true, "label": "Lightning Kicks"}] },
    // Lightning Rod
    "fZgyeYuH8xV4VnmU": { from: [{"key": "Effectiveness", "predicate": [], "type": "electric", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "electric", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spatk": 1}, "note": "La Capacité est redirigée vers le porteur et ne peut pas échouer.", "predicate": ["move:type:electric"]}] },
    // Lingering Aroma
    "IE6sPNK9rk1TFOUD": { from: [], to: [{"key": "MoveEffect", "on": "struck", "note": "Un Talent de l'attaquant est Entravé jusqu'à la fin de la scène ou son rappel.", "predicate": ["move:range:melee"]}] },
    // Liquid Voice
    "3wOgxajpTqqAT0FN": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.water", "value": "water", "type": "Water"}], "predicate": ["move:sonic"], "optional": true}] },
    // Long Reach
    "G9bN5sQv3BnMuYfo": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "Portée 4, 1 Cible", "value": "distance", "range": "4, 1 Target"}], "predicate": [{"not": "move:category:status"}], "optional": true}] },
    // Magic Guard
    "3zEQl6AsWskjTjQy": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:hp-loss", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:recoil", "predicate": []}] },
    // Magician
    "K87PPl3uolWMSdUr": { from: [], to: [{"key": "MoveEffect", "note": "Prend l'Objet Tenu de la cible, si le porteur n'en tient pas.", "predicate": [{"not": "move:category:status"}, {"not": "move:area"}]}] },
    // Marvel Scale
    "GQpp3nWbEWyLUXD0": { from: [{"key": "ActiveEffectLike", "predicate": {"or": ["condition:sleep", "condition:paralysis", "condition:burned", "condition:frozen", "condition:poisoned"]}, "mode": "add", "path": "system.stats.def.stage.mod", "phase": "applyAEs", "value": 2, "priority": null}], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.def.stage.mod", "value": 2, "predicate": [{"or": ["condition:sleep", "condition:paralysis", "condition:burned", "condition:frozen", "condition:frostbite", "condition:poisoned", "condition:badly-poisoned"]}], "phase": "applyAEs", "priority": null}] },
    // Matinal
    "2ye1g3WRMq5oab5x": { from: [{"key": "FlatModifier", "predicate": [], "hideIfDisabled": false, "selectors": "initiative", "value": "@actor.system.stats.spd.total / 2"}, {"key": "FlatModifier", "predicate": ["condition:sleep"], "hideIfDisabled": false, "selectors": "save-check", "value": ""}], to: [{"key": "FlatModifier", "selectors": ["initiative"], "value": "@actor.system.stats.spd.total / 2", "predicate": [], "hideIfDisabled": false}, {"key": "FlatModifier", "selectors": ["status-sleep-check"], "value": 15, "predicate": [], "hideIfDisabled": false}] },
    // Memory Wipe
    "OMWSHGFoI6gWCBRu": { from: [], to: [{"key": "MoveEffect", "on": "activate", "status": "disabled", "choice": "Quel effet ?", "note": "La dernière Capacité utilisée est Entravée."}, {"key": "MoveEffect", "on": "activate", "status": "paralysis", "choice": "Quel effet ?", "note": "Action de Pokémon : la cible est aussi Apeurée (Flinch)."}] },
    // Merciless
    "rvMzNX9yQoXLTgWp": { from: [], to: [{"key": "RollOption", "domain": "attack", "option": "merciless:poisoned", "toggleable": true, "label": "Merciless : la cible est Empoisonnée (Coup Critique d'office)", "predicate": []}, {"key": "FlatModifier", "selectors": ["crit-range"], "value": 95, "predicate": ["merciless:poisoned"], "hideIfDisabled": true, "label": "Merciless"}] },
    // Migraine
    "x9HhoWrgk2TgUU6A": { from: [], to: [{"key": "MoveEffect", "status": "confused", "note": "Coup Critique d'office.", "predicate": [{"or": ["move:slug:confusion", "move:slug:choc-mental"]}, "self:hp:half"]}] },
    // Mimicry
    "s0EQMh85CjUXSh9L": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "typeChange": "set", "type": "choose", "note": "Un Type qui correspond au terrain ou au Climat."}] },
    // Mojo
    "BIZSAi0aii3iYkee": { from: [], to: [{"key": "EphemeralEffect", "affects": "target", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalMojo0000001", "predicate": ["move:type:ghost"]}] },
    // Moody
    "G0Y7SqRMddqfOU3Z": { from: [], to: [{"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"atk": 2}, "choice": "1d6 : +2 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"def": 2}, "choice": "1d6 : +2 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"spatk": 2}, "choice": "1d6 : +2 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"spdef": 2}, "choice": "1d6 : +2 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"spd": 2}, "choice": "1d6 : +2 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"precision": 2}, "choice": "1d6 : +2 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"atk": -1}, "choice": "1d6 : -1 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"def": -1}, "choice": "1d6 : -1 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"spatk": -1}, "choice": "1d6 : -1 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"spdef": -1}, "choice": "1d6 : -1 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"spd": -1}, "choice": "1d6 : -1 MdS", "random": true}, {"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"precision": -1}, "choice": "1d6 : -1 MdS", "random": true}] },
    // Motor Drive
    "Tc5HA3VQmm66bgYc": { from: [{"key": "Effectiveness", "predicate": [], "type": "electric", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "electric", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spd": 1}, "predicate": ["move:type:electric"]}] },
    // Mountain Peak
    "AigleiQmm3Z2zQ7I": { from: [], to: [{"key": "FlatModifier", "selectors": ["rock-damage"], "value": {"brackets": [{"start": -100, "end": 33, "value": 10}, {"start": 34, "end": 100, "value": 5}], "field": "actor|system.health.percent"}, "predicate": [], "hideIfDisabled": false}] },
    // Mud Dweller
    "kmiVtixIr3OaG1py": { from: [], to: [{"key": "Effectiveness", "type": "ground", "value": 0.5, "predicate": []}, {"key": "Effectiveness", "type": "water", "value": 0.5, "predicate": []}] },
    // Mud Shield
    "EMSqC8etbkOv6GDO": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "tempHp": 2, "tempHpUnit": "tick"}] },
    // Mue
    "pWARd2idBLFnfGi5": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["burned"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:burned"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["paralysis"], "choice": "Quel statut guérir ?", "predicate": ["self:condition:paralysis"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["poisoned", "badly-poisoned"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:poisoned", "self:condition:badly-poisoned"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["frostbite", "frozen"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:frostbite", "self:condition:frozen"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["sleep", "bad-sleep"], "choice": "Quel statut guérir ?", "predicate": [{"or": ["self:condition:sleep", "self:condition:bad-sleep"]}]}] },
    // Multitype
    "wnXYYzj1KyrXaenq": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "typeChange": "set", "type": "choose"}] },
    // Mummy
    "ABw3j4xRYIj8GB3M": { from: [], to: [{"key": "MoveEffect", "on": "struck", "note": "Un Talent de l'attaquant est Entravé jusqu'à la fin de la scène ou son rappel.", "predicate": ["move:range:melee"]}] },
    // Natural Cure
    "gii3PvJqGxrfeTc8": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "cure": ["persistent"]}] },
    // Needles
    "v3o36v2KvDpl44mY": { from: [], to: [{"key": "MoveEffect", "hp": -1, "hpUnit": "tick", "predicate": ["move:category:physical", "move:range:melee"]}] },
    // Nimble Strikes
    "yhXNmTgnvRMLxRRe": { from: [], to: [{"key": "FlatModifier", "selectors": ["normal-damage"], "value": "floor(@actor.system.stats.spd.total / 2)", "predicate": ["move:category:physical"], "hideIfDisabled": true}] },
    // Oblivious
    "O2dMnMBgSN8ookBo": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:rage", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:infatuation", "predicate": []}] },
    // Odious Spray
    "SZBz4CKBkmwdhln5": { from: [], to: [{"key": "MoveEffect", "status": "flinch", "predicate": [{"or": ["move:slug:poison-gas", "move:slug:gaz-toxik"]}]}] },
    // Omen
    "pMSDhQp6Tx0Cojng": { from: [], to: [{"key": "MoveEffect", "on": "activate", "stages": {"precision": -2}}] },
    // Overcharge
    "vnoqYltwAJ6Z5Q9M": { from: [], to: [{"key": "FlatModifier", "selectors": ["electric-damage"], "value": {"brackets": [{"start": -100, "end": 33, "value": 10}, {"start": 34, "end": 100, "value": 5}], "field": "actor|system.health.percent"}, "predicate": [], "hideIfDisabled": false}] },
    // Overcoat
    "aYpa4hA9aHeNGyeQ": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:move:powder", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Own Tempo
    "Fp7nWb0csK9MHRsZ": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:confused", "predicate": []}] },
    // Parry
    "jbw03WAPa9wuHCBX": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "note": "L'attaque rate : annulez ses dégâts et ses effets (bouton Annuler).", "predicate": ["move:range:melee"]}] },
    // Perforate
    "X5wWsZ9drRV9ThJK": { from: [], to: [{"key": "EphemeralEffect", "affects": "target", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.YirEcq7HUwGSPBBO", "predicate": ["move:is-stab", "move:not-very-effective"]}] },
    // Perish Body
    "p515eAkGL5a2sPRA": { from: [], to: [{"key": "MoveEffect", "on": "struck", "note": "Requiem 3 sur l'attaquant et sur le porteur : -1 au début de leur tour, K.O. à 0.", "predicate": ["move:range:melee"]}] },
    // Permafrost
    "Nl8X270WdWIxIMfj": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:hp-loss", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:recoil", "predicate": []}] },
    // Petrify
    "A2Rp5tMyPkBezOVh": { from: [], to: [{"key": "MoveEffect", "on": "activate", "stages": {"spd": -1}, "note": "Une fois par scène et par cible."}] },
    // Phototroph
    "eTkQeoN7SVI90WNV": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": [{"or": ["self:hp:half", "weather:sunny"]}]}] },
    // Pickpocket
    "8m9FR9xTLgOLRRZY": { from: [], to: [{"key": "MoveEffect", "on": "struck", "note": "Prend l'Objet Tenu de l'attaquant, si le porteur n'en tient pas.", "predicate": ["move:range:melee"]}] },
    // Pied Véloce
    "rPtapBNFTzWoRsM3": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.spd.stage.mod", "value": 2, "predicate": [{"or": ["condition:sleep", "condition:paralysis", "condition:burned", "condition:frozen", "condition:frostbite", "condition:poisoned", "condition:badly-poisoned"]}], "phase": "applyAEs", "priority": null}] },
    // Pixilate
    "6onLeXM1cyw3fD5M": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.fairy", "value": "fairy", "type": "Fairy"}], "predicate": ["move:type:normal", {"not": "move:category:status"}], "optional": true}] },
    // Poison Heal
    "SAJxzWp6ojhQRUVr": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "uuid": "Compendium.pe.effects.Item.peTalSoinPoison1", "predicate": [{"or": ["self:condition:poisoned", "self:condition:badly-poisoned"]}]}] },
    // Poison Point
    "osJgodPktGSkPJf4": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "poisoned", "predicate": ["move:range:melee"]}] },
    // Poison Puppeteer
    "0d3UF9ALB97EFptU": { from: [], to: [{"key": "MoveEffect", "status": "poisoned", "predicate": [{"not": "move:category:status"}, "hit:inflicted:confused"]}, {"key": "MoveEffect", "status": "confused", "predicate": [{"not": "move:category:status"}, "hit:inflicted:poisoned"]}] },
    // Pollution
    "wnqVtFJfTYxUsit6": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Pose Spore
    "UiXw0PSczAe8X9BF": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "poisoned", "choice": "1d6", "random": true, "predicate": ["move:range:melee"]}, {"key": "MoveEffect", "on": "struck", "status": "paralysis", "choice": "1d6", "random": true, "predicate": ["move:range:melee"]}, {"key": "MoveEffect", "on": "struck", "status": "sleep", "choice": "1d6", "random": true, "predicate": ["move:range:melee"]}] },
    // Pression
    "FrTjgCVwTEhGA5Sn": { from: [], to: [{"key": "MoveEffect", "range": 85, "status": "suppressed", "predicate": [{"not": "move:category:status"}]}] },
    // Pride
    "8brN3Vlz1joXVmO2": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.spatk.stage.mod", "value": 2, "predicate": [{"or": ["condition:sleep", "condition:paralysis", "condition:burned", "condition:frozen", "condition:frostbite", "condition:poisoned", "condition:badly-poisoned"]}], "phase": "applyAEs", "priority": null}] },
    // Prime Fury
    "aOBGGKUF5d2oGykz": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "status": "rage", "stages": {"atk": 1, "spatk": 1}}] },
    // Prism Armor
    "bQTH161w5cJbu3aL": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalReducSE0001", "predicate": ["move:super-effective", {"not": "origin:ignores:defensive"}]}] },
    // Protean
    "ZdEuIwaLMkKEl7Xt": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "typeChange": "set", "type": "choose"}] },
    // Psionic Screech
    "E5VkjmbNFZTsIfeu": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.psychic", "value": "psychic", "type": "Psychic"}], "predicate": ["move:type:flying"], "optional": true}, {"key": "MoveEffect", "status": "flinch", "predicate": ["move:variant:rpsionic-screech-0:psychic"]}] },
    // Psych Out
    "RgllwkMAWBzr40sF": { from: [], to: [{"key": "MoveEffect", "on": "activate", "stages": {"spatk": -1}, "note": "Une fois par scène et par cible."}] },
    // Pure Blooded
    "tuaJtCHjty7eb5l4": { from: [], to: [{"key": "FlatModifier", "selectors": ["dragon-damage"], "value": {"brackets": [{"start": -100, "end": 33, "value": 10}, {"start": 34, "end": 100, "value": 5}], "field": "actor|system.health.percent"}, "predicate": [], "hideIfDisabled": false}] },
    // Purifying Salt
    "kzlNKZq8NkncYL6v": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status", "predicate": []}, {"key": "Effectiveness", "type": "ghost", "value": 0.5, "predicate": []}] },
    // Radiant Beam
    "GWYtrBkTtOfNZctP": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "Ligne 4", "value": "ligne", "range": "Line 4"}], "predicate": ["move:type:grass", {"not": "move:category:status"}], "optional": true}] },
    // Ragelope
    "75v2VtTChiVSf9oh": { from: [], to: [{"key": "MoveEffect", "affects": "user", "range": 85, "status": "rage", "stages": {"spd": 1}, "predicate": ["move:category:physical", {"not": "self:condition:rage"}]}, {"key": "MoveEffect", "affects": "user", "range": 85, "stages": {"atk": 1}, "predicate": ["move:category:physical", "self:condition:rage"]}] },
    // Rain Dish
    "nodKAkLraePEpPt1": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": [{"or": ["self:hp:half", "weather:rainy"]}]}] },
    // Rally
    "tLxxCaULW1E6NdPJ": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "note": "Le porteur et ses alliés à 10 m ou moins peuvent se Désengager de 1 m (Action Gratuite)."}] },
    // Rattled
    "TcxNWzXMpxjBZbgo": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spd": 1}, "note": "Peut se Désengager immédiatement (Action Gratuite).", "predicate": [{"or": ["move:type:bug", "move:type:dark", "move:type:ghost"]}]}] },
    // Rebuild
    "CStL892kadHWg6gK": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}, {"key": "MoveEffect", "on": "turn-start", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "optional": true, "note": "Seulement s'il n'a perdu aucun PV depuis la fin de son dernier tour."}] },
    // Refreshing Veil
    "97IxJW4qP32d0YJF": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "cure": ["persistent"], "predicate": [{"or": ["move:slug:aqua-ring", "move:slug:anneau-hydro"]}]}] },
    // Refrigerate
    "WG1rMXjorgAMBDBK": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "PTU.Type.ice", "value": "ice", "type": "Ice"}], "predicate": ["move:type:normal", {"not": "move:category:status"}], "optional": true}] },
    // Regal Challenge
    "SRJ62OMgoKi2xUII": { from: [], to: [{"key": "MoveEffect", "on": "activate", "stages": {"atk": -3}, "choice": "Déférence (-3 MdS à la cible) ou Défi (+10 aux dégâts) ?", "note": "Déférence : la cible perd aussi sa prochaine Action de Mouvement."}, {"key": "MoveEffect", "on": "activate", "stages": {"def": -3}, "choice": "Déférence (-3 MdS à la cible) ou Défi (+10 aux dégâts) ?", "note": "Déférence : la cible perd aussi sa prochaine Action de Mouvement."}, {"key": "MoveEffect", "on": "activate", "stages": {"spatk": -3}, "choice": "Déférence (-3 MdS à la cible) ou Défi (+10 aux dégâts) ?", "note": "Déférence : la cible perd aussi sa prochaine Action de Mouvement."}, {"key": "MoveEffect", "on": "activate", "stages": {"spdef": -3}, "choice": "Déférence (-3 MdS à la cible) ou Défi (+10 aux dégâts) ?", "note": "Déférence : la cible perd aussi sa prochaine Action de Mouvement."}, {"key": "MoveEffect", "on": "activate", "stages": {"spd": -3}, "choice": "Déférence (-3 MdS à la cible) ou Défi (+10 aux dégâts) ?", "note": "Déférence : la cible perd aussi sa prochaine Action de Mouvement."}, {"key": "MoveEffect", "on": "activate", "affects": "user", "bonuses": {"damage": 10}, "choice": "Déférence (-3 MdS à la cible) ou Défi (+10 aux dégâts) ?"}] },
    // Regard Vif
    "WZYBAssGyy370eLf": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:blindness", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:total-blindness", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:stages:precision", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "self:ignores:stages:esquive", "predicate": []}] },
    // Regenerator
    "eIl3V6VvOoYYiIAJ": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "hp": "100/3", "note": "Rappelé dans sa Ball ou en Reprenant son souffle ; une fois par scène."}] },
    // Rock Head
    "2N9Ih71fbWBeoUm0": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:recoil", "predicate": []}, {"key": "RollOption", "domain": "attack", "option": "rock-head:charge", "toggleable": true, "label": "Tête de Roc : déplacé d'au moins 4 m en ligne droite vers la cible", "predicate": ["move:category:physical"]}, {"key": "FlatModifier", "selectors": ["damage-dice"], "value": "2d6", "predicate": ["rock-head:charge", "move:category:physical"], "hideIfDisabled": true, "label": "Rock Head"}] },
    // Rough Skin
    "tlBBZXyklGWC4wyG": { from: [], to: [{"key": "MoveEffect", "on": "struck", "hp": -1, "hpUnit": "tick", "predicate": ["move:range:melee", "struck:damaged"]}] },
    // Sacred Bell
    "rGMhpltZ24Asns0x": { from: [], to: [{"key": "Effectiveness", "type": "dark", "value": 0.5, "predicate": []}, {"key": "Effectiveness", "type": "ghost", "value": 0.5, "predicate": []}] },
    // Sand Force
    "mrh8upnRkfCDcSxf": { from: [{"key": "FlatModifier", "predicate": {"and": ["effect:dusty"]}, "hideIfDisabled": false, "selectors": "rock-damage", "value": 5}, {"key": "FlatModifier", "predicate": {"and": ["effect:dusty"]}, "hideIfDisabled": false, "selectors": "ground-damage", "value": 5}, {"key": "FlatModifier", "predicate": {"and": ["effect:dusty"]}, "hideIfDisabled": false, "selectors": "steel-damage", "value": 5}], to: [{"key": "FlatModifier", "predicate": {"and": ["effect:dusty"]}, "hideIfDisabled": false, "selectors": "rock-damage", "value": 5}, {"key": "FlatModifier", "predicate": {"and": ["effect:dusty"]}, "hideIfDisabled": false, "selectors": "ground-damage", "value": 5}, {"key": "FlatModifier", "predicate": {"and": ["effect:dusty"]}, "hideIfDisabled": false, "selectors": "steel-damage", "value": 5}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Sand Rush
    "zXedk9ljVUiQ7ssV": { from: [{"key": "ActiveEffectLike", "predicate": {"not": "effect:dusty"}, "mode": "add", "path": "system.modifiers.initiative.mod", "phase": "afterDerived", "value": {"brackets": [{"start": 50, "end": 100, "value": 0}, {"start": -100, "end": 49, "value": "@actor.system.initiative.value"}], "field": "actor|system.health.percent"}, "priority": null}, {"key": "FlatModifier", "predicate": {"and": ["effect:dusty"]}, "hideIfDisabled": false, "selectors": "initiative", "value": "@actor.system.initiative.value"}], to: [{"key": "ActiveEffectLike", "predicate": {"not": "effect:dusty"}, "mode": "add", "path": "system.modifiers.initiative.mod", "phase": "afterDerived", "value": {"brackets": [{"start": 50, "end": 100, "value": 0}, {"start": -100, "end": 49, "value": "@actor.system.initiative.value"}], "field": "actor|system.health.percent"}, "priority": null}, {"key": "FlatModifier", "predicate": {"and": ["effect:dusty"]}, "hideIfDisabled": false, "selectors": "initiative", "value": "@actor.system.initiative.value"}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Sand Spit
    "de6RCqIPwiSkxYKr": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "note": "Attaque l'adversaire (2 m ou moins) avec Jet de Sable.", "predicate": ["struck:damaged"]}] },
    // Sap Sipper
    "vKXX0T04RnD0Olx5": { from: [{"key": "Effectiveness", "predicate": [], "type": "grass", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "grass", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"atk": 1}, "choice": "Quelle MdS augmenter ?", "predicate": ["move:type:grass"]}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spatk": 1}, "choice": "Quelle MdS augmenter ?", "predicate": ["move:type:grass"]}] },
    // Scavenger
    "Lx5fKUlLXh8U7g59": { from: [], to: [{"key": "MoveEffect", "affects": "user", "hp": 25, "predicate": ["target:ko", {"not": "move:category:status"}]}] },
    // Schooling
    "rJawkMnKQrgCDxdj": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "tempHp": 50, "note": "Passe en Forme Banc : Détonation 4 centrée sur lui."}] },
    // Sequence
    "YWRUQgKcUMBYJvAr": { from: [], to: [{"key": "EphemeralEffect", "affects": "target", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.YirEcq7HUwGSPBBO", "predicate": ["move:type:electric", "move:not-very-effective"]}] },
    // Shackle
    "oR8CFw84rjr0vz5u": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "foes", "radius": 3, "note": "Déplacements divisés par 2 jusqu'à la fin de son prochain tour."}] },
    // Shadow Shield
    "1R5sHXlLqoKi7ANz": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalResist00001", "predicate": [{"gte": ["{actor|system.health.percent}", 100]}]}] },
    // Shadow Tag
    "YMbaGLrWeNUadNkn": { from: [], to: [{"key": "MoveEffect", "on": "activate", "status": "slowed"}, {"key": "MoveEffect", "on": "activate", "status": "trapped", "note": "Ne peut pas s'éloigner de plus de 5 m de son ombre pendant 5 tours."}] },
    // Sharp Coral
    "JeMSJv3GcHC8Rd0s": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"moveDefense": -1}, "predicate": ["struck:damaged"]}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"atk": 1}, "predicate": ["struck:damaged", "move:category:physical"]}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spatk": 1}, "predicate": ["struck:damaged", "move:category:special"]}] },
    // Shell Armor
    "tkdLZgBAfZSgOCZg": { from: [], to: [{"key": "Effectiveness", "type": "critical-hit", "value": 0, "predicate": []}] },
    // Simple
    "vQHsvwM1ELbK2H3D": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "stages:double", "predicate": []}] },
    // Siphon
    "nZAPf8VkuyBuOkhe": { from: [], to: [{"key": "MoveEffect", "affects": "user", "hp": 50, "hpUnit": "damage", "predicate": [{"not": "move:category:status"}, {"not": "move:area"}]}] },
    // Slow Start
    "lOkRQcGlkoPjXWsK": { from: [], to: [{"key": "MoveEffect", "on": "enter", "affects": "user", "uuid": "Compendium.pe.effects.Item.peTalDebutCalme1"}] },
    // Sniper
    "tc2hu0HycAIRYAPk": { from: [], to: [{"key": "FlatModifier", "selectors": ["crit-damage-dice"], "value": "3d10", "predicate": [], "hideIfDisabled": false}] },
    // Snow Cloak
    "XGOKQvMtgXTgrckF": { from: [{"key": "ActiveEffectLike", "predicate": [], "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "phase": "applyAEs", "value": 5}], to: [{"key": "ActiveEffectLike", "predicate": [], "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "phase": "applyAEs", "value": 5}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "value": 5, "predicate": ["environment:weather:snowstorm"], "phase": "applyAEs", "priority": null}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Snuggle
    "JD3cQ9cK4ocPpB2P": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "tempHp": 2, "tempHpUnit": "tick"}, {"key": "MoveEffect", "on": "activate", "tempHp": 2, "tempHpUnit": "tick"}] },
    // Sol Veil
    "r1igCFkSvO9uMY59": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "value": 5, "predicate": [], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "value": 5, "predicate": [{"or": ["environment:weather:sunny", "environment:field:grassy"]}], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.modifiers.damageReduction.physical.mod", "value": 5, "predicate": ["environment:weather:sunny"], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.modifiers.damageReduction.special.mod", "value": 5, "predicate": ["environment:weather:sunny"], "phase": "applyAEs", "priority": null}] },
    // Solid Rock
    "Hdfr0IG4HkCuksBB": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalReducSE0001", "predicate": ["move:super-effective", {"not": "origin:ignores:defensive"}]}] },
    // Soothing Tone
    "Fe2BUKq87beswtZ7": { from: [], to: [{"key": "MoveEffect", "tempHp": "@user.spatk", "tempHpUnit": "flat", "optional": true, "note": "Alliés seulement, une fois par scène et par allié.", "predicate": ["move:category:status"]}] },
    // Soul Heart
    "9LjIJP31GW6WiOnH": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spatk": 2}, "tempHp": 1, "tempHpUnit": "tick"}] },
    // Soulstealer
    "0xUM2GkCAMVjrJ1T": { from: [], to: [{"key": "MoveEffect", "affects": "user", "hp": 25, "predicate": ["target:ko"]}] },
    // Sound Boost
    "veGuHqHgtJxG965D": { from: [], to: [{"key": "FlatModifier", "selectors": ["damage-base"], "value": 2, "predicate": ["move:sonic"], "hideIfDisabled": true}] },
    // Sound Lance
    "5Ggs5ri8KolxSCmx": { from: [{"key": "GrantItem", "predicate": [], "allowDuplicate": false, "uuid": "Compendium.pe.moves.Item.I8d7of2dA9eAP0OG"}], to: [{"key": "GrantItem", "predicate": [], "allowDuplicate": false, "uuid": "Compendium.pe.moves.Item.I8d7of2dA9eAP0OG"}, {"key": "MoveEffect", "hp": "-@user.spatk", "hpUnit": "flat", "predicate": [{"or": ["move:slug:supersonic", "move:slug:ultrason"]}]}] },
    // Soundproof
    "GyvsSbzvLJZitpqb": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:move:sonic", "predicate": []}] },
    // Speed Boost
    "xVTWtc7EvwwNyRqt": { from: [], to: [{"key": "MoveEffect", "on": "turn-end", "affects": "user", "stages": {"spd": 1}}] },
    // Spike Shot
    "7pvzEiwrxHx3x5F2": { from: [], to: [{"key": "MoveVariant", "choices": [{"label": "Portée 6, 1 Cible", "value": "distance", "range": "6, 1 Target"}], "predicate": ["move:range:melee", {"not": "move:category:status"}, {"not": "move:area"}], "optional": true}] },
    // Spray Down
    "m7HTpTbsdqfc6miF": { from: [], to: [{"key": "MoveEffect", "note": "La cible en vol est plaquée au sol et perd Vol et Lévitation pendant 3 tours.", "predicate": [{"not": "move:category:status"}, {"not": "move:range:melee"}, {"not": "move:area"}]}] },
    // Sprint
    "83eqtrEv4q3MGyRS": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spd": 2}, "note": "+2 en Vitesse terrestre."}] },
    // Stakeout
    "T92I6kJvCeQS9tA4": { from: [], to: [{"key": "RollOption", "domain": "attack", "option": "stakeout:new", "toggleable": true, "label": "Stakeout : cible entrée dans la rencontre depuis votre dernier tour", "predicate": []}, {"key": "FlatModifier", "selectors": ["damage-dice"], "value": "2d6", "predicate": ["stakeout:new"], "hideIfDisabled": true, "label": "Stakeout"}, {"key": "FlatModifier", "selectors": ["damage-roll"], "value": 4, "predicate": ["stakeout:new"], "hideIfDisabled": true, "label": "Stakeout"}] },
    // Stamina
    "6QGcPmP9cVKQnFRA": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"def": 1}, "predicate": ["struck:damaged"]}] },
    // Starlight
    "2XQJ9ZKyx9faBLuy": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spdef": 2}, "bonuses": {"esquive": 10}, "note": "Dépense l'état Lumineux."}] },
    // Static
    "zskFfuRkiVBWICxG": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "paralysis", "predicate": ["move:range:melee"]}] },
    // Steam Engine
    "oGcEkXrVvT2UuXms": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "note": "Peut utiliser Brouillard immédiatement, centré sur le porteur, sans tenir compte de sa fréquence.", "predicate": [{"or": ["move:type:fire", "move:type:water"]}, "struck:damaged"]}] },
    // Storm Drain
    "gPFOWD8FeI5TQrum": { from: [{"key": "Effectiveness", "predicate": [], "type": "water", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "water", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spatk": 1}, "note": "La Capacité est redirigée vers le porteur et ne peut pas échouer.", "predicate": ["move:type:water"]}] },
    // Strange Tempo
    "bpJo5CYeJzQw5MUN": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"atk": 2}, "choice": "Quelle MdS augmenter ?", "predicate": ["self:condition:confused"], "cure": ["confused"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"def": 2}, "choice": "Quelle MdS augmenter ?", "predicate": ["self:condition:confused"], "cure": ["confused"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spatk": 2}, "choice": "Quelle MdS augmenter ?", "predicate": ["self:condition:confused"], "cure": ["confused"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spdef": 2}, "choice": "Quelle MdS augmenter ?", "predicate": ["self:condition:confused"], "cure": ["confused"]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spd": 2}, "choice": "Quelle MdS augmenter ?", "predicate": ["self:condition:confused"], "cure": ["confused"]}] },
    // Stubborn
    "LsXO18KOvKTgxe4q": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.def.stage.mod", "value": {"brackets": [{"start": -100, "end": 49, "value": 2}, {"start": 50, "end": 100, "value": 0}], "field": "actor|system.health.percent"}, "predicate": [], "phase": "applyAEs", "priority": null}] },
    // Sturdy
    "AaDXWUAMnhxLbyn3": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "damage:cap:half", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:move:execute", "predicate": []}] },
    // Suction Cups
    "ztjoTjB46kPDTEfV": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "bonuses": {"reduction": 5}, "rounds": 1}] },
    // Sumo Stance
    "XrKKGLdW4T7Jna4F": { from: [], to: [{"key": "MoveEffect", "note": "La cible est repoussée de 1 m ; le porteur ne peut pas être poussé pendant 1 manche.", "predicate": ["move:range:melee", {"not": "move:category:status"}]}] },
    // Sun Blanket
    "lGAUnDeneM1g7BeD": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": [{"or": ["self:hp:half", "weather:sunny"]}]}] },
    // Sunbathe
    "sTR2Scv0LewlYITW": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": [{"or": ["self:hp:half", "weather:sunny"]}]}] },
    // Sunglow
    "0TPJJRk1g6pa08Ey": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"spatk": 2}, "bonuses": {"precision": 10}, "note": "Dépense l'état Radieux."}] },
    // Supersweet Syrup
    "wCbjMrbvzjUofU0i": { from: [], to: [{"key": "MoveEffect", "on": "enter", "affects": "foes", "radius": 999, "bonuses": {"esquive": -5}}, {"key": "MoveEffect", "on": "struck", "status": "slowed", "predicate": ["move:range:melee"]}] },
    // Sword of Ruin
    "urY2iokHmYRLlpR9": { from: [], to: [{"key": "MoveEffect", "on": "enter", "affects": "around", "radius": 5, "stages": {"def": -1}}] },
    // Synchronize
    "UimyJIOtFUcks1aO": { from: [], to: [{"key": "MoveEffect", "on": "struck", "status": "paralysis", "predicate": ["struck:inflicted:paralysis"]}, {"key": "MoveEffect", "on": "struck", "status": "frostbite", "predicate": ["struck:inflicted:frostbite"]}, {"key": "MoveEffect", "on": "struck", "status": "frozen", "predicate": ["struck:inflicted:frozen"]}, {"key": "MoveEffect", "on": "struck", "status": "burned", "predicate": ["struck:inflicted:burned"]}, {"key": "MoveEffect", "on": "struck", "status": "poisoned", "predicate": ["struck:inflicted:poisoned"]}, {"key": "MoveEffect", "on": "struck", "status": "badly-poisoned", "predicate": ["struck:inflicted:badly-poisoned"]}, {"key": "MoveEffect", "on": "struck", "status": "sleep", "predicate": ["struck:inflicted:sleep"]}] },
    // Tablets of Ruin
    "6ihXr5LLxEPASP3E": { from: [], to: [{"key": "MoveEffect", "on": "enter", "affects": "around", "radius": 5, "stages": {"atk": -1}}] },
    // Tangled Feet
    "MqvamCP6pJ3gnEw9": { from: [{"key": "ActiveEffectLike", "predicate": {"or": ["condition:confused", "condition:slowed"]}, "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "phase": "applyAEs", "value": 15, "priority": null}], to: [{"key": "ActiveEffectLike", "predicate": {"or": ["condition:confused", "condition:slowed"]}, "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "phase": "applyAEs", "value": 15, "priority": null}, {"key": "RollOption", "domain": "all", "option": "immunity:status:vulnerable", "predicate": []}] },
    // Tangling Hair
    "mOCpklOwE2EeRPDv": { from: [], to: [{"key": "MoveEffect", "on": "struck", "stages": {"spd": -1}, "status": "slowed", "predicate": ["move:range:melee"]}] },
    // Teravolt
    "Z5Z6Yv2qpo48oNki": { from: [], to: [{"key": "RollOption", "domain": "electric-attack", "option": "self:ignores:defensive", "predicate": []}, {"key": "RollOption", "domain": "electric-damage", "option": "self:ignores:defensive", "predicate": []}, {"key": "EphemeralEffect", "affects": "target", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.YirEcq7HUwGSPBBO", "predicate": ["move:type:electric", "move:not-very-effective"]}] },
    // Thermal Exchange
    "lYehlFOLWX1EVceo": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:burned", "predicate": []}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"atk": 1}, "predicate": ["move:type:fire"]}] },
    // Thermosensitive
    "YXdRuHHAOug0K89O": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.atk.stage.mod", "value": 2, "predicate": ["environment:weather:sunny"], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.spatk.stage.mod", "value": 2, "predicate": ["environment:weather:sunny"], "phase": "applyAEs", "priority": null}] },
    // Tinted Lens
    "cdumkKxEQ2R7sNiG": { from: [], to: [{"key": "EphemeralEffect", "affects": "target", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.YirEcq7HUwGSPBBO", "predicate": ["move:not-very-effective"]}] },
    // Toison Herbue
    "6cZLya14HHjNSame": { from: [{"key": "ActiveEffectLike", "predicate": {"and": ["effect:grassy"]}, "mode": "add", "path": "system.modifiers.damageReduction.physical.mod", "phase": "applyAEs", "value": 5, "priority": null}, {"key": "ActiveEffectLike", "predicate": {"and": ["effect:grassy"]}, "mode": "add", "path": "system.modifiers.damageReduction.special.mod", "phase": "applyAEs", "value": 5, "priority": null}], to: [{"key": "ActiveEffectLike", "predicate": {"and": ["effect:grassy"]}, "mode": "add", "path": "system.modifiers.damageReduction.physical.mod", "phase": "applyAEs", "value": 5, "priority": null}, {"key": "ActiveEffectLike", "predicate": {"and": ["effect:grassy"]}, "mode": "add", "path": "system.modifiers.damageReduction.special.mod", "phase": "applyAEs", "value": 5, "priority": null}, {"key": "MoveEffect", "on": "activate", "affects": "user", "hp": 2, "hpUnit": "fragment"}] },
    // Tolerance
    "7yg8Y7g7p8Uil1YT": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalResist00001", "predicate": ["move:not-very-effective", {"not": "origin:ignores:defensive"}]}] },
    // Tonguelash
    "7xlLELwgr1fiellq": { from: [], to: [{"key": "MoveEffect", "status": "paralysis", "predicate": [{"or": ["move:slug:lick", "move:slug:léchouille"]}]}, {"key": "MoveEffect", "status": "flinch", "predicate": [{"or": ["move:slug:lick", "move:slug:léchouille"]}]}] },
    // Torche
    "ZtDz88aFEkBCL83y": { from: [{"key": "Effectiveness", "predicate": [], "type": "fire", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "fire", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"atk": 1}, "choice": "Quelle MdS augmenter ?", "predicate": ["move:type:fire"]}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spatk": 1}, "choice": "Quelle MdS augmenter ?", "predicate": ["move:type:fire"]}] },
    // Toxic Boost
    "VpG5HkNkA92qA5Jd": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "stages": {"atk": 3, "spatk": 3}, "predicate": [{"or": ["self:condition:poisoned", "self:condition:badly-poisoned"]}]}] },
    // Toxic Chain
    "23AhaXZR9mwTuS4t": { from: [], to: [{"key": "MoveEffect", "range": 75, "status": "badly-poisoned", "ignoreImmunity": true, "predicate": [{"not": "move:category:status"}, {"not": "target:types:poison"}]}] },
    // Toxic Debris
    "lJJvHhKSS1g2CfYl": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "hazard": "toxic-spikes", "predicate": ["move:category:physical", "struck:damaged"]}] },
    // Toxic Nourishment
    "yyh8vUVk3EPRTi6k": { from: [], to: [{"key": "MoveEffect", "on": "activate", "cure": ["poisoned", "badly-poisoned"], "predicate": [{"or": ["target:condition:poisoned", "target:condition:badly-poisoned"]}]}, {"key": "MoveEffect", "on": "activate", "affects": "user", "tempHp": 3, "tempHpUnit": "tick", "predicate": [{"or": ["target:condition:poisoned", "target:condition:badly-poisoned"]}]}] },
    // Transform Zero
    "kBB1eskWULSuVM1A": { from: [], to: [{"key": "MoveEffect", "on": "activate", "affects": "user", "endEnvironment": "all", "note": "Bénédictions, Manteaux et Pièges sont aussi détruits."}] },
    // Truant
    "KOmu3MJv252mgDnd": { from: [], to: [{"key": "MoveEffect", "on": "turn-start", "affects": "user", "chance": 35, "hp": 1, "hpUnit": "tick", "note": "Refuse d'agir : pas d'Action de Pokémon à ce tour."}] },
    // Turboblaze
    "rqB3GloBH3WNAbTy": { from: [], to: [{"key": "RollOption", "domain": "fire-attack", "option": "self:ignores:defensive", "predicate": []}, {"key": "RollOption", "domain": "fire-damage", "option": "self:ignores:defensive", "predicate": []}, {"key": "EphemeralEffect", "affects": "target", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.YirEcq7HUwGSPBBO", "predicate": ["move:type:fire", "move:not-very-effective"]}] },
    // Unaware
    "eQiIEPjvWrRhdtdQ": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "self:ignores:stages", "predicate": []}] },
    // Unbreakable
    "yQYZnDccCOVMYFPA": { from: [], to: [{"key": "FlatModifier", "selectors": ["steel-damage"], "value": {"brackets": [{"start": -100, "end": 33, "value": 10}, {"start": 34, "end": 100, "value": 5}], "field": "actor|system.health.percent"}, "predicate": [], "hideIfDisabled": false}] },
    // Unnerve
    "bGuvT8siRHgGCiWg": { from: [], to: [{"key": "MoveEffect", "on": "activate", "uuid": "Compendium.pe.effects.Item.peTalTension0001"}] },
    // Vaccin
    "EIwNj0k0OfXcoUNa": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:poisoned", "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:status:badly-poisoned", "predicate": []}] },
    // Vessel of Ruin
    "oS8qiEkG0gOwIWnb": { from: [], to: [{"key": "MoveEffect", "on": "enter", "affects": "around", "radius": 5, "stages": {"spatk": -1}}] },
    // Vicious
    "jcSbKPK6sXljvB4l": { from: [{"key": "GrantItem", "predicate": [], "allowDuplicate": false, "uuid": "Compendium.pe.moves.Item.rtmTimpeb0k1Njsy"}], to: [{"key": "GrantItem", "predicate": [], "allowDuplicate": false, "uuid": "Compendium.pe.moves.Item.rtmTimpeb0k1Njsy"}, {"key": "MoveEffect", "on": "activate", "affects": "user", "bonuses": {"crit": 10}, "choice": "Quel effet ?"}, {"key": "MoveEffect", "on": "activate", "affects": "user", "note": "Gagne une Action de Pokémon supplémentaire à cette manche.", "choice": "Quel effet ?"}] },
    // Vigor
    "lH3z3rYF5L5ks15O": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": [{"or": ["move:slug:ténacité", "move:slug:endure"]}]}] },
    // Voile Sable
    "Ewr9Oh7DddMKcWLZ": { from: [{"key": "ActiveEffectLike", "predicate": [], "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "phase": "applyAEs", "value": 5}], to: [{"key": "ActiveEffectLike", "predicate": [], "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "phase": "applyAEs", "value": 5}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.secondaryStats.esquive.mod.mod", "value": 5, "predicate": ["environment:weather:sandstorm"], "phase": "applyAEs", "priority": null}, {"key": "RollOption", "domain": "all", "option": "immunity:hp-loss:weather", "predicate": []}] },
    // Volt Absorb
    "7Q8Gplr8sh2uNdxg": { from: [{"key": "Effectiveness", "predicate": [], "type": "electric", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "electric", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "hp": 1, "hpUnit": "tick", "predicate": ["move:type:electric"]}] },
    // Wandering Spirit
    "oAOW0dMrx9jPTIaD": { from: [], to: [{"key": "MoveEffect", "on": "struck", "note": "Échange Wandering Spirit contre un Talent de l'attaquant, tiré au hasard.", "predicate": ["move:range:melee"]}] },
    // Wash Away
    "xSdfPpetsaum7unj": { from: [], to: [{"key": "MoveEffect", "clearStages": "all", "note": "À résoudre avant les dégâts ; détruit aussi les Manteaux de la cible.", "predicate": ["move:type:water"]}] },
    // Water Absorb
    "QpL0f8jY8uoEJ2Fv": { from: [{"key": "Effectiveness", "predicate": [], "type": "water", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "water", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "predicate": ["move:type:water"]}] },
    // Water Bubble
    "hPvJidpbqlTYL1iF": { from: [{"key": "FlatModifier", "predicate": ["move:range:melee", "move:category:physical"], "hideIfDisabled": false, "selectors": "water-damage-dice", "value": "1d6+2"}, {"key": "Effectiveness", "predicate": [], "type": "fire", "value": 0.5}], to: [{"key": "FlatModifier", "predicate": ["move:range:melee", "move:category:physical"], "hideIfDisabled": false, "selectors": "water-damage-dice", "value": "1d6+2"}, {"key": "Effectiveness", "predicate": [], "type": "fire", "value": 0.5}, {"key": "RollOption", "domain": "all", "option": "immunity:status:burned", "predicate": []}] },
    // Water Compaction
    "UoP8VTwpwnwj3rfd": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"def": 2}, "predicate": ["move:type:water"]}] },
    // Water Veil
    "44jyROrQWp9z6jOx": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:burned", "predicate": []}] },
    // Weak Armor
    "Biwc7xoa5cREFAE1": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"def": -1, "spd": 1}, "optional": true, "predicate": ["move:category:physical", "struck:damaged"]}] },
    // Well-Baked Body
    "lKYMqw2SjN4kvOSA": { from: [], to: [{"key": "Effectiveness", "type": "fire", "value": 0, "predicate": []}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"def": 2}, "predicate": ["move:type:fire"]}] },
    // White Smoke
    "1GegtUCXUCxau9sK": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:stages", "predicate": []}] },
    // Wind Force
    "CxhgTiFj6Vgs8fKV": { from: [{"key": "Effectiveness", "predicate": [], "type": "Flying", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "Flying", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spd": 1}, "predicate": ["move:type:flying"]}] },
    // Wind Power
    "FlYk551dIOvnPHDs": { from: [], to: [{"key": "MoveEffect", "on": "struck", "affects": "user", "note": "Peut utiliser Chargeur immédiatement (Action Gratuite).", "predicate": ["move:wind"]}] },
    // Wind Rider
    "C6aRawvdZOrPx2xK": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:move:wind", "predicate": []}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"atk": 1}, "predicate": ["move:wind"]}] },
    // Wind Rider [Weather Playtest]
    "gZSorPchELl6j7pu": { from: [], to: [{"key": "Effectiveness", "type": "flying", "value": 0, "predicate": []}, {"key": "RollOption", "domain": "all", "option": "immunity:move:wind", "predicate": []}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spd": 1}, "predicate": [{"or": ["move:type:flying", "move:wind"]}]}] },
    // Windveiled
    "rTE4w4C9aplyiUtk": { from: [{"key": "Effectiveness", "predicate": [], "type": "Flying", "value": 0}], to: [{"key": "Effectiveness", "predicate": [], "type": "Flying", "value": 0}, {"key": "MoveEffect", "on": "struck", "affects": "user", "stages": {"spd": 1}, "predicate": ["move:type:flying"]}] },
    // Winter Joy
    "csk1PV2jTBDORtLO": { from: [], to: [{"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.atk.stage.mod", "value": 1, "predicate": ["environment:weather:snowstorm"], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.atk.stage.mod", "value": -1, "predicate": ["environment:weather:sunny"], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.spatk.stage.mod", "value": 1, "predicate": ["environment:weather:snowstorm"], "phase": "applyAEs", "priority": null}, {"key": "ActiveEffectLike", "mode": "add", "path": "system.stats.spatk.stage.mod", "value": -1, "predicate": ["environment:weather:sunny"], "phase": "applyAEs", "priority": null}] },
    // Winter's Kiss
    "ysdI7l7jNsUsmsqt": { from: [], to: [{"key": "Effectiveness", "type": "ice", "value": 0, "predicate": []}, {"key": "MoveEffect", "on": "struck", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "predicate": ["move:type:ice"]}, {"key": "MoveEffect", "on": "use", "affects": "user", "tempHp": 1, "tempHpUnit": "tick", "predicate": ["move:type:ice"]}] },
    // Wistful Melody
    "laDidkNSRh7bSQcc": { from: [], to: [{"key": "MoveEffect", "stages": {"atk": -2, "spatk": -2}, "note": "S'applique aussi aux cibles que Berceuse a ratées.", "predicate": [{"or": ["move:slug:sing", "move:slug:berceuse"]}]}] },
    // Wonder Guard
    "6RuqcD5wtQ6qZTB1": { from: [], to: [{"key": "EphemeralEffect", "affects": "origin", "selectors": ["damage-received"], "uuid": "Compendium.pe.effects.Item.peTalImmunAtk001", "predicate": [{"not": "move:super-effective"}, {"not": "origin:ignores:defensive"}, {"not": "move:category:status"}]}] },
    // Wonder Skin
    "bbz2GUIWzgyAbh4z": { from: [], to: [{"key": "FlatModifier", "selectors": ["evasion"], "value": 30, "predicate": ["move:category:status"], "hideIfDisabled": true, "label": "Wonder Skin"}] },
    // Échauffement
    "GfjB1TuUfCwWHWaw": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "immunity:status:paralysis", "predicate": []}] },
    // Écran Poudre
    "uTrAQLBaP2fRat2S": { from: [], to: [{"key": "RollOption", "domain": "all", "option": "self:immunity:secondary", "predicate": []}] },
    // Double Team
    "BHmRIX70tqHROfdN": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "uuid": "Compendium.pe.effects.Item.peCapReflet00001"}] },
    // Laser Focus
    "mcLo2BLQjcZr88Ar": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "uuid": "Compendium.pe.effects.Item.peCapAffilage001"}] },
    // Lock-On
    "4JCuFulwE1TXGhPW": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "uuid": "Compendium.pe.effects.Item.peCapVerrouil001"}] },
    // Clairvoyance
    "xxRjav6kNCLkivvr": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "uuid": "Compendium.pe.effects.Item.peCapClairvoy001"}] },
    // Odor Sleuth
    "ODezCmXA3509k122": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "uuid": "Compendium.pe.effects.Item.peCapClairvoy001"}] },
    // Miracle Eye
    "LaxMwhFm3DWDndFz": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "user", "uuid": "Compendium.pe.effects.Item.peCapOeilMirac01"}] },
    // Heal Block
    "sc65MsNIR00dmyTY": { from: [], to: [{"key": "MoveEffect", "uuid": "Compendium.pe.effects.Item.peCapAntiSoin001"}] },
    // Psychic Noise
    "eCOJtyZUqhNjsilK": { from: [], to: [{"key": "MoveEffect", "uuid": "Compendium.pe.effects.Item.peCapAntiSoin001", "note": "Pendant 2 tours."}] },
    // Fling
    "fDc6STMtfRenewU6": { from: [], to: [{"key": "MoveDamageBase", "value": "@ask", "label": "Base de Dégâts de l'objet lancé"}] },
    // Brouhaha
    "Si0MaGpUCvDBY8Gd": { from: [], to: [{"key": "MoveEffect", "on": "use", "affects": "around", "radius": 5, "cure": ["sleep", "bad-sleep"]}, {"key": "MoveEffect", "on": "use", "affects": "user", "cure": ["sleep", "bad-sleep"]}] },
    // Psych Up
    "bg7PRJBIZOfUUSNJ": { from: [], to: [{"key": "MoveEffect", "trade": "copy"}] },
    // Guard Swap
    "A3qcXER3bYBzXmhN": { from: [], to: [{"key": "MoveEffect", "trade": "swap", "tradeStats": ["def", "spdef"]}] },
    // Power Swap
    "hbvOBUXRYWouyVQG": { from: [], to: [{"key": "MoveEffect", "trade": "swap", "tradeStats": ["atk", "spatk"]}] },
    // Topsy-Turvy
    "WTWYhB6hi3Ya4U9i": { from: [], to: [{"key": "MoveEffect", "trade": "invert"}] },
    // Power Split
    "6NCNSvv65Rcn6LR0": { from: [], to: [{"key": "MoveEffect", "bonuses": {"atk": -5, "spatk": -5}}, {"key": "MoveEffect", "affects": "user", "bonuses": {"damage": 5}}] },
    // Guard Split
    "5PQpYzqHEb08H6eL": { from: [], to: [{"key": "MoveEffect", "bonuses": {"def": -5, "spdef": -5}}, {"key": "MoveEffect", "affects": "user", "bonuses": {"reduction": 5}}] },
    // Botte Sucrette
    "HJ9mlowj9RAtfbWf": { from: [], to: [{"key": "MoveEffect", "bonuses": {"damage": -5}, "rounds": 1}] },
    // Lunge
    "GVdOLqamIf4d7wJU": { from: [], to: [{"key": "MoveEffect", "bonuses": {"damage": -5}, "rounds": 1, "optional": true, "label": "Utilisée à la fin d'une manœuvre Sprint, après 3 m en ligne droite ?"}] },
    // Riposte
    "fm4wwdVZiUeL6yFQ": { from: [], to: [{"key": "MoveEffect", "hp": "-2*@ask", "hpUnit": "flat", "label": "PV perdus à cause de l'attaque Physique"}] },
    // Psycho Shift
    "d4NM08zV3rXXoINS": { from: [], to: [{"key": "MoveEffect", "status": "burned", "predicate": ["self:condition:burned", {"not": "target:condition:burned"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["burned"], "predicate": ["self:condition:burned", {"not": "target:condition:burned"}]}, {"key": "MoveEffect", "status": "paralysis", "predicate": ["self:condition:paralysis", {"not": "target:condition:paralysis"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["paralysis"], "predicate": ["self:condition:paralysis", {"not": "target:condition:paralysis"}]}, {"key": "MoveEffect", "status": "poisoned", "predicate": ["self:condition:poisoned", {"not": "target:condition:poisoned"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["poisoned"], "predicate": ["self:condition:poisoned", {"not": "target:condition:poisoned"}]}, {"key": "MoveEffect", "status": "badly-poisoned", "predicate": ["self:condition:badly-poisoned", {"not": "target:condition:badly-poisoned"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["badly-poisoned"], "predicate": ["self:condition:badly-poisoned", {"not": "target:condition:badly-poisoned"}]}, {"key": "MoveEffect", "status": "frostbite", "predicate": ["self:condition:frostbite", {"not": "target:condition:frostbite"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["frostbite"], "predicate": ["self:condition:frostbite", {"not": "target:condition:frostbite"}]}, {"key": "MoveEffect", "status": "frozen", "predicate": ["self:condition:frozen", {"not": "target:condition:frozen"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["frozen"], "predicate": ["self:condition:frozen", {"not": "target:condition:frozen"}]}, {"key": "MoveEffect", "status": "sleep", "predicate": ["self:condition:sleep", {"not": "target:condition:sleep"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["sleep"], "predicate": ["self:condition:sleep", {"not": "target:condition:sleep"}]}, {"key": "MoveEffect", "status": "confused", "predicate": ["self:condition:confused", {"not": "target:condition:confused"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["confused"], "predicate": ["self:condition:confused", {"not": "target:condition:confused"}]}, {"key": "MoveEffect", "status": "infatuation", "predicate": ["self:condition:infatuation", {"not": "target:condition:infatuation"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["infatuation"], "predicate": ["self:condition:infatuation", {"not": "target:condition:infatuation"}]}, {"key": "MoveEffect", "status": "rage", "predicate": ["self:condition:rage", {"not": "target:condition:rage"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["rage"], "predicate": ["self:condition:rage", {"not": "target:condition:rage"}]}, {"key": "MoveEffect", "status": "fear", "predicate": ["self:condition:fear", {"not": "target:condition:fear"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["fear"], "predicate": ["self:condition:fear", {"not": "target:condition:fear"}]}, {"key": "MoveEffect", "status": "suppressed", "predicate": ["self:condition:suppressed", {"not": "target:condition:suppressed"}]}, {"key": "MoveEffect", "affects": "user", "cure": ["suppressed"], "predicate": ["self:condition:suppressed", {"not": "target:condition:suppressed"}]}] },
    // Flame Burst
    "JV9D80kHWzifgoYH": { from: [], to: [{"key": "MoveEffect", "note": "Les personnages adjacents à la cible perdent 5 PV."}] },
    // Grudge
    "oaad2J3TCzr2MNOa": { from: [], to: [{"key": "MoveEffect", "status": "suppressed", "note": "Jusqu'à la fin de la rencontre ; un rappel ou Reprendre son souffle n'y change rien."}] },
    // Engulf
    "9zRZCZ8Y0hF61lBO": { from: [], to: [{"key": "MoveEffect", "cure": ["seeded", "trapped", "stuck"]}, {"key": "MoveEffect", "on": "use", "affects": "user", "cure": ["seeded", "trapped", "stuck"], "note": "Détruit les Pièges dans le Cône."}] },
    // Throat Chop
    "lh8CZDIXVYVWsbCF": { from: [], to: [{"key": "MoveEffect", "note": "La cible ne peut plus utiliser de Capacité Son pendant ses 2 prochains tours."}] },
    // Smack Down
    "YG7EABDKQsFjDi8E": { from: [], to: [{"key": "MoveEffect", "note": "La cible en vol est plaquée au sol et perd Vol et Lévitation pendant 3 tours."}] },
    // Thief
    "cu9K3c625G2F54lh": { from: [], to: [{"key": "MoveEffect", "note": "Prend l'Objet Tenu de la cible, si le lanceur n'en tient pas."}] },
    // Pluck
    "VCxGumWgpdoxEx9T": { from: [], to: [{"key": "MoveEffect", "note": "Prend l'Objet Tenu de la cible, si le lanceur n'en tient pas."}] },
    // Implore
    "Ys1GdaKIZDiaptNB": { from: [], to: [{"key": "MoveEffect", "note": "Prend l'Objet Tenu de la cible, si le lanceur n'en tient pas."}] },
    // Knock Off
    "wXMLKSFvWlsa0ee6": { from: [], to: [{"key": "MoveEffect", "note": "Un Objet Tenu ou un Accessoire de la cible, au choix, tombe au sol."}] },
    // U-Turn
    "SU7t0kTAUe6uRJin": { from: [], to: [{"key": "MoveEffect", "affects": "user", "note": "Rappelé immédiatement dans sa Ball ; un autre Pokémon peut être envoyé."}] },
    // Change-Éclair
    "ltI3ruaEiyhlwPjj": { from: [], to: [{"key": "MoveEffect", "affects": "user", "note": "Rappelé immédiatement dans sa Ball ; un autre Pokémon peut être envoyé."}] },
    // Flip Turn
    "Hu61b2V3edzwrS1L": { from: [], to: [{"key": "MoveEffect", "affects": "user", "note": "Rappelé immédiatement dans sa Ball ; un autre Pokémon peut être envoyé."}] },
    // Effect: Fur Coat
    "43yyWrfv6Iv651Dx": { from: [{"key": "ActiveEffectLike", "predicate": [], "mode": "add", "path": "system.modifiers.resistanceSteps.mod", "phase": "applyAEs", "value": 0.5, "priority": null}], to: [{"key": "ActiveEffectLike", "predicate": [], "mode": "add", "path": "system.modifiers.resistanceSteps.mod", "phase": "applyAEs", "value": 1, "priority": null}] },
    // Effet: Querelleur
    "DPNrJia61YZEPPwJ": { from: [{"key": "RollOption", "option": "self:immunity-blocked:fighting"}, {"key": "RollOption", "option": "self:immunity-blocked:ghost"}], to: [{"key": "RollOption", "option": "self:immunity-blocked:fighting"}, {"key": "RollOption", "option": "self:immunity-blocked:normal"}] }
};
