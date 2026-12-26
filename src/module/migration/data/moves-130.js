/**
 * Generated with the lots pe-capacites-auto and pe-puissance-modere: for each move of the compendium,
 * its rules before and after; the moves that are Puissant or Modéré.
 */
const RULES_130 = {
    // Acupression
    "iQXpUEYL3sawCfvM": {"from":[],"to":[{"key":"MoveEffect","stages":{"atk":2},"choice":"1d6","random":true},{"key":"MoveEffect","stages":{"def":2},"choice":"1d6","random":true},{"key":"MoveEffect","stages":{"spatk":2},"choice":"1d6","random":true},{"key":"MoveEffect","stages":{"spdef":2},"choice":"1d6","random":true},{"key":"MoveEffect","stages":{"spd":2},"choice":"1d6","random":true},{"key":"MoveEffect","stages":{"precision":2},"choice":"1d6","random":true}]},
    // Aeroblast
    "gcoAHdQBZ3kEoZxA": {"from":[],"to":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:crit:even","value":true}]},
    // All-Out Pummeling
    "dwh3b1xgiSd2QRLe": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Aqua Ring
    "ywYeIhxlrHb9gOP1": {"from":[],"to":[{"key":"MoveEffect","status":"aqua-ring","on":"use","affects":"user"}]},
    // Aromathérapie
    "QzP3iamQFsN5S4FS": {"from":[],"to":[{"key":"MoveEffect","cure":["burned"],"choice":"Quel statut soigner ?"},{"key":"MoveEffect","cure":["paralysis"],"choice":"Quel statut soigner ?"},{"key":"MoveEffect","cure":["poisoned","badly-poisoned"],"choice":"Quel statut soigner ?"},{"key":"MoveEffect","cure":["frozen","frostbite"],"choice":"Quel statut soigner ?"},{"key":"MoveEffect","cure":["sleep","bad-sleep"],"choice":"Quel statut soigner ?"},{"key":"MoveEffect","cure":["confused"],"choice":"Quel statut soigner ?"}]},
    // Arrogance
    "kyClgL4mFoL9WQQJ": {"from":[],"to":[{"key":"MoveDamageBase","value":"2+2*@user.mdsUp","max":25}]},
    // Atom Split
    "Z9tjXj4nBSUehY0J": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp-@user.hpMax/2","on":"use","affects":"user","hpUnit":"flat"}]},
    // Bâillement
    "TqoaCRNjoH4lGBj4": {"from":[],"to":[{"key":"MoveEffect","note":"La cible s'endort à la fin de son prochain tour."}]},
    // Bain de Smog
    "RKyKtJkj75j2CNJF": {"from":[],"to":[{"key":"MoveEffect","clearStages":"all"}]},
    // Barreling Charge [CR]
    "e2FzQAiHpLJio4Dm": {"from":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:deplace","toggleable":true,"label":"BDD 11 (au lieu de 6) — le lanceur s'est déplacé (Shift) avant d'utiliser cette Capacité"},{"key":"FlatModifier","slug":"bdd-barreling-charge--cr","label":"BDD 11","predicate":["move:bdd:deplace"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":5}],"to":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:deplace","toggleable":true,"label":"BDD 11 (au lieu de 6) — le lanceur s'est déplacé (Shift) avant d'utiliser cette Capacité"},{"key":"FlatModifier","slug":"bdd-barreling-charge--cr","label":"BDD 11","predicate":["move:bdd:deplace"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":5},{"key":"MoveEffect","hp":"-@damage/4","affects":"user","hpUnit":"flat"}]},
    // Behemoth Bash
    "psMC6ud42v6sIi7K": {"from":[],"to":[{"key":"MoveDamageBase","value":"10+2*@target.mdsUp","max":20}]},
    // Behemoth Blade
    "o4Kb9IJL7ydqSXlq": {"from":[],"to":[{"key":"MoveDamageBase","value":"10+2*@target.mdsUp","max":20}]},
    // Black Hole Eclipse
    "RsodOe0rHPu1aOd3": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Bleed!
    "tQZ26ks3zliMsGTJ": {"from":[],"to":[{"key":"MoveEffect","note":"La cible perd un Tick de PV au début de ses 3 prochains tours."}]},
    // Block
    "PvmLk3AU04nOjH4x": {"from":[],"to":[{"key":"MoveEffect","status":"stuck"},{"key":"MoveEffect","status":"trapped"}]},
    // Blockhaus
    "7ljNeJrRpucuLTSr": {"from":[],"to":[{"key":"MoveEffect","status":"poisoned","optional":true}]},
    // Bloom Doom
    "0O8zxiWRIe44KHHU": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Bluff
    "YWFFDr5Ul470Pnyp": {"from":[],"to":[{"key":"MoveEffect","status":"flinch","optional":true}]},
    // Body Press
    "FLwCZdF58DeyPcpS": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Avec la DÉF","attackStat":"def"}],"auto":true}]},
    // Bombe Aimant
    "PyKNQmVYYDDxeL5J": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.O00WEaCeKskK8vY4"}]},
    // Boule Élek
    "0OG6qacE7JQqxM5a": {"from":[],"to":[{"key":"MoveEffect","hp":"-max(0,@user.spd-@target.spd)","hpUnit":"flat"}]},
    // Boutefeu
    "VxO7N8CbFaW3889w": {"from":[{"key":"ApplyEffect","predicate":{"not":"target:types:fire"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.NA1Vn8A2h6JIIUhj","range":"90","value":"","affects":"target","even":false}],"to":[{"key":"ApplyEffect","predicate":{"not":"target:types:fire"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.NA1Vn8A2h6JIIUhj","range":"90","value":"","affects":"target","even":false},{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Brave Bird
    "SahvKAgxHSXkU2rv": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Breackneck Blitz
    "qNmmSuKBaM0usZkQ": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Brouillard
    "kvvdzOdMFvhMbQga": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"smokescreen"}]},
    // Brume
    "uaOHYAjzdGsqGBJ0": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"mist"}]},
    // Burning Bulwark
    "rRDYGhi3S5FyQzJD": {"from":[],"to":[{"key":"MoveEffect","status":"burned","optional":true}]},
    // Caboche-Kaboum
    "wOCEsETMOUitqMNf": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"on":"use","affects":"user"}]},
    // Calcination
    "uabUdNDKH4LCcTZI": {"from":[],"to":[{"key":"MoveEffect","hp":-1,"hpUnit":"tick","optional":true}]},
    // Camouflage
    "ZUObOjSakgrvkfXJ": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","typeChange":"set","type":"choose"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.77fEVlIy87KrANwC"}]},
    // Chargeur
    "qRvLgOrsmdXEsBsU": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.v3QyNdZYDVwlG2tY"}]},
    // Chilly Reception
    "vLQ09xPUCBX9tbq6": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvClimNeige01"}]},
    // Comeuppance
    "VZKr97dAK3WrtSlz": {"from":[],"to":[{"key":"MoveEffect","hp":"-@ask","hpUnit":"flat","label":"Dégâts subis depuis la déclaration"}]},
    // Continental Crush
    "M9ta8DsMH0IAjxRk": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Conversion
    "uQ8GRD9yi4beR4PP": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","typeChange":"set","type":"choose"}]},
    // Conversion 2
    "DjzWocI8timWVMgG": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","typeChange":"set","type":"choose"}]},
    // Corkscrew Crash
    "ipcKQa1ol92iECrl": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Corrupt
    "p0iM1RDltUvk0TPy": {"from":[],"to":[{"key":"MoveEffect","stages":{"atk":-2,"def":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"atk":-2,"spatk":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"atk":-2,"spdef":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"atk":-2,"spd":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"def":-2,"spatk":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"def":-2,"spdef":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"def":-2,"spd":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"spatk":-2,"spdef":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"spatk":-2,"spd":-2},"choice":"2d6","random":true},{"key":"MoveEffect","stages":{"spdef":-2,"spd":-2},"choice":"2d6","random":true}]},
    // Coup d'Jus
    "0KazDGc9T8CETH5f": {"from":[{"key":"ApplyEffect","predicate":{"not":"target:types:electric"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.bzZaLfYxVyKbJOCo","range":"70","value":"","affects":"target"}],"to":[{"key":"ApplyEffect","predicate":{"not":"target:types:electric"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.bzZaLfYxVyKbJOCo","range":"70","value":"","affects":"target"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.v3QyNdZYDVwlG2tY"}]},
    // Coup Varia-Type
    "VifDfSlrUGTQG0vg": {"from":[],"to":[{"key":"MoveVariant","choices":"type","label":"Type de l'objet tenu ?","optional":true}]},
    // Croc Fatal
    "foVUAPgmU09qFHrb": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"hpUnit":"current"}]},
    // Croissance
    "Bcv2CeJg9qU1q0Cb": {"from":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.ZRme14ZKXtdxknem"}],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.ZRme14ZKXtdxknem"},{"key":"MoveEffect","stages":{"atk":1,"spatk":1},"on":"use","affects":"user","predicate":[{"not":"weather:sunny"}]},{"key":"MoveEffect","stages":{"atk":2,"spatk":2},"on":"use","affects":"user","predicate":["weather:sunny"]}]},
    // Danse Éveil
    "dPI3rHeZ29iP10x9": {"from":[],"to":[{"key":"MoveVariant","choices":"user-type","auto":true}]},
    // Dark Void
    "pTKgq3wdnW37gx71": {"from":[],"to":[{"key":"MoveEffect","status":"sleep"}]},
    // Defensive Charm
    "6CxHDY1wKBeVb26e": {"from":[],"to":[{"key":"MoveEffect","stages":{"def":1},"choice":"La plus basse des deux"},{"key":"MoveEffect","stages":{"spdef":1},"choice":"La plus basse des deux"},{"key":"MoveEffect","stages":{"def":1,"spdef":1},"choice":"La plus basse des deux"}]},
    // Defog [Weather Playtest]
    "qmduvRZ9fs3R2Mrt": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","endEnvironment":"weather"}]},
    // Déluge Causti-Toxique
    "kk0YB27tlJxekFNQ": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Dépit
    "7sMVSFGaJax6lWuM": {"from":[],"to":[{"key":"MoveEffect","status":"disabled"}]},
    // Destruction
    "JJzbmEnsVa1QCx5V": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp-@user.hpMax/2","on":"use","affects":"user","hpUnit":"flat"}]},
    // Devastating Drake
    "QFCfi7J86ldekgUT": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Dig
    "AVg7omn9VOzv0724": {"from":[],"to":[{"key":"ActiveEffectLike","predicate":[],"mode":"add","phase":"applyAEs","path":"system.modifiers.capabilities.burrow","value":3}]},
    // Dispel
    "tN8mJsaydjHVwmg7": {"from":[],"to":[{"key":"MoveEffect","clearStages":"all","cure":["all"]}]},
    // Dive
    "5P4ZKecoBzCd8vh5": {"from":[],"to":[{"key":"ActiveEffectLike","predicate":[],"mode":"add","phase":"applyAEs","path":"system.modifiers.capabilities.swim","value":3}]},
    // Double Décharge
    "5uflMkbQzHKQDVBS": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","typeChange":"lose","type":"Electric"}]},
    // Double-Edge
    "7Gi57ZcOWjyjhU0A": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Draco-Rage
    "XQAbXq62SPrixIKK": {"from":[{"key":"EphemeralEffect","predicate":[],"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.IK1rQX84Oel7pChQ","affects":"target"}],"to":[{"key":"EphemeralEffect","predicate":[],"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.IK1rQX84Oel7pChQ","affects":"target"},{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Dragon Energy
    "G4qhZQPeTbsEKn1C": {"from":[],"to":[{"key":"MoveDamageBase","value":"15-floor(@user.hpLostPercent/10)"}]},
    // Drain Life
    "ghDIsYuAYNsFHXVa": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Drain Punch
    "Dr7Eh1TGQHwQcreV": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Draining Kiss
    "8BihXjkV4RVUcbMf": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Dream Eater
    "hGvLkFzRbc1D0FX0": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Dynamax Cannon
    "xvlIeKiRq4xU64Xz": {"from":[],"to":[{"key":"MoveDamageBase","value":"10+2*@target.mdsUp","max":20}]},
    // Earthquake
    "qQGrbuuO6EcG6b7c": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.gneJRPErFFv5Kz3g"}]},
    // Éclair
    "HhQrSZjCBL95D1zV": {"from":[{"key":"ApplyEffect","predicate":{"not":"target:types:electric"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.bzZaLfYxVyKbJOCo","range":"80","value":"","affects":"target"}],"to":[{"key":"ApplyEffect","predicate":{"not":"target:types:electric"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.bzZaLfYxVyKbJOCo","range":"80","value":"","affects":"target"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.v3QyNdZYDVwlG2tY"}]},
    // Éclair Fou
    "idhhi7YJRDHnUUMR": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/4","affects":"user","hpUnit":"flat"}]},
    // Eerie Spell
    "gjrrxDeAFMHxQZVd": {"from":[],"to":[{"key":"MoveEffect","status":"disabled","optional":true}]},
    // Effort
    "AZOdMOvyaPYtEXOQ": {"from":[],"to":[{"key":"MoveEffect","hp":"-@ask","hpUnit":"tick","label":"Nombre de Blessures du lanceur"}]},
    // Électacle
    "l7sqm6Fyaz6kQL9A": {"from":[{"key":"ApplyEffect","predicate":{"not":"target:types:electric"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.bzZaLfYxVyKbJOCo","range":"90","value":"","affects":"target"}],"to":[{"key":"ApplyEffect","predicate":{"not":"target:types:electric"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.bzZaLfYxVyKbJOCo","range":"90","value":"","affects":"target"},{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Empal’Korne
    "L7FUH6KfecCPRKxB": {"from":[],"to":[{"key":"MoveEffect","hp":"-@target.hp","hpUnit":"flat","chance":"30 + @user.level - @target.level"}]},
    // Encornebois
    "3MnTvYAhInGZLcdW": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Entrave
    "Ma0Yb0fLx263208P": {"from":[],"to":[{"key":"MoveEffect","status":"disabled"}]},
    // Entropic Wasting [CR]
    "tznEQ6f9wvEo7To4": {"from":[],"to":[{"key":"MoveEffect","hp":"max(0,1-@target.hp)","hpUnit":"flat"}]},
    // Éruption
    "Mmjh1FNVMsGEYklr": {"from":[],"to":[{"key":"MoveDamageBase","value":"15-floor(@user.hpLostPercent/10)"}]},
    // Essorage
    "xAO18rDS7MeuEeKh": {"from":[],"to":[{"key":"MoveDamageBase","value":"12-floor(@target.hpLostPercent/10)"}]},
    // Expanding Force
    "flHTqqQtYzPLBLBg": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampPsy001","optional":true}]},
    // Explosion
    "uZ5eUCeStPObSEHj": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp-@user.hpMax/2","on":"use","affects":"user","hpUnit":"flat"}]},
    // Explosion [F&S Playtest]
    "kUP8Q61AlJVMSbMb": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp-@user.hpMax/2","on":"use","affects":"user","hpUnit":"flat"}]},
    // Fairy Jinx
    "BqG5FGEWjcBkx83u": {"from":[],"to":[{"key":"MoveEffect","stages":{"atk":-2},"choice":"Statistique","random":true},{"key":"MoveEffect","stages":{"def":-2},"choice":"Statistique","random":true},{"key":"MoveEffect","stages":{"spatk":-2},"choice":"Statistique","random":true},{"key":"MoveEffect","stages":{"spdef":-2},"choice":"Statistique","random":true},{"key":"MoveEffect","stages":{"spd":-2},"choice":"Statistique","random":true}]},
    // Fairy Lock
    "8DDzgAiA10o0y92R": {"from":[],"to":[{"key":"MoveEffect","status":"trapped"},{"key":"MoveEffect","status":"slowed"}]},
    // Faux-Chage
    "DfuvLNHQ0TBVgPN4": {"from":[],"to":[{"key":"MoveEffect","hp":"max(0,1-@target.hp)","hpUnit":"flat"}]},
    // Fell Stinger
    "RjTMjxxZSdIu2xZL": {"from":[],"to":[{"key":"MoveEffect","stages":{"atk":2},"affects":"user","predicate":["target:ko"]}]},
    // Feu Envieux
    "eKo8Aq43yTIs1tus": {"from":[],"to":[{"key":"MoveEffect","status":"burned","optional":true}]},
    // Final Gambit
    "L0dp4EW2HVwYI8kd": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp","hpUnit":"flat"},{"key":"MoveEffect","hp":"-@user.hp","affects":"user","hpUnit":"flat"}]},
    // First Impression
    "FewUYoJG43VJnop2": {"from":[],"to":[{"key":"MoveEffect","status":"flinch","optional":true}]},
    // Fission Burst
    "MzIkDdU7OvL0zkBW": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp-@user.hpMax/2","on":"use","affects":"user","hpUnit":"flat"}]},
    // Fissure
    "YSxU9QCnB3OBqtgh": {"from":[],"to":[{"key":"MoveEffect","hp":"-@target.hp","hpUnit":"flat","chance":"30 + @user.level - @target.level"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.gneJRPErFFv5Kz3g"}]},
    // Flamme Croix
    "jP4gj54mNm9WVCYn": {"from":[],"to":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:contexte","toggleable":true,"label":"BDD 13 (au lieu de 10) — Flamme Croix a été utilisée ce tour-ci ou au tour précédent"},{"key":"FlatModifier","slug":"bdd-contexte","label":"BDD 13","predicate":["move:bdd:contexte"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":3}]},
    // Flamme Ultime
    "YKgO82Ma9kKBf4xk": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","typeChange":"lose","type":"Fire"}]},
    // Flash
    "joekwsOGEcyJt9BB": {"from":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.v4OOr4KlIO0DKw5r"}],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.v4OOr4KlIO0DKw5r"},{"key":"MoveEffect","stages":{"precision":-1}}]},
    // Floral Healing
    "zPCkyhq4uUs9FnXd": {"from":[],"to":[{"key":"MoveEffect","hp":66,"predicate":["terrain:grassy"]},{"key":"MoveEffect","hp":50,"predicate":[{"not":"terrain:grassy"}]}]},
    // Flower Shield
    "RbJl3olTkx9gV3Jy": {"from":[],"to":[{"key":"MoveEffect","stages":{"def":2},"predicate":["target:types:grass"]}]},
    // Fly
    "TA3fevwvHn8PJHEI": {"from":[],"to":[{"key":"ActiveEffectLike","predicate":[],"mode":"add","phase":"applyAEs","path":"system.modifiers.capabilities.sky","value":3}]},
    // Flying Press
    "CQtEgSitXIFDpydm": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Combat","type":"Fighting"},{"label":"Vol","type":"Flying"}],"label":"Quel Type ?"}]},
    // Fouet Lianes
    "eDoJBVQq7jDkuMp7": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.FgI0NCLyoQbTmVvh"}]},
    // Foul Play
    "ckL9G6vvS6TUl57i": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Avec l'ATQ de la cible","attackStat":"target:atk"}],"auto":true}]},
    // Frappe Atlas
    "jtmrf8Dol8bkamvO": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.level","hpUnit":"flat"}]},
    // Frustration
    "sMByqeVz0Wq8Ybby": {"from":[],"to":[{"key":"MoveDamageBase","value":"6+2*@ask","max":12,"label":"Nombre de fois touché depuis la fin de son dernier tour"}]},
    // Frustration [F&S Playtest]
    "6kuhizFCS1FujdDi": {"from":[],"to":[{"key":"MoveDamageBase","value":"10-@user.loyalty"}]},
    // Frustration+
    "tkATQl42vxqWDfjd": {"from":[],"to":[{"key":"MoveDamageBase","value":"2*@ask","max":12,"label":"Pokémon non K.O. avec Weary"}]},
    // Fulgurayon
    "B2GvG1iCkwKFX02n": {"from":[],"to":[{"key":"MoveEffect","stages":{"spatk":1},"on":"use","affects":"user"}]},
    // Fulmifer
    "KqLVnz96kGfAWYtg": {"from":[],"to":[{"key":"MoveEffect","hp":"-@ask","hpUnit":"flat","label":"Dégâts directs subis depuis le début de la manche"}]},
    // G-Max Befuddle
    "NDaELrAqYhhYIDtR": {"from":[],"to":[{"key":"MoveEffect","status":"poisoned"},{"key":"MoveEffect","status":"paralysis"},{"key":"MoveEffect","status":"sleep"}]},
    // G-Max Depletion
    "SFmZhpOIMDavCi6D": {"from":[],"to":[{"key":"MoveEffect","status":"disabled"}]},
    // G-Max Finale
    "2uQV2AXsAUnaxbDO": {"from":[],"to":[{"key":"MoveEffect","hp":2,"hpUnit":"tick","affects":"user","on":"use","tempHp":2,"tempHpUnit":"tick"}]},
    // G-Max Gravitas
    "yGs5kulOeY5C5uu3": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvZoneGravit1"}]},
    // G-Max Replenish
    "bPTaPFC6ptkQPeJ1": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","tempHp":2,"tempHpUnit":"tick"}]},
    // G-Max Resonance
    "nU18EwUPSjDox8uj": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"aurora-veil"}]},
    // G-Max Smite
    "Hh2NMG3rG9cpzb9H": {"from":[],"to":[{"key":"MoveEffect","status":"confused"},{"key":"MoveEffect","status":"stuck"}]},
    // G-Max Steelsurge
    "PbgJk2qb0fzY4qKE": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"rock-trap","hazardCount":6}]},
    // G-Max Stonesurge
    "nB5iu7C9PavX9YYR": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"rock-trap","hazardCount":6}]},
    // G-Max Stun Shock
    "RcBZ1aZTOfSP0JrD": {"from":[],"to":[{"key":"MoveEffect","status":"poisoned"},{"key":"MoveEffect","status":"paralysis"}]},
    // G-Max Wind Rage
    "2HGj8woIybpHY9KS": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","endEnvironment":"weather"}]},
    // Genesis Shackles
    "x2qjM7e0qtI08oBl": {"from":[],"to":[{"key":"MoveEffect","status":"slowed"},{"key":"MoveEffect","status":"trapped"}]},
    // Genesis Supernova
    "o6wife5VrFBFZDkn": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampPsy001"}]},
    // Giga-Sangsue
    "mGvVlposKAYCa15m": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Gigavolt Havoc
    "KQPkuhqygFNFZAZg": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Gliss’Herbe
    "Gzp2WLwXl00fkJ2a": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampHerb01","optional":true}]},
    // Griffe Funeste
    "ltef9Qa7iTb0LMow": {"from":[],"to":[{"key":"MoveEffect","status":"poisoned","range":70,"choice":"1d6","random":true},{"key":"MoveEffect","status":"paralysis","range":70,"choice":"1d6","random":true},{"key":"MoveEffect","status":"fear","range":70,"choice":"1d6","random":true}]},
    // Guardian of Alola
    "NLKKuA9UYvXTh1ug": {"from":[],"to":[{"key":"MoveEffect","hp":-75,"hpUnit":"current"}]},
    // Guillotine
    "S2QaHHvWM8VKI4ZU": {"from":[],"to":[{"key":"MoveEffect","hp":"-@target.hp","hpUnit":"flat","chance":"30 + @user.level - @target.level"}]},
    // Gyroballe
    "jn8ej4sQ6o2PuUJx": {"from":[],"to":[{"key":"MoveEffect","hp":"-max(0,@target.spd-@user.spd)","hpUnit":"flat"}]},
    // Half-Life
    "VLm7zzseLy7ohyEh": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"hpUnit":"current"}]},
    // Haze
    "xOwF6QzLLB5POWAK": {"from":[],"to":[{"key":"MoveEffect","clearStages":"all"},{"key":"MoveEffect","on":"use","affects":"user","clearStages":"all"}]},
    // Head Smash
    "IeLVMhoSWyAuznBv": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Headlong Rush
    "c68ct6JUUpPfIe1J": {"from":[],"to":[{"key":"MoveEffect","stages":{"def":-1,"spdef":-1},"on":"use","affects":"user"}]},
    // Heal Bell
    "v8vXs3oV4YimX2AZ": {"from":[],"to":[{"key":"MoveEffect","cure":["persistent"]}]},
    // Heal Order
    "KSxmShLI0Gh8slev": {"from":[],"to":[{"key":"MoveEffect","hp":50,"on":"use","affects":"user"}]},
    // Heal Pulse
    "nqcLxXATvTYyFTCs": {"from":[],"to":[{"key":"MoveEffect","hp":50}]},
    // Healing Wish
    "MDyKPjGyVmPQz2Fm": {"from":[],"to":[{"key":"MoveEffect","hp":100,"cure":["all"]},{"key":"MoveEffect","hp":"-@user.hp","on":"use","affects":"user","hpUnit":"flat"}]},
    // Herblast
    "y6M9QbXfZQV59puS": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"on":"use","affects":"user"}]},
    // Hidden Power
    "QyDgi8hL1jQLLhld": {"from":[],"to":[{"key":"MoveVariant","choices":"type","label":"Type tiré au sort (1d20)","remember":true}]},
    // High Jump Kick
    "3UQ4JHBBipOJg72d": {"from":[],"to":[{"key":"MoveEffect","hp":-25,"on":"miss","affects":"user"}]},
    // Hold Hands
    "T6SNXR2DfM41dAF9": {"from":[],"to":[{"key":"MoveEffect","tempHp":3,"tempHpUnit":"tick"},{"key":"MoveEffect","on":"use","affects":"user","tempHp":3,"tempHpUnit":"tick"}]},
    // Hug
    "Lrp6HuVSBm9YBtPh": {"from":[],"to":[{"key":"MoveEffect","hp":50}]},
    // Hydro Steam
    "COoxWe9Dls2woRk8": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Soleil : BDD 12","damageBase":12,"predicate":["weather:sunny"]}],"auto":true}]},
    // Hydro Vortex
    "gzoemLPnSliRsEyv": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Hyperspace Fury
    "PFaCa35ZgPNe15DY": {"from":[],"to":[{"key":"MoveEffect","stages":{"def":-1},"on":"use","affects":"user"}]},
    // Ice Spinner
    "PljheBBLgIqBu5GY": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","endEnvironment":"field"}]},
    // Inferno Overdrive
    "0aRQSkvDsrJ7ZUhx": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Inspire
    "EtMJxpeRejyIoJXV": {"from":[],"to":[{"key":"MoveEffect","stages":{"atk":2},"choice":"Quelle statistique ?"},{"key":"MoveEffect","stages":{"def":2},"choice":"Quelle statistique ?"},{"key":"MoveEffect","stages":{"spatk":2},"choice":"Quelle statistique ?"},{"key":"MoveEffect","stages":{"spdef":2},"choice":"Quelle statistique ?"},{"key":"MoveEffect","stages":{"spd":2},"choice":"Quelle statistique ?"},{"key":"MoveEffect","stages":{"precision":2},"choice":"Quelle statistique ?"}]},
    // Jugement
    "Zi3FxQffHkS00SRL": {"from":[],"to":[{"key":"MoveVariant","choices":"type","label":"De quel Type ?"}]},
    // Jump Kick
    "X5S085dhT6JG9Top": {"from":[],"to":[{"key":"MoveEffect","hp":-25,"on":"miss","affects":"user"}]},
    // Kokiyarme
    "9hLYoVcrTZHP4lg4": {"from":[{"key":"ApplyEffect","predicate":{"not":"target:types:poison"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.299X6pActAV8ITz7","range":"80","value":"","affects":"target"},{"key":"FlatModifier","predicate":{"gte":["{actor|system.stats.atk.total}","{actor|system.stats.spatk.total}"]},"hideIfDisabled":false,"selectors":"{item|id}-damage","value":"@actor.system.stats.atk.total - @actor.system.stats.spatk.total"}],"to":[{"key":"ApplyEffect","predicate":{"not":"target:types:poison"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.299X6pActAV8ITz7","range":"80","value":"","affects":"target"},{"key":"FlatModifier","predicate":{"gte":["{actor|system.stats.atk.total}","{actor|system.stats.spatk.total}"]},"hideIfDisabled":false,"selectors":"{item|id}-damage","value":"@actor.system.stats.atk.total - @actor.system.stats.spatk.total"},{"key":"MoveVariant","choices":[{"label":"Avec la meilleure ATQ","attackStat":"highest"}],"auto":true}]},
    // Lame en Peine
    "3U2zGFwFkqRHlIMq": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Land's Wrath
    "WbalFtt8gIJ4VTUq": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.gneJRPErFFv5Kz3g"}]},
    // Laser Pulse
    "xe1I5wGhlScXmUBj": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Feu","type":"Fire"},{"label":"Glace","type":"Ice"},{"label":"Électrik","type":"Electric"}],"random":true}]},
    // Last Respects
    "jwGAWj2BOOFkAqIi": {"from":[],"to":[{"key":"MoveDamageBase","value":"5+4*@ask","max":25,"label":"Alliés K.O. dans l'équipe"}]},
    // Leech Life
    "IqR2d6OPYZMNbYYl": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Life Dew
    "mXQ81wk2OhYjqpjx": {"from":[],"to":[{"key":"MoveEffect","hp":25}]},
    // Light of Ruin
    "L0bIqzozC7ec4O3T": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/2","affects":"user","hpUnit":"flat"}]},
    // Light That Burns The Sky
    "hwvJGhwdnp1n7VAE": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Lilliputh.
    "UMrn1csxFsoMatFC": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.fMjX7EV6NN5Iu5a5"}]},
    // Low Kick
    "dOMKjZx7flfPZTtV": {"from":[],"to":[{"key":"MoveDamageBase","value":"2*@target.weight"}]},
    // Lunar Blessing
    "Zp4K6bBn1nKPGlYZ": {"from":[],"to":[{"key":"MoveEffect","hp":25,"cure":["all"]}]},
    // Lunar Dance
    "lOXkHZxzBuguOE5D": {"from":[],"to":[{"key":"MoveEffect","hp":100,"cure":["all"]},{"key":"MoveEffect","hp":"-@user.hp","on":"use","affects":"user","hpUnit":"flat"}]},
    // Magic Powder
    "knt0OMiu43zyVNL4": {"from":[],"to":[{"key":"MoveEffect","typeChange":"add","type":"Psychic","rounds":5}]},
    // Magné-Contrôle
    "TvQ1jJr71rELMuTc": {"from":[],"to":[{"key":"MoveEffect","stages":{"def":1,"spdef":1},"choice":"+1 ou -1 ?"},{"key":"MoveEffect","stages":{"def":-1,"spdef":-1},"choice":"+1 ou -1 ?"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.O00WEaCeKskK8vY4"}]},
    // Magnitude
    "Rgd3Ev4mWj8aldu1": {"from":[],"to":[{"key":"MoveDamageBase","value":"5+1d6"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.gneJRPErFFv5Kz3g"}]},
    // Maléfice Sylvain
    "tx9xc6m8Z6bTqBcv": {"from":[],"to":[{"key":"MoveEffect","typeChange":"add","type":"Grass","rounds":5}]},
    // Max Flare
    "KpVwW9htBLemeOUW": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvClimSoleil1"}]},
    // Max Geyser
    "JLdFWKl3pC3wVfrY": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvClimPluie01"}]},
    // Max Hailstorm
    "qr4KlUjcvrFdScPt": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvClimNeige01"}]},
    // Max Lightning
    "lIwYU1hqCPrX5zoL": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampElec01"}]},
    // Max Mindstorm
    "ycYkRXu14KK2j9rZ": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampPsy001"}]},
    // Max Overgrowth
    "RgdTyKyjjMdmsTMx": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampHerb01"}]},
    // Max Starfall
    "atMYeO9JzM3FPlJl": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampBrum01"}]},
    // Medusa Ray
    "Fhb8C4BZrU4XH5ov": {"from":[],"to":[{"key":"MoveEffect","typeChange":"add","type":"Rock","rounds":5}]},
    // Méga-Sangsue
    "9PVNtUbbwbRhZimy": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Meltdown
    "hkz8RFVaUpDgYUKX": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp-@user.hpMax/2","on":"use","affects":"user","hpUnit":"flat"}]},
    // Métalaser
    "ofec7MWJjs5NFO9o": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"on":"use","affects":"user"}]},
    // Milk Drink
    "593WmN3YwcZ6vFs1": {"from":[],"to":[{"key":"MoveEffect","hp":50}]},
    // Mirror Coat
    "70ikTYAJeGbsEN9K": {"from":[],"to":[{"key":"MoveEffect","hp":"-2*@ask","hpUnit":"flat","label":"PV perdus à cause de l'attaque Spéciale"}]},
    // Misty Explosion
    "1Hbxuturhuv6k2wH": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp-@user.hpMax/2","on":"use","affects":"user","hpUnit":"flat"},{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampBrum01","optional":true}]},
    // Monte-Tension
    "gBjvziKyEyb7Jsnd": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","uuid":"Compendium.pe.effects.Item.peEnvChampElec01","optional":true}]},
    // Moonlight
    "qFDz0KwVYiC2MUFC": {"from":[],"to":[{"key":"MoveEffect","hp":66,"on":"use","affects":"user","predicate":["weather:sunny"]},{"key":"MoveEffect","hp":25,"on":"use","affects":"user","predicate":[{"or":["weather:rainy","weather:sandstorm","weather:snowstorm"]}]},{"key":"MoveEffect","hp":50,"on":"use","affects":"user","predicate":[{"not":"weather:sunny"},{"not":"weather:rainy"},{"not":"weather:sandstorm"},{"not":"weather:snowstorm"}]}]},
    // Morning Sun
    "zUrh8yq6xkj8Ja3N": {"from":[],"to":[{"key":"MoveEffect","hp":66,"on":"use","affects":"user","predicate":["weather:sunny"]},{"key":"MoveEffect","hp":25,"on":"use","affects":"user","predicate":[{"or":["weather:rainy","weather:sandstorm","weather:snowstorm"]}]},{"key":"MoveEffect","hp":50,"on":"use","affects":"user","predicate":[{"not":"weather:sunny"},{"not":"weather:rainy"},{"not":"weather:sandstorm"},{"not":"weather:snowstorm"}]}]},
    // Mur Lumière
    "weEc5wlOZ5H7Tguh": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"light-screen"}]},
    // Mystical Power
    "EigCDhohqYBr9X4G": {"from":[],"to":[{"key":"MoveEffect","stages":{"atk":1},"affects":"user","choice":"Votre statistique la plus haute"},{"key":"MoveEffect","stages":{"def":1},"affects":"user","choice":"Votre statistique la plus haute"},{"key":"MoveEffect","stages":{"spatk":1},"affects":"user","choice":"Votre statistique la plus haute"},{"key":"MoveEffect","stages":{"spdef":1},"affects":"user","choice":"Votre statistique la plus haute"},{"key":"MoveEffect","stages":{"spd":1},"affects":"user","choice":"Votre statistique la plus haute"}]},
    // Natural Gift
    "rkPaIX8nSuJmwQiC": {"from":[],"to":[{"key":"MoveVariant","choices":"type","label":"Type donné par la Baie ?"},{"key":"MoveDamageBase","value":"@ask","label":"Base de Dégâts de la Baie"}]},
    // Nature's Madness
    "QyiGaFwDJpjHdfnE": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"hpUnit":"current"}]},
    // Neverending Nightmare
    "qdo0BjH3z24bbnKM": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Night Shade
    "l0VYJRDN4GADxkX2": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.level","hpUnit":"flat"}]},
    // Nœud Herbe
    "jh2qDsk9mirEzqvu": {"from":[],"to":[{"key":"MoveDamageBase","value":"2*@target.weight"}]},
    // Oblivion Wing
    "0cYJPqDz5G2q3oLW": {"from":[],"to":[{"key":"MoveEffect","hp":100,"affects":"user","hpUnit":"damage"}]},
    // Offensive Charm
    "fYCIYwP3rgO9UDcX": {"from":[],"to":[{"key":"MoveEffect","stages":{"atk":1},"choice":"ATQ ou ATQ SPÉ ?"},{"key":"MoveEffect","stages":{"spatk":1},"choice":"ATQ ou ATQ SPÉ ?"}]},
    // Ondes Étranges
    "rW6YqKNIilq1npZJ": {"from":[{"key":"ApplyEffect","predicate":[],"affects":"target","selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.x7UpUaDg110bXO0g","range":"1","value":""}],"to":[{"key":"ApplyEffect","predicate":[],"affects":"target","selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.x7UpUaDg110bXO0g","range":"1","value":""},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.h9ZPDMNiqGTivW2f"}]},
    // Order Up
    "Q4vyTj8ohPd0IVak": {"from":[],"to":[{"key":"MoveEffect","stages":{"atk":1},"affects":"user","choice":"Résultat du d3 (avec Nigirigon en bouche)"},{"key":"MoveEffect","stages":{"def":1},"affects":"user","choice":"Résultat du d3 (avec Nigirigon en bouche)"},{"key":"MoveEffect","stages":{"spd":1},"affects":"user","choice":"Résultat du d3 (avec Nigirigon en bouche)"}]},
    // Pain Split
    "DO1UIDQKBBUxPcTj": {"from":[],"to":[{"key":"MoveEffect","hp":"(@user.hp-@target.hp)/4","hpUnit":"flat"},{"key":"MoveEffect","hp":"(@target.hp-@user.hp)/3","affects":"user","hpUnit":"flat"}]},
    // Parabocharge
    "auckyPDvFlAeuhKr": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Patience
    "3vdmhkXenPgplUwb": {"from":[],"to":[{"key":"MoveEffect","hp":"-@ask","hpUnit":"flat","label":"Dégâts subis depuis la déclaration"}]},
    // Peignée
    "sMsXqrBHIIsjAyh0": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Perish Song
    "kVqbY3ciBTeqHLxU": {"from":[],"to":[{"key":"MoveEffect","note":"Requiem 3 sur chaque cible et sur le lanceur : -1 au début de leur tour, K.O. à 0."}]},
    // Photon Geyser
    "QSdcq7oLI22cO3NI": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Avec la meilleure ATQ","attackStat":"highest"}],"auto":true}]},
    // Pico-Défense
    "FvTnYPJPje5PF7sJ": {"from":[],"to":[{"key":"MoveEffect","hp":-1,"hpUnit":"tick","optional":true}]},
    // Piège de Roc
    "XklsarNBfkknbU8O": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"rock-trap","hazardCount":4}]},
    // Pistolet à O
    "rYLmG0KWrwYOCkmR": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.ut911FJQTWb21u98"}]},
    // Pollen Puff
    "GFnHPgKrM7fZd7LX": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Attaquer"},{"label":"Soigner un allié (1/scène)","damageBase":"--","category":"Status"}],"slug":"usage","label":"Attaque ou soin ?"},{"key":"MoveEffect","hp":50,"predicate":["move:variant:usage:soigner-un-allie-1-scene"]}]},
    // Poltergeist
    "Y4a0mYc5kRDAzG1Y": {"from":[],"to":[{"key":"MoveEffect","hp":-1,"hpUnit":"tick","optional":true}]},
    // Possession
    "ogm2T1VniTYBKa6h": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Avec l'ATQ de la cible","attackStat":"target:atk"}],"auto":true}]},
    // Powder Snow
    "l4TzdGjtPZHycF5b": {"from":[{"key":"ApplyEffect","predicate":{"not":"target:types:ice"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.7F4dkJoDuD7wNcEK","range":"90","value":"","affects":"target"}],"to":[{"key":"ApplyEffect","predicate":{"not":"target:types:ice"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.7F4dkJoDuD7wNcEK","range":"90","value":"","affects":"target"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.O0LMo4PRnTk008ds"}]},
    // Power Whip
    "6tEUiL2W8EBFwkEU": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.FgI0NCLyoQbTmVvh"}]},
    // Present
    "94z8W0FoKrzOGZFS": {"from":[],"to":[{"key":"MoveDamageBase","value":"2*1d6"},{"key":"MoveEffect","note":"Si le 1d6 a donné 1 : pas de dégâts, la cible récupère 20 PV."}]},
    // Presse
    "zDwVpqzROx6ATlaW": {"from":[],"to":[{"key":"MoveDamageBase","value":"12-floor(@target.hpLostPercent/10)"}]},
    // Prism Beam
    "xIqfPGAh5sFKgaoE": {"from":[],"to":[{"key":"MoveVariant","choices":"user-type","auto":true}]},
    // Protection
    "eDFWwKCjaJ7vNNbJ": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"reflect"}]},
    // Psyshock
    "cpRMxzdrs7dfFuC4": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Contre la DÉF","defenseStat":"def"}],"auto":true}]},
    // Psystrike
    "R099eAx5wWZUmY98": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Contre la DÉF","defenseStat":"def"}],"auto":true}]},
    // Punishment
    "EIPvcavZN9cZIXET": {"from":[],"to":[{"key":"MoveDamageBase","value":"6+@target.mdsUp","max":12}]},
    // Purification
    "ZrK6brsGu1ycega5": {"from":[],"to":[{"key":"MoveEffect","cure":["all"]},{"key":"MoveEffect","hp":"@ask","affects":"user","hpUnit":"tick","label":"Nombre de statuts retirés"}]},
    // Racines
    "2ky0KrGcz81tQ5X3": {"from":[],"to":[{"key":"MoveEffect","status":"roots","on":"use","affects":"user"}]},
    // Rage Powder
    "fM5WQyilyABYub1f": {"from":[],"to":[{"key":"MoveEffect","status":"rage"}]},
    // Recover
    "qJILuzcs4SDgylfD": {"from":[],"to":[{"key":"MoveEffect","hp":50,"on":"use","affects":"user"}]},
    // Refresh
    "5mzwk50c5ER1CUn9": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","cure":["poisoned","badly-poisoned","burned","paralysis"]}]},
    // Relâche
    "srUwReOeuVGAPTa5": {"from":[],"to":[{"key":"MoveDamageBase","value":"8*@ask","max":24,"label":"Compteurs de Stockage"}]},
    // Rending Spell
    "Jr3ejdYJ7HorLE3M": {"from":[],"to":[{"key":"MoveEffect","hp":-1,"hpUnit":"tick","range":75}]},
    // Rest
    "P0JIeR4lnilvg7K8": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hp":100,"cure":["all"]},{"key":"MoveEffect","status":"sleep","on":"use","affects":"user","ignoreImmunity":true,"note":"Se réveille à la fin de son tour, dans 2 manches."}]},
    // Retour
    "eRjK7eB733bE0D8o": {"from":[],"to":[{"key":"MoveDamageBase","value":"4+2*@ask","max":12,"label":"Nombre d’alliés ayant touché la cible depuis son dernier tour"}]},
    // Retrograde
    "wjtTPASd1lwZrmVX": {"from":[],"to":[{"key":"MoveEffect","clearStages":"all"}]},
    // Return [F&S Playtest]
    "w0lctNQkFwoMHqE1": {"from":[],"to":[{"key":"MoveDamageBase","value":"5+@user.loyalty"}]},
    // Return+
    "ZfiKeomwzV8LtjDx": {"from":[],"to":[{"key":"MoveDamageBase","value":"2*@ask","max":12,"label":"Pokémon non K.O. avec Spirit"}]},
    // Reversal
    "ekstCWqmGpJSMLj1": {"from":[],"to":[{"key":"MoveDamageBase","value":"7+@ask","label":"Nombre de Blessures du lanceur"}]},
    // Revival Blessing
    "Salty16LnyDcDddD": {"from":[],"to":[{"key":"MoveEffect","hp":"@target.hpMax/2-@target.hp","hpUnit":"flat"}]},
    // Rock Blast
    "QtP0f7jbB5JpbHQu": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.M4cCdF20AGXHoFm7"}]},
    // Rock Wrecker
    "uJIYs5b22o0rRX9s": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.M4cCdF20AGXHoFm7"}]},
    // Roost
    "ytI4ym6JnQcVWGkM": {"from":[],"to":[{"key":"MoveEffect","hp":50,"on":"use","affects":"user"},{"key":"MoveEffect","on":"use","affects":"user","typeChange":"lose","type":"Flying","rounds":1,"predicate":["self:types:flying"]}]},
    // Round
    "GgdkAr3gDO6snP7r": {"from":[],"to":[{"key":"MoveDamageBase","value":"6+2*@ask","max":12,"label":"Autres utilisations de Chant Canon durant cette manche"}]},
    // Ruination
    "WW47bPwUK1T7ti2d": {"from":[],"to":[{"key":"MoveEffect","hp":-50}]},
    // Rune Protect
    "DkpT2ACVxH31hpo0": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"rune-protect"}]},
    // Savage Spinout
    "2fiXsBEXygM2MBgd": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Searing Sunraze Smash
    "TH0lONdwoX3AjbPB": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Secret Force
    "S0yow0ihIKbTGITY": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Contre la DÉF","defenseStat":"def"}],"auto":true}]},
    // Secret Sword
    "pRAzp014mfFqRvKP": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Contre la DÉF","defenseStat":"def"}],"auto":true}]},
    // Sécrétion
    "kxvFjyRtAzf99FIX": {"from":[],"to":[{"key":"MoveEffect","stages":{"spd":-1}},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.FgI0NCLyoQbTmVvh"}]},
    // Self-Destruct [F&S Playtest]
    "XUMiKMGq7ROjfe9T": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.hp-@user.hpMax/2","on":"use","affects":"user","hpUnit":"flat"}]},
    // Selve Salvatrice
    "oSAdD4Q16nTId44h": {"from":[],"to":[{"key":"MoveEffect","hp":25,"cure":["all"]},{"key":"MoveEffect","hp":25,"on":"use","affects":"user","cure":["all"]}]},
    // Shadow Blast
    "J9Ov9mNZIFoUXm4m": {"from":[],"to":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:crit:even","value":true}]},
    // Shadow End
    "jNuZznhN6F3R36Me": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"affects":"user","hpUnit":"current"}]},
    // Shadow Half
    "XPsTpx9TE3B3cyBh": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"hpUnit":"current"}]},
    // Shadow Lift
    "vjdd7pZpSg65GWJA": {"from":[],"to":[{"key":"MoveEffect","status":"slowed"},{"key":"MoveEffect","status":"vulnerable"}]},
    // Shadow Rush
    "g19b3alAuzMQr7Qs": {"from":[{"key":"FlatModifier","predicate":[],"hideIfDisabled":false,"selectors":"{item|id}-crit-range","value":10}],"to":[{"key":"FlatModifier","predicate":[],"hideIfDisabled":false,"selectors":"{item|id}-crit-range","value":10},{"key":"MoveEffect","hp":"-@damage/4","affects":"user","hpUnit":"flat"}]},
    // Shadow Shave
    "dwcRQgIBszpHjNpE": {"from":[],"to":[{"key":"MoveEffect","hp":"max(0,1-@target.hp)","hpUnit":"flat"}]},
    // Shadow Shed
    "teuroDno8HeBaqGD": {"from":[],"to":[{"key":"MoveEffect","clearStages":"all"},{"key":"MoveEffect","on":"use","affects":"user","clearStages":"all"}]},
    // Shattered Psyche
    "Ffhgw9zm0AXHVFRF": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Shed Tail
    "x1ZhU6upBIxfRmvy": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"on":"use","affects":"user"},{"key":"MoveEffect","on":"use","affects":"user","note":"Le remplaçant arrive avec un Clonage (1/4 des PV max du lanceur + 1)."}]},
    // Sheer Cold
    "enDcfNIF6u9ZPOkV": {"from":[],"to":[{"key":"MoveEffect","hp":"-@target.hp","hpUnit":"flat","chance":"30 + @user.level - @target.level"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.O0LMo4PRnTk008ds"}]},
    // Shield Bash
    "pm2EKE895nk1HcXR": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Avec la DÉF","attackStat":"def"}],"auto":true}]},
    // Shore Up
    "GQ77dajKVTZN6OTQ": {"from":[],"to":[{"key":"MoveEffect","hp":66,"on":"use","affects":"user","predicate":["weather:sandstorm"]},{"key":"MoveEffect","hp":25,"on":"use","affects":"user","predicate":[{"or":["weather:rainy","weather:sunny","weather:snowstorm"]}]},{"key":"MoveEffect","hp":50,"on":"use","affects":"user","predicate":[{"not":"weather:sunny"},{"not":"weather:rainy"},{"not":"weather:sandstorm"},{"not":"weather:snowstorm"}]}]},
    // Slack Off
    "hP6wlI0unApyOP9E": {"from":[],"to":[{"key":"MoveEffect","hp":50,"on":"use","affects":"user"}]},
    // Smelling Salts
    "PAuP48f24pXrdEft": {"from":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:cible-paralysee","toggleable":true,"label":"BDD 14 (au lieu de 7) — la cible est Paralysée (la Paralysie est guérie)"},{"key":"FlatModifier","slug":"bdd-smelling-salts","label":"BDD 14","predicate":["move:bdd:cible-paralysee"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":7}],"to":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:cible-paralysee","toggleable":true,"label":"BDD 14 (au lieu de 7) — la cible est Paralysée (la Paralysie est guérie)"},{"key":"FlatModifier","slug":"bdd-smelling-salts","label":"BDD 14","predicate":["move:bdd:cible-paralysee"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":7},{"key":"MoveEffect","cure":["paralysis"]}]},
    // Soak
    "sKWmTZ2uB6fKrhmo": {"from":[],"to":[{"key":"MoveEffect","typeChange":"add","type":"Water","rounds":5}]},
    // Soft-Boiled
    "kJK4H8XRW4Yk4c1J": {"from":[],"to":[{"key":"MoveEffect","hp":50}]},
    // Solar Beam
    "Oa9NuYFi7yvPQTIO": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Climat défavorable : BDD 6","damageBase":6,"predicate":[{"or":["weather:rainy","weather:sandstorm","weather:snowstorm"]}]}],"auto":true}]},
    // Spacial Rend
    "91mEAdUJ7mTg3DbM": {"from":[],"to":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:crit:even","value":true}]},
    // Sparkling Aria
    "fE2BuVxFLhYDbTn1": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Infliger des dégâts"},{"label":"Guérir la cible","damageBase":"--"}],"slug":"usage","label":"Dégâts ou soin ?"},{"key":"MoveEffect","cure":["burned","confused","infatuation","rage"],"predicate":["move:variant:usage:guerir-la-cible"]}]},
    // Speed Charm
    "cnaybNPcq7GJeIv4": {"from":[],"to":[{"key":"MoveEffect","stages":{"spd":1}}]},
    // Spider Web
    "cVvKcL3mPp6NRRPG": {"from":[],"to":[{"key":"MoveEffect","status":"stuck"},{"key":"MoveEffect","status":"trapped"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.FgI0NCLyoQbTmVvh"}]},
    // Spikes
    "nJnfeqvu1znRWtOl": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"spikes","hazardCount":8}]},
    // Sticky Web
    "vOj9bt7G9I4GixBZ": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"sticky-web","hazardCount":8},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.FgI0NCLyoQbTmVvh"}]},
    // Stockpile
    "VTgi7fLjJYUtu8GT": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.ZRme14ZKXtdxknem"}]},
    // Stored Power
    "Gma6FE34GAXWT2Ib": {"from":[],"to":[{"key":"MoveDamageBase","value":"2+2*@user.mdsUp","max":20}]},
    // Strength
    "v7BArKd17sdkD59s": {"from":[],"to":[{"key":"ActiveEffectLike","predicate":[],"mode":"add","phase":"applyAEs","path":"system.modifiers.capabilities.power","value":1}]},
    // Strength Sap
    "SXOzsTxC6DllLznC": {"from":[],"to":[{"key":"MoveEffect","hp":"max(@target.atk,@target.spatk)","affects":"user","hpUnit":"flat"},{"key":"MoveEffect","stages":{"atk":-1},"choice":"La plus haute de la cible"},{"key":"MoveEffect","stages":{"spatk":-1},"choice":"La plus haute de la cible"}]},
    // Substitute
    "IGk8nNBogMKp3seI": {"from":[],"to":[{"key":"MoveEffect","hp":-25,"on":"use","affects":"user"},{"key":"MoveEffect","status":"substitute","on":"use","affects":"user"}]},
    // Subzero Slammer
    "PLwhQcxjLHm9O0YV": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Supersonic Skystrike
    "QxP7ejwImsiqGXme": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Swallow
    "CbxiHzGex7oTghfX": {"from":[],"to":[{"key":"MoveEffect","hp":25,"on":"use","affects":"user","choice":"Compteurs de Stockage"},{"key":"MoveEffect","hp":50,"on":"use","affects":"user","choice":"Compteurs de Stockage"},{"key":"MoveEffect","hp":100,"on":"use","affects":"user","choice":"Compteurs de Stockage"}]},
    // Sweet Scent
    "nJhqaS0PzJJ7w1pS": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.kxQazrYjhK3WLEXG"}]},
    // Synthèse
    "zO24D3CxJw7guk2Y": {"from":[],"to":[{"key":"MoveEffect","hp":66,"on":"use","affects":"user","predicate":["weather:sunny"]},{"key":"MoveEffect","hp":25,"on":"use","affects":"user","predicate":[{"or":["weather:rainy","weather:sandstorm","weather:snowstorm"]}]},{"key":"MoveEffect","hp":50,"on":"use","affects":"user","predicate":[{"not":"weather:sunny"},{"not":"weather:rainy"},{"not":"weather:sandstorm"},{"not":"weather:snowstorm"}]}]},
    // Syrup Bomb
    "oKd3bholSLtezIEv": {"from":[],"to":[{"key":"MoveEffect","stages":{"spd":-1}},{"key":"MoveEffect","status":"slowed"},{"key":"MoveEffect","note":"-1 MdS VIT au début de chacun des 3 prochains tours des cibles."}]},
    // Tacle Feu
    "Vbx41b1x1ClrU2pj": {"from":[],"to":[{"key":"MoveDamageBase","value":"4+2*max(0,@user.weight-@target.weight)"}]},
    // Tacle Lourd
    "W3CQUsjZCf2VJUCz": {"from":[],"to":[{"key":"MoveDamageBase","value":"4+2*max(0,@user.weight-@target.weight)"}]},
    // Take Down
    "rmDcfFfrdq5PgwF9": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Tar Shot
    "Y2waMNTURZvKaaZA": {"from":[],"to":[{"key":"MoveEffect","stages":{"spd":-1}}]},
    // Taurogne
    "wzhf7DsPhu0IdowN": {"from":[],"to":[{"key":"MoveVariant","choices":[{"label":"Normal","type":"Normal"},{"label":"Combat (Race Combative)","type":"Fighting"},{"label":"Feu (Race Flamboyante)","type":"Fire"},{"label":"Eau (Race Aquatique)","type":"Water"}],"label":"Quelle Forme ?"}]},
    // Techno Blast
    "slDLn3tC9ILVyk3r": {"from":[],"to":[{"key":"MoveVariant","choices":"type","label":"Type de l'objet tenu ?","optional":true}]},
    // Tectonic Rage
    "FVlzfGTSiEYxEXY9": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Telekinesis
    "tNexDVIwrtPBsV0u": {"from":[],"to":[{"key":"MoveEffect","status":"slowed"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.bYwetISXI1HZMl3M"}]},
    // Tempest
    "wlsVm3f8L7L7r3jV": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","endEnvironment":"weather"}]},
    // Ténacité
    "IAFYzSRQGxZM1SSQ": {"from":[],"to":[{"key":"MoveEffect","hp":"max(0,1-@user.hp)","on":"use","affects":"user","hpUnit":"flat"}]},
    // Tera Blast
    "PVOl5xnPtVbzUzVm": {"from":[],"to":[{"key":"MoveVariant","choices":"type","label":"Téracristallisé : quel Type ?","optional":true},{"key":"MoveVariant","choices":"category","label":"Quelle Attaque est la plus haute ?"}]},
    // Terrain Pulse
    "AXMNhbrXPIaoOCyl": {"from":[],"to":[{"key":"MoveVariant","choices":"terrain","damageBase":10}]},
    // Titanic Slam
    "w3Z8v04DyDaJQvrZ": {"from":[],"to":[{"key":"ApplyEffect","predicate":[],"affects":"target","selectors":["{item|id}-damage-received"],"uuid":"Compendium.pe.effects.Item.I2nVAxBFKDMe8EQt","even":true}]},
    // Tonnerre
    "y9WyqqBWO4tAaX8G": {"from":[{"key":"ApplyEffect","predicate":{"not":"target:types:electric"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.bzZaLfYxVyKbJOCo","range":"90","value":"","affects":"target"}],"to":[{"key":"ApplyEffect","predicate":{"not":"target:types:electric"},"selectors":"{item|id}-damage-received","uuid":"Compendium.pe.effects.Item.bzZaLfYxVyKbJOCo","range":"90","value":"","affects":"target"},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.v3QyNdZYDVwlG2tY"}]},
    // Tornade
    "XFAP16yE2fKZRExS": {"from":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:cible-en-l-air","toggleable":true,"label":"BDD 8 (au lieu de 4) — la cible est dans les airs suite à Rebond, Vol ou Chute Libre (la Portée est ignorée)"},{"key":"FlatModifier","slug":"bdd-tornade","label":"BDD 8","predicate":["move:bdd:cible-en-l-air"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":4}],"to":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:cible-en-l-air","toggleable":true,"label":"BDD 8 (au lieu de 4) — la cible est dans les airs suite à Rebond, Vol ou Chute Libre (la Portée est ignorée)"},{"key":"FlatModifier","slug":"bdd-tornade","label":"BDD 8","predicate":["move:bdd:cible-en-l-air"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":4},{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.St6x6ofobU8ztcts"}]},
    // Toxic Spikes
    "LyEh7DPaMxvOwU3G": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"toxic-spikes","hazardCount":8}]},
    // Trick-or-Treat
    "LXUWTUZBdaXZcckb": {"from":[],"to":[{"key":"MoveEffect","typeChange":"add","type":"Ghost","rounds":5}]},
    // Triplattaque
    "IWDclyABMiQ3puo0": {"from":[],"to":[{"key":"MoveEffect","status":"paralysis","range":80,"choice":"1d3","random":true},{"key":"MoveEffect","status":"burned","range":80,"choice":"1d3","random":true},{"key":"MoveEffect","status":"frozen","range":80,"choice":"1d3","random":true}]},
    // Twinkle Tackle
    "250CTkT6aRXGKT3x": {"from":[],"to":[{"key":"MoveVariant","choices":"category","label":"Physique ou Spéciale ?"}]},
    // Vague Psy
    "0tSaC3HxBUs2yleI": {"from":[],"to":[{"key":"MoveEffect","hp":"-@user.level/2","hpUnit":"flat","choice":"1d4","random":true},{"key":"MoveEffect","hp":"-@user.level","hpUnit":"flat","choice":"1d4","random":true},{"key":"MoveEffect","hp":"-@user.level*1.5","hpUnit":"flat","choice":"1d4","random":true},{"key":"MoveEffect","hp":"-@user.level*2","hpUnit":"flat","choice":"1d4","random":true}]},
    // Voile Aurore
    "C70wtWRmVuXR7SGi": {"from":[],"to":[{"key":"MoveEffect","on":"use","affects":"user","hazard":"aurora-veil"}]},
    // Vol Magnétik
    "N0EkteKIFV2WtAJ6": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.O00WEaCeKskK8vY4"}]},
    // Vole-Vie
    "zEIiTcsXhPE8v0fF": {"from":[],"to":[{"key":"MoveEffect","hp":50,"affects":"user","hpUnit":"damage"}]},
    // Volt Assaut
    "V1pFpn9cllBu4PPe": {"from":[],"to":[{"key":"MoveEffect","hp":-50,"on":"miss","affects":"user"}]},
    // Wake-Up Slap
    "i8Tk10Ud6ybLXxzE": {"from":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:cible-endormie","toggleable":true,"label":"BDD 10 (au lieu de 5) — la cible est Endormie (le Sommeil est guéri)"},{"key":"FlatModifier","slug":"bdd-wake-up-slap","label":"BDD 10","predicate":["move:bdd:cible-endormie"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":5}],"to":[{"key":"RollOption","domain":"{item|id}-attack","option":"move:bdd:cible-endormie","toggleable":true,"label":"BDD 10 (au lieu de 5) — la cible est Endormie (le Sommeil est guéri)"},{"key":"FlatModifier","slug":"bdd-wake-up-slap","label":"BDD 10","predicate":["move:bdd:cible-endormie"],"hideIfDisabled":false,"selectors":["{item|id}-damage-base"],"value":5},{"key":"MoveEffect","cure":["sleep","bad-sleep"]}]},
    // Water Sport
    "aQC3OZK3LUV4UHj2": {"from":[],"to":[{"key":"GrantItem","predicate":[],"allowDuplicate":false,"uuid":"Compendium.pe.capabilities.Item.ut911FJQTWb21u98"}]},
    // Water Spout
    "Nwh51csVMKXOHWDp": {"from":[],"to":[{"key":"MoveDamageBase","value":"15-floor(@user.hpLostPercent/10)"}]},
    // Wave Crash
    "XNmCCgclMJf0MP6C": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Weather Ball
    "rBIPrDXPi37mBqNZ": {"from":[],"to":[{"key":"MoveVariant","choices":"weather","damageBase":10}]},
    // Weather Ball [Weather Playtest]
    "GWZv0em5fcIPGnFo": {"from":[],"to":[{"key":"MoveVariant","choices":"weather","damageBase":10}]},
    // Wish
    "IhG2cFq2x7jzUzg8": {"from":[],"to":[{"key":"MoveEffect","note":"À la fin du prochain tour du lanceur : la cible récupère la moitié de ses PV maximum."}]},
    // Wood Hammer
    "EOjVWwZLa33n8M7P": {"from":[],"to":[{"key":"MoveEffect","hp":"-@damage/3","affects":"user","hpUnit":"flat"}]},
    // Wounding Strike
    "z4bTS82jAsTCqkaa": {"from":[],"to":[{"key":"MoveEffect","hp":-1,"hpUnit":"tick"}]}
};

const POWERFUL_130 = new Set(["0O8zxiWRIe44KHHU","0aRQSkvDsrJ7ZUhx","1f7iykGwU9JOvTkq","250CTkT6aRXGKT3x","2fiXsBEXygM2MBgd","3qEqW2jYsPsa1THx","6qLthk5e2QnHsMe3","8xkHkvTOHByyVMoq","9x1hzghzTKAt0ycE","CESTVeH4FVTwR18e","D74cXkXg5Ly3Bl4g","FVlzfGTSiEYxEXY9","Ffhgw9zm0AXHVFRF","G4qhZQPeTbsEKn1C","GqkPwf1nlRMfhrZE","JJzbmEnsVa1QCx5V","JfUfttZb9KAdmkZY","M9ta8DsMH0IAjxRk","Mmjh1FNVMsGEYklr","MzIkDdU7OvL0zkBW","Nwh51csVMKXOHWDp","O1N84KWpeTxC81YS","PLwhQcxjLHm9O0YV","PiruGcShVrqS0l9V","QFCfi7J86ldekgUT","QxP7ejwImsiqGXme","RsodOe0rHPu1aOd3","SBm1au1eqbK5aDVO","TH0lONdwoX3AjbPB","WGOQso4iji1XKrdK","WV86ctKatPhQpZC3","XUMiKMGq7ROjfe9T","XeMv97S7o4kIdMKw","Z9tjXj4nBSUehY0J","bEO0La8wKHT6Nt2c","cEEVOPzzB7jyHlya","cfEVhUqlfUCCL4FF","dwh3b1xgiSd2QRLe","gjJCmUqOke3rU4WR","gzoemLPnSliRsEyv","haIRDpNzPyONEstL","hkz8RFVaUpDgYUKX","hwvJGhwdnp1n7VAE","ipcKQa1ol92iECrl","k2JKIlehFnlz2KvA","kUP8Q61AlJVMSbMb","kk0YB27tlJxekFNQ","o6wife5VrFBFZDkn","ofec7MWJjs5NFO9o","qNmmSuKBaM0usZkQ","qdo0BjH3z24bbnKM","uCkpzq8pkcnUVBeh","uJIYs5b22o0rRX9s","uZ5eUCeStPObSEHj","vGQ16mBHjuJiompG","wF9xz2PwFD77E3Fb","wOCEsETMOUitqMNf","x0MXMVhMcbU8zleX","x2qjM7e0qtI08oBl","xxw40XjWMrg39lKY","zLwlE7U1UbssTSB6","D6jojqxcGzhoRDwL","m80zf52EmYp0WEOC","JwDy34HQ8GT4v6Jv","qBx7hfgNxa55uMyV","RDteTTNujio7TElh","yBiXctDzQ9ow8XoT","IbKyDUryL5UWLcnw","wwUrPk5W3ZGe7fYX","J0itKLIHQ7eQS3Sq","RE6Fu03o8ELfT9pv","0xFs5tc0oREcNvmJ","Vx1ITZlcgoJD2IUM","Mx6n0bjtLQXq1QVa","KQPkuhqygFNFZAZg","IeLVMhoSWyAuznBv","rp4bkyPC1p1PILp4","L0bIqzozC7ec4O3T","ZoXpw5toedUO5wDe","5vCVNAK7CmGTCrIb","Vtvj9SpaCa6X7NYK"]);

const MODERATE_130 = new Set(["AKWt1RNha1S9DMW9","Rj7PzPVf9YeEn5mG","JDjCQjZqillO4alH","VsFJounIwoSOu8g4","gcoAHdQBZ3kEoZxA","9TD6e8JoZBjIuuAP","iXFRlGUw8hfFQSlm","CO3NXf29h9urtwId","8hX7yFGNCKaxddCf","JtVhKjrnr8wc4BAH","rbt17HN0D19aABeC","rfFmMC7BlgtCXFQX","Htb3LXoNd24yFNEG","8zsezmtkgLoLe6XJ","O8DwOJXqhrynxm8B","MiqLyoLfAGa8keCu","iylIoOIXVFmmRCUR","MVQIN27r61bxzB7J","GHnd27QJNXmIXfmx","kyClgL4mFoL9WQQJ","eQqKpKRD5wG1Hg7d","5tMneV1YLxv83bsb","afht6yqPDHp1VwS7","ZrdXA6xJsioGzhbB","Eq9EWGK88eM4HOh8","Vw24aXumiUVNg0CF","jA1lUJTWb7izUm2l","gYkmoTL90zOWT5lv","XwTXlIbjz8xOV9nS","nacJiSMtWKwGk9wf","UqFpnMAAoEOqvUDj","UcNQuMWgO1s8OxcP","yFPrElmyn059pWTH","wbvuoi8cQC5qvBJX","RKyKtJkj75j2CNJF","10jtgGNAt7D0TIg6","u4agkXP4M88Pd0SO","l11d9pMx6BuKFj6j","e2FzQAiHpLJio4Dm","pdMBizDfPChOyey6","hQyOSyGJR5T8HVBR","JrpSJ4e317k7LNbw","psMC6ud42v6sIi7K","o4Kb9IJL7ydqSXlq","8aqszN69WWvUfFrL","MHFAubnAook0gcH3","tQZ26ks3zliMsGTJ","OaCO337ux9X8zQ2s","YWFFDr5Ul470Pnyp","FLwCZdF58DeyPcpS","0NNdNCEiI7PSJsiN","kbFCQpaR2tvABKMa","PyKNQmVYYDDxeL5J","T4KEAGNoEIpiO0G5","1nn2idBRjplah2Ph","WZK129tnh7zkxtmi","Wl0TsRshICE0ZX9P","HJ9mlowj9RAtfbWf","0OG6qacE7JQqxM5a","ttL8PRerkMtAJOVR","VxO7N8CbFaW3889w","nqmef2okZR7dY0eY","SahvKAgxHSXkU2rv","lA7uzkBcGhFOexAT","QD9iT4AII5PpKxab","5ORKWU9EYYyzJOaH","Si0MaGpUCvDBY8Gd","MrGSomQEncQd3zt6","5h0l5eITZN4LdYqj","0O3ntZlEtOYU7vqT","MkQLfqYsti5jwzTm","e6iWUraE813j6eXu","J2l5Cmp9LEW7Jvgu","ptP5LFYkJR4BJHIu","vR404l0bXvL04MoT","uabUdNDKH4LCcTZI","Z0jlIyTMOL1QXcDb","1hV6Us5CKYvbuEjA","SJgQHdeEdZ98BPbU","Ggn3A6wfKZIGJF7C","ltI3ruaEiyhlwPjj","50Vtl0u0jPevwY4K","Y4ZEuPq2fnFkDFy7","9Ws1g1oYoEshnfDq","TN4Y0oZczDHYKE0l","Mh5MHyCuN80yItfC","wGfMIdaCB5sim3hx","jpJVJvoC0dJ3oWOy","zGKvNAhdvuPO5Bxo","SDPk5W5qpagi8HVC","7CkvaKCsI8Oyb3LO","ApKfORoWWQEaY45j","dVOBGUNJD3agvaPT","kBtOW4lhbgV3tltJ","3OX8RnzncrOWV3Xs","Zd5zIiSeQFZidPBO","v4bHO8kViuXeDQOu","hoz6ge2Cbtr6wwF1","ciP4rNtWicqWa4va","USJx4QKRdpmiRYKv","4a68jMGmkXi2pkfF","0KazDGc9T8CETH5f","VifDfSlrUGTQG0vg","UkCThqEzC82ABM7h","b1toUoLQY3BbeQJ5","tknAJB26ncveIhY7","HisedpFvMgmEqsbV","DWrxUarNJCkeZw9y","zwenT7DfRHUT4NYw","bQ9VP91WcvgiZi5g","KbOJDmhqPMfCTmGr","FWdcrF4mgW14bOCZ","FUT3S0b75wJUZQrh","5uY1ltFWijN07CKe","pWHQNlyG1FYQmAJP","praDjXaVyxB8GWrp","TjyskB7OEbBoJ819","dPI3rHeZ29iP10x9","TiIjSQqYprGxlHAZ","Zy5IjFmrIxowfntS","M9VSBteeyEya9Qcf","mX0YoybR67qpMmqo","ii13x169fQL7gbd6","tqoJF3EAgEEv3l1l","P9j8fKh5Jf9iJQYM","2J0IU5MKdpEwtTfM","NfkbqRNxk4ahWJ7L","syEhvBKtqQTBqyct","oH8xEfjYELofYjig","5vPZfwNkmM0eKO03","dhS1pflKLS0EdNWs","AVg7omn9VOzv0724","TFFIb8CygY9dB625","NAhc5NF7m0p5BPmP","5P4ZKecoBzCd8vh5","5uflMkbQzHKQDVBS","jAWzTcuVWv9j5jYE","24gRKtjHojSS9Vb0","Qo0TkA7ukQnbFNZP","7Gi57ZcOWjyjhU0A","8xkSvthWwdMwcPxt","BFGQXQGO2EeO8mpK","XQAbXq62SPrixIKK","Reejmjxb6kzYeqB9","PUR8PycHNB73yZHz","sEpnYIBn1Bkm9ZXd","ulXmidTSzjPqUrfI","5xTj8saDWmFXpW5d","fyPQ73PudZoy588D","qOem2TUbrvmdG1Fu","jvtENU2Q9nhemWwU","fQxEojo3sSwnLk1q","ghDIsYuAYNsFHXVa","Dr7Eh1TGQHwQcreV","8BihXjkV4RVUcbMf","hGvLkFzRbc1D0FX0","xhSwAd1ySjbUSnwe","CyMarrube3yoGcuy","kkib04B5KkMnRQ2I","x6Pk6ClFw3trGL9a","JrbJIPPdAPE52yp2","xvlIeKiRq4xU64Xz","vg4sghb5ZX1spGho","VZYf1f6nsz9bp7vw","qQGrbuuO6EcG6b7c","WpFzl62EYkpKipF5","gOhBiJMpOl84MLaX","HhQrSZjCBL95D1zV","SCpGuDX62ib2szJ4","idhhi7YJRDHnUUMR","eVSyXXrYk7ylFc13","jZzomtDAHtgzeeSV","GPc4UqyAsng4fPup","9svLFVhuPrSbsm6v","99QTjxycWPkoSfze","zOAPdGCe4w5WOVs9","gjrrxDeAFMHxQZVd","riD6q0hp8eSn1vpn","xkb0LIHiVO23Vo1a","l7sqm6Fyaz6kQL9A","xeRUT74SummIAXGa","xEwozu4vSNVgqbUm","3MnTvYAhInGZLcdW","jCVlfn6pzYD6nwft","MCkyD9TZiuA8COWq","6jV9ok7Eu1CSbXSc","9zRZCZ8Y0hF61lBO","tznEQ6f9wvEo7To4","sv18it1VOb2zM9Gd","uomsKYZy3Di509MG","KkMY9ELz4sIimIQB","xAO18rDS7MeuEeKh","ImFfaRbYkW1fzPPL","2Bldc8dEEOuOSx39","VtkRa05N67wR9RcG","flHTqqQtYzPLBLBg","3ihCEnOGHoXbo2KL","a71ua5UPPcL0IxqO","d4ZmIYX6ghY0hw7p","QhQ2vUo3KMKo4Xou","wXrNC5y4FKgjFtaB","HmIauAep0pKBGFRh","aQLA74FNgeVFu8Ss","w5E02WXdvxiY8n0Z","DfuvLNHQ0TBVgPN4","16Ij0HJODJxOy5j9","RjTMjxxZSdIu2xZL","f25cGYvLApdYt14w","eKo8Aq43yTIs1tus","TtrhVmmDSS0n1gBJ","a9o7skroYTYFt9iG","qFkD5vP06XSTPXlE","ZcQjAMnTIghXQQhs","he3zMuY5vSKBHKHu","Y3Ufl4BicEz44u1y","QDqTpQ7sJUvhU2v4","E01AjSiCCXvDiF7E","mmHmqBA6DzYVQFEN","7yPoxV2lxMTmMTOi","FewUYoJG43VJnop2","eP5v3fyYhEOi26WC","JV9D80kHWzifgoYH","fDDIS07qJXgFPE5b","96hh0cC9KDQtI4fB","jP4gj54mNm9WVCYn","YKgO82Ma9kKBf4xk","IH2EuCM09nw3lOgQ","R1tNx6aQIbM2JIcc","Hu61b2V3edzwrS1L","SXVDSmWKepBpozoZ","TA3fevwvHn8PJHEI","CQtEgSitXIFDpydm","HU7NSy5rYDet6DbI","6Q0qjfHVNHd5fsec","WRDNnocUmynpRpWb","PknKW5nUQbRJBlVc","jNdCqEwVCrCSEMms","eDoJBVQq7jDkuMp7","ckL9G6vvS6TUl57i","BJryBS0hPxa6S1KU","cKkSs0BvqnUJ4vzr","AZn05DqBo1RGVRLH","CUS4UlnoCViCaCrC","Ve4MO9HsuNxxxzGB","U4k8K0UKqSd1uLoS","rOxI8cNml842uFjZ","K3PXmG9E0s7QEUQ2","nM8DQhM6b8g5KZyy","W5eKIhrFzvY3Bzpy","tAlvJ3LBduqijkxO","sMByqeVz0Wq8Ybby","6kuhizFCS1FujdDi","tkATQl42vxqWDfjd","B2GvG1iCkwKFX02n","5gupaxiaNLdan8R5","dmfUspd2RR1hlXmU","0VoXwBIlwFSQ1rke","4gPfx0ONfNK8vio2","NDaELrAqYhhYIDtR","KKp8I0lAvcducPAc","xMOOlL7KzX5TSnTP","mZiBrLEtR00cLTdz","SFmZhpOIMDavCi6D","2uQV2AXsAUnaxbDO","RbIABSiokmIkoD4u","yGs5kulOeY5C5uu3","0yM7ifPQjjRaRdp8","ovU9oEmssG7T9Hrr","nU18EwUPSjDox8uj","E3Jdwz4WSSCKKkFB","Hh2NMG3rG9cpzb9H","4mewzSlEJPzBUX9b","PbgJk2qb0fzY4qKE","nB5iu7C9PavX9YYR","RcBZ1aZTOfSP0JrD","aqU3vvqPB8t4NZzu","5U5f7Ub6vnUdCfM0","OQ5JZ41HeWLpNoqZ","gU1Qn1NIwnV04RGs","4KcSs4BEvepNp3cQ","ix0PLvXFW4kkaQAw","2HGj8woIybpHY9KS","o1lyzqVWmCiSsRXY","JSbbKmhfOzzjwdyj","mGvVlposKAYCa15m","IWQXKwgnyM2CvDLV","h8rKTdyX40ohQV6O","eNX5pFoS6PYxoqwx","8oVeT8puYM1HjI8Y","Gzp2WLwXl00fkJ2a","k3uDmc898TaGdfVD","Ai0DM84NX7bdrTgQ","aGcacZEU3SucYgv8","k7q1OgtEQ8jnd8eH","s7PxDFwc4DrmDPzt","1Sk8xyD2S2J6qU1K","XkiKEwN1gZtlAkUi","ltef9Qa7iTb0LMow","WBkN88g7D8ruzV02","05PWG4kpSeiqoUrT","Y9kza1lZG5mAXTnV","jn8ej4sQ6o2PuUJx","uX0GA4opzRCtDQVY","c68ct6JUUpPfIe1J","Vv8V3iJ9RoQp5P8D","GSHZw2lYnynGILPU","y6M9QbXfZQV59puS","XbAfCHhH425Ldmj4","QyDgi8hL1jQLLhld","WASECIZzJLankKuj","Nl3hCORiNWXK9vsa","ExzI2o7g63xo7YG0","75kCfu3UnC1f5zqw","2XJtgNQPO9Wuxuoh","9ZewRKnuLutZ4Lz1","zc3aE8c8EAxTy6MD","eTDv4TBYegi7PS0m","HZHpmphNOrYRrMYE","Fj51vpqZ2fvCgXCa","ZMPoHeLxkgIUjziy","DOrhmlX22haR7Y7u","z44FQ7lMRVbMetkx","SD0qLIqjSL6RnNXT","SJRCEAMVN5IZXu0P","VgjZgAd4U0AqMrMU","sDwWMgFmtMfgXLY2","QA4oQxwL8pSSKFOs","XteYd5rxLc3PYt9N","3UQ4JHBBipOJg72d","UuIiRIuykuszwDPE","oRu76Vk1LfE93pky","COoxWe9Dls2woRk8","LNlAPMknE7U2wmsH","PFaCa35ZgPNe15DY","36JcaQELHJA79xnT","ex74EBhS1mJeFGhG","ipZPqONhX7WsWJ5U","uGIN68MryZnqXa5w","nCusDz6ql9O2Ypnf","I0Cy1NP2brM1jq1h","SUduMarNZi7p42fG","PljheBBLgIqBu5GY","IiLJ3J3xpWhhTqvw","xnllnYlK5CBzHzne","OI05tbugvNMMOqmc","9m8HrDwvIQ4zwsUW","Ys1GdaKIZDiaptNB","bgR7YRdzdw8V1O3r","bbiKid8ilOtFMytb","kVi9L3pHt4UQIo1F","trOCAfV84TLLTKk0","Qf0AYdgiA57EEU8j","DzoN1H03GubTYjil","BA3VBZIXucsP3fWz","BGWnbEiXRNuFYyfE","Zi3FxQffHkS00SRL","X5S085dhT6JG9Top","CVRqOpSE59rAnGfA","wXMLKSFvWlsa0ee6","9hLYoVcrTZHP4lg4","sP4zLbwVgUQyO2Sp","iDU9PlwwAAvjKC9n","Zl9s4r9bKURTf07l","3U2zGFwFkqRHlIMq","YyHGCfDVQQkCkOc4","0wyKb3JsjxCnVsr6","m01FTVITfrqlu0Kn","LkCwkULZcx0mlqUU","WbalFtt8gIJ4VTUq","xe1I5wGhlScXmUBj","rwXswCVSP0XtQtHh","jwGAWj2BOOFkAqIi","6ePYnDDvYpss2MsY","IqR2d6OPYZMNbYYl","iRpfWZ1PSCAeyUEX","dOMKjZx7flfPZTtV","PdslVg2qIvDMDHiA","T71RAH7D2ADEUgxH","9PQ41gdKy0K1L5mS","926T6mncd7CobCCr","eqsS14Ecq34nTPWc","GVdOLqamIf4d7wJU","PkhnU7cr4Haje4qQ","7fVJ6KLNykzqA1df","tfZD8XbANRwj7C1a","RHHzGti3bNC3MWkt","5pVp9wglOVM5MJeS","NLCTGbgK8mCz5aLT","XgxGTtt48X4toFLC","Rgd3Ev4mWj8aldu1","czDZWjn9TbP9ON4q","j3NvP98T5m1H1Idv","L6TxOTYUsmTpkdKn","8hMva80gwctuZnE3","onbr46Kf7mltjMwd","BIdwO5yAVOtUTCaD","gveuFziR9VC8Q87S","P99tI6s2dNCFL4Wt","KpVwW9htBLemeOUW","jr7FHDZDVD4H4N5c","JLdFWKl3pC3wVfrY","qr4KlUjcvrFdScPt","kryclDHj7FOE85eg","lIwYU1hqCPrX5zoL","ycYkRXu14KK2j9rZ","WN08rcgudDgS0Fu7","RgdTyKyjjMdmsTMx","QtvLr7C9RiIVz5o7","KLTcW9sSt6sRJI8F","z9KZRkNMZZAJEkLS","atMYeO9JzM3FPlJl","rZUDHS6ffbvoI6CR","93Zra7DLGvRlWAcH","1SJZml5MCrjmus1h","9PVNtUbbwbRhZimy","StGpIzCBfyxbhlSv","1Zrse7wrjRftpdXD","XfPtBwobmeMurred","817YdC7ovZFvInKk","NXbEuTNQS7Seiump","aqU03tOptOvDYhO8","MLCGs5okqB4BLJKc","WzjeNw4nWJnWmSQr","hhrt3v2JFeROi3w8","AYggFhLYarFO50eX","1Hbxuturhuv6k2wH","gBjvziKyEyb7Jsnd","LkpfF5gcUddBm8CS","Vu2T2DcvHQddnTvN","QMaJ91E3XBatUcV9","69HtQAbcRz0e1Tbv","PLqSrKOBY11DlwE2","BAmSs75wp3OsvF8d","qBTkrmyYzB0z6MVB","rDlHKWGG9k3AxIlP","updKSTwGuQaZfbTk","NLvAbMYzgghJqrEt","L3CLHVqdWQbUBvod","EigCDhohqYBr9X4G","rkPaIX8nSuJmwQiC","jzkJl5WWIowPQs2b","WRDjP0nlxlzd20a5","TeL0p7BkR386XexV","jh2qDsk9mirEzqvu","UzDGLo90JhAFm4Ql","0cYJPqDz5G2q3oLW","9hmezFkIqkSZCqd3","TD0L4L2JEH8VpTFW","i3pBrEvJz6tycWOT","Q4vyTj8ohPd0IVak","sC2mOn3R3z1jVlvo","AJpdSoGxPuzcfCqg","MwYnjuNCXSrSVPV7","Pc0fIapOkBRR4J8L","XjxlA3XnsIEo5J8y","auckyPDvFlAeuhKr","tDMkTUqGOU9Lxcw7","8frJ1rnKqBmGvKC0","sMsXqrBHIIsjAyh0","gj6as9GvkRfrEoWI","rlwUWKRTSzWzLfuk","JEquTUzbVYPNvhNp","reV2bQhOVinmpzub","QSdcq7oLI22cO3NI","XKnzCG5ZGzGWMl5n","uLFmfSs27DM8PrMj","NyWuI63z9ECPszTk","Vj2gQXAHg94lFdNb","wu7OGk2EIAcelhMU","RaybG8UnxeR5oI9W","zQDRgnFwCOuGBf1r","NOJaY2kH3aQcaexD","vIUPVX3M1r2jsyKN","rYLmG0KWrwYOCkmR","DzD1pun72sIQFQle","l3fZ1TXCa2n7U0Fl","MayZhpGvJzcbv8BT","7iC45AoAhQraFlUM","IzqVQrIRTAEsGuaH","VCxGumWgpdoxEx9T","lZlIuEyXp4Xt2It8","JOu7BVqN29cQ2lj6","0gi5EtY9Gq2yZ4eY","EA2vavVCPlHFLvwf","4Ph5FUIidlcv8CNI","AJTIueQXgC9l1plL","md1c7GNgdwPlyKQL","GFnHPgKrM7fZd7LX","Y4a0mYc5kRDAzG1Y","vjimrQDBH5muYXmT","ogm2T1VniTYBKa6h","hw2Ri0Ux2mcGWtx6","4zyVHZ1t6PJsYzGX","l4TzdGjtPZHycF5b","supS2UO9UHy5af12","6tEUiL2W8EBFwkEU","fCWLpvekbsjaPVHA","KxESZdXMeAyuAEqW","94z8W0FoKrzOGZFS","zDwVpqzROx6ATlaW","DY0SA9QSJAv6LfXa","xIqfPGAh5sFKgaoE","ojNxYIjlp1kj77Xq","dfossE0l2c5ncR5O","1zqnnv3jjmSyC8hn","mw0PcwRSYEbxYyWs","IMGBHyWLtSo8MbTl","eCOJtyZUqhNjsilK","3OlN4vy8m6QbHNYo","JnXFFcatZKsX67bc","cpRMxzdrs7dfFuC4","R099eAx5wWZUmY98","EIPvcavZN9cZIXET","1C4eSkywCcdopGkD","XRaJTUW1lkWPDfk3","bpb9SFiI7s9wqGyb","MTBLJx5OwpfGk4xx","EKPEh70ChRB9xoJr","P5vnPuSAjEqGKcHK","EDjggvb2syCwBlkq","Z38TtI0Rkj5fIHLD","OijK9459N1YEnF1Y","srUwReOeuVGAPTa5","aNbWAqeHuGh8H7fN","Jr3ejdYJ7HorLE3M","cK0zGcRAhb26xJor","P0VBbEO76A1KyQIM","eRjK7eB733bE0D8o","w0lctNQkFwoMHqE1","ZfiKeomwzV8LtjDx","eWzbtm5EjwcP1GoO","ekstCWqmGpJSMLj1","Cq0mrPaCiZXbs9Jk","AvGyaqir7qFsEzxk","ciR11ELc7B3ulJzA","TYpDbl848dGUkN3q","SLG74AL41rgCYYrw","nzhedIfXpsZWaEx9","RRgY3N3vFTIbzl53","cDe2PIlHkOV2msto","GgdkAr3gDO6snP7r","SSbH74xRRLbvnzVT","Bj83ViTwIr0TcaX6","OZa6wl7gq1jn3B15","MxvAaajIJfmjUoBB","LJY3bneMpXtKoDAj","gL2f9k8qYJ1OwiZO","RyKdS3yRZjvCBXPz","Nu3QmPfiZVzOccNU","A5c6FxBGE2Fl83U8","GREJ4tNJ9P0BMBOx","S0yow0ihIKbTGITY","pRAzp014mfFqRvKP","b18uGrjFdKGy0rBU","66w0oT6I80QzeAMr","e9pOqNfeSdM2vq3w","J9Ov9mNZIFoUXm4m","tE474QZHhRRPSVzO","7SYAGpMVlguoEJvs","SfzNA4iRWJQ71BjE","yeRjo1RIjnffo0S4","jA1l4Xpq1umEZFRW","pT1I4vwhSiqnVRkr","D0tXkhLcNUFsZOmU","Ct5RNVHWvEpGXEWw","jNuZznhN6F3R36Me","JzWsfd5BLhosTavI","TF2YIHXE7NHYPU6J","EklvvYXb00hwyeBg","TXPzXlSA5R7gCowi","0YcLWdTRlotpUzIL","D6nEygRIeiUOgUDJ","g19b3alAuzMQr7Qs","fUY9fUSAbgOTpguD","uF49jhhVShDMn08M","dwcRQgIBszpHjNpE","ShchrVmRnyokSkTh","cQjFQ21hgYxXU7Zy","5NnEEmuRDHEQTh0p","RSFAIi0CEhp3E1Gd","au5PFBJ4h8dgnxIS","pm2EKE895nk1HcXR","XkVx9ch1TmBWwuwP","UrSzOSXlBYKS4JvG","xSWKEGt7GbGNhXw8","CZujTEpGpPnTGGB0","45lX3Vb7f1M9YFVv","hxl2mc7IwXPK406t","B6mHk3zIO3QaXnIQ","8CzBLFkR7UhxIyQL","YG7EABDKQsFjDi8E","PAuP48f24pXrdEft","bi7Pd6lYoP6ljid7","jVruXIDWy3HEHAeA","Su5ZgZzuuBOI6fdE","Oa9NuYFi7yvPQTIO","kLwGOMnWIIl2m3sU","91mEAdUJ7mTg3DbM","fE2BuVxFLhYDbTn1","WXdKidOLwfglEIlU","jXOwE56CAc39Jpns","icYBiEuZggmnJLLR","HntaLEeXdULHpp0s","ATJpMEUabQZCEuT4","MBWpjN2bupSivpwY","p6CRDPigogK2oTbl","lx8DEbOppTy2HjvH","KuuADP61vcdSyzCu","MqM7Nbx742AK03FU","lZncFDpFHPDhMTxU","kFK0vtRS040iobgB","Tu8Tv8LPjtKM2Pa2","9LwNf8VRXrnRiPeo","i4oD9kuEv0Gm9bZ8","gHx8ngB0kHNa2lp1","eyeldH7oFKRa16x3","tAwkVXNifJsZCmnC","qC7i5mXNw9MpjcQe","kgsiuqzUDijGz7Ki","MQBFwd6gyr0JtnVf","l2WtAD9EGWdIEWl0","BgnNtZpI9XfThqXv","zNrQceSpUoEV62cU","z3qJIXk0WLYv9NqA","IrfEKVczeuebISxf","K67dXQdgED0HJTut","Gma6FE34GAXWT2Ib","5ArMjuhjw1Qb16M4","He1H4l9py8OcGKHs","poVnWBHFe31qUGFk","v7BArKd17sdkD59s","YiE3sLyJq5uzNYtM","Hm5nTF5Wh5UusvYM","nYUO0fGbafZXaetx","sjlli6A6inP600kw","QGRRWu7evV8MKgs4","tdurlCSyOvjVvTa1","xwJMUiNv3k0k9VK6","TPm4Ml8gUM4sjXL6","pRxBTVSGS7ScdK5s","kevVZHxeMlUqh462","3G8tpwgeJfLQsahv","mpkmrpz4PBMSBqB1","oKd3bholSLtezIEv","JQFgidSPuxAaZ0vJ","Vbx41b1x1ClrU2pj","W3CQUsjZCf2VJUCz","e4wLCbrGwnAJvOAA","4W8tzNRKdmn0WRYd","rmDcfFfrdq5PgwF9","cXaWG3Kfq71fcCn0","wzhf7DsPhu0IdowN","slDLn3tC9ILVyk3r","BpHAxmJq1S9MPFU5","5gWOPh2ijVumjqwz","njDhrwdkaxptmo9D","wlsVm3f8L7L7r3jV","gLD8GNJRmi3Jl2Hb","FBj8VAFE3YZoI8C1","PVOl5xnPtVbzUzVm","K2kcehSVAIbGZVIA","AXMNhbrXPIaoOCyl","PCE42hdFSB3on0bl","BGJbdXIYaUJJwOQN","cu9K3c625G2F54lh","4VBBxRVw5yJzsBk5","RyebZTW69jp0f01K","lh8CZDIXVYVWsbCF","Oh3NlhcWgDibILBW","UOsuf5ghsT3KXdn2","41lgi7iBh3mZMMTl","boQOI9aOwxp02KCo","w3Z8v04DyDaJQvrZ","dM7JNhVHOmnTxRhy","y9WyqqBWO4tAaX8G","0PpWmgghtxEiqUMH","ZptlbhF8Dnr6IyeX","XFAP16yE2fKZRExS","ErmSboSh9ei5u5QQ","dvjTasujiwEqMKec","avOW8t5qubeyPB2p","wYz4RubDs84tDVul","sm3q5D8SkQcEmiGB","2sgLgahHycXD5OuT","IWDclyABMiQ3puo0","0aTjK9XQlBWmqI3C","01QnwPWHk19nC3bz","LLnJxaSmmkCeGehZ","87puwvWzfGqdOQVN","ZYZi6WH7wj2J7A8v","RsvemgWnlsj5aa5k","Ad8f7gyjwE4CR0GJ","FVUA7xZWQAvmptA2","CCtm8sYMR7X45ZwK","Taiu7gMLWELeO6sN","SU7t0kTAUe6uRJin","4SK37Ub6d9G8jOaJ","P6WwfKrGPuSohaOH","F7i367RnLJX2gLg9","f6wiL5OLPxVtLVWi","DKcoWwUTCJWg58nw","NNIBGqOXtXQDkeky","oVue0OGsxZn0kQGX","zEIiTcsXhPE8v0fF","V1pFpn9cllBu4PPe","boccrzblizG2umRp","i8Tk10Ud6ybLXxzE","zjjjbXngyTojbhyn","9TnRLGZ6WIGqIeQ4","VlGLW0xCIEm8NPaF","72Gli6hv7dk4QRdN","XNmCCgclMJf0MP6C","qSWSfpyHLvBTCz94","rBIPrDXPi37mBqNZ","LXy6yDEKAAhhev26","lyszFXxD4zf6N8Rt","89tUOnXeXFTuetRH","M7Y3mAIl53g31d2M","Jlsx5Vx5w1ecR6oE","pXXKfJdBLX6t8EcN","QwCbbOPgTSiKG4qV","hgOWslluXDR5xhHq","diKkF3rQBbA12Rl1","7V90U0g5tsj4Wb1g","GWZv0em5fcIPGnFo","A1JQ5m8AfYagGXzv","DUWjQv05jUb2p6gj","jsNy2tCM6ZSqjH6D","fSw9Z1021LEkeilv","K0FacvVgLhcFubUs","kdkh4n6TWXFCaL9I","EOjVWwZLa33n8M7P","z4bTS82jAsTCqkaa","oxBlIL3xxTpZFy8u","0LrDQ92MC4CID0a8","Y5lqfbjthxVjnZB1","bbYMsmddMV20isEx"]);

export { RULES_130, POWERFUL_130, MODERATE_130 };
