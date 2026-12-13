/** Generated with the lot pe-initiative: compendium id -> what changed. */
const TURN_ORDER_125 = {
    "CdFsUXWLeP4uOL7R": {
        "effect": {
            "from": "In a round’s queue, a Pokémon with Stall is always last. If a Pokémon goes to the end of the queue, the Pokémon with Stall is still the last to move. The user’s actions taken on their Initiative Count (not Priority or Interrupt) cannot be Interrupted.",
            "to": "<p>Vous jouez toujours en dernier dans la manche, même derrière un combattant envoyé en fin de file, et quels que soient les effets qui vous déplacent (Distorsion et Après Vous compris).</p><p>Vos actions prises à votre tour (hors Priorité et Interruption) ne peuvent pas être interrompues.</p>"
        }
    },
    "vNiEP8rYfaNJ1rYF": {
        "effect": {
            "from": "In a round’s queue, a Pokémon with Mycelium Might must act last if it wishes to use a Status Move. If a Pokémon goes to the end of the queue, the Pokémon with Mycelium Might is still the last to move. The user’s status moves used on their Initiative Count (not Priority or Interrupt) cannot be Interrupted, Intercepted, and will affect the target regardless of ability.",
            "to": "<p>Pour utiliser une Capacité de Statut, vous devez jouer en dernier dans la manche : utilisez ce Talent avant la fin de votre tour. Il vaut jusqu'à la fin de la manche.</p><p>Vos Capacités de Statut utilisées à votre tour (hors Priorité et Interruption) ne peuvent être ni interrompues ni interceptées, et affectent la cible quel que soit son Talent.</p>"
        },
        "turnAction": "round-last"
    },
    "PBD9xVRQv7z5DAts": {
        "effect": {
            "from": "<b>Trigger</b>: A Round begins\n<b>Effect</b>: The user may take their turn at the top of the round. Priority, Interrupt, or Reaction Moves or Abilities cannot be declared in response to the user’s turn\n<b>Bonus</b>: The user’s Overland capability is increased by +2.",
            "to": "<p><strong>Déclencheur :</strong> une manche commence.</p><p><strong>Effet :</strong> vous pouvez jouer en premier dans cette manche, tant qu'aucun combattant n'a terminé son tour. Aucune Capacité ni aucun Talent de Priorité, d'Interruption ou de Réaction ne peut être déclaré en réponse à ce tour.</p><p><strong>Bonus :</strong> +2 à votre Aptitude Overland.</p>"
        },
        "turnAction": "round-first"
    },
    "UpQj3d2jpjtCDwfx": {
        "effect": {
            "from": "Trigger - A Round begins\nThe user may take their turn at the top of the round. Priority, Interrupt, or Reaction Moves or Abilities cannot be declared in response to the user’s turn. The user’s Sky capability is increased by +2",
            "to": "<p><strong>Déclencheur :</strong> une manche commence.</p><p><strong>Effet :</strong> vous pouvez jouer en premier dans cette manche, tant qu'aucun combattant n'a terminé son tour. Aucune Capacité ni aucun Talent de Priorité, d'Interruption ou de Réaction ne peut être déclaré en réponse à ce tour.</p><p><strong>Bonus :</strong> +2 à votre Aptitude Sky.</p>"
        },
        "turnAction": "round-first"
    },
    "Fde8lr6rqzojSY7D": {
        "effect": {
            "from": "Target - An Adjacent Foe\\nFor the rest of the Scene, the target's Initiative is lowered by 10 and it cannot use Priority Moves. Interrupt Moves may not be declared in response to the user's actions.",
            "to": "<p>Cible : un adversaire adjacent. Jusqu'à la fin de la scène, l'Initiative de la cible est réduite de 10 et elle ne peut pas utiliser de Capacités de Priorité. Aucune Capacité d'Interruption ne peut être déclarée en réponse à vos actions.</p>"
        },
        "turnAction": "effect-targets",
        "referenceEffect": "Compendium.pe.effects.Item.peInitDazzling01"
    },
    "kR8HfJPAQkQtVzxA": {
        "effect": {
            "from": "Trigger - The user would be Flinched\\nThe user’s Speed is raised by +1 Combat Stage. The user’s Initiative is increased by +5.",
            "to": "<p><strong>Déclencheur :</strong> vous allez subir un Flinch.</p><p><strong>Effet :</strong> +1 MdS en Vitesse et +5 en Initiative jusqu'à la fin du combat. Le +5 en Initiative ne se cumule pas.</p>"
        },
        "turnAction": "effect-self",
        "referenceEffect": "Compendium.pe.effects.Item.peInitSteadfast1"
    },
    "uM561WHxXwcdrMWl": {
        "effect": {
            "from": "L'utilisateur ne peut pas être Réprimé (à part par un Objet Choix), Effrayé, et son Initiative ne peut pas être baissée involontairement par le moindre effet. Défensif.",
            "to": "<p>Vous ne pouvez pas être Réprimé (à part par un Objet Choix) ni Effrayé, et votre Initiative ne peut pas être baissée involontairement par le moindre effet, Paralysie et échange d'Initiative défavorable compris. Défensif.</p>"
        }
    },
    "g00ozUCcRuCOuVUg": {
        "effect": {
            "from": "On Electric Terrain or while under half maximum Hit Points, the user’s Initiative is doubled. The user always counts as touching the ground for the purposes of Electric Terrain.",
            "to": "<p>Sur un Champ Électrifié ou sous 50 % de vos PV max, votre Initiative est doublée. Vous comptez toujours comme touchant le sol pour les effets du Champ Électrifié.</p>"
        },
        "rules": {
            "from": [],
            "to": [
                {
                    "key": "ActiveEffectLike",
                    "predicate": {
                        "not": "effect:electric-terrain"
                    },
                    "mode": "add",
                    "path": "system.modifiers.initiative.mod",
                    "phase": "afterDerived",
                    "value": {
                        "brackets": [
                            {
                                "start": 50,
                                "end": 100,
                                "value": 0
                            },
                            {
                                "start": -100,
                                "end": 49,
                                "value": "@actor.system.initiative.value"
                            }
                        ],
                        "field": "actor|system.health.percent"
                    },
                    "priority": null
                },
                {
                    "key": "FlatModifier",
                    "predicate": [
                        "effect:electric-terrain"
                    ],
                    "hideIfDisabled": false,
                    "selectors": "initiative",
                    "value": "@actor.system.initiative.value"
                }
            ]
        }
    },
    "LfQUndsQtprQgocE": {
        "effect": {
            "from": "The user gains a +5 Bonus to all Damage Rolls against targets with an initiative lower than itself that have not yet acted that round (having Ante’d up your Action via an Interrupt or similar on a previous round does not count as having acted that round).",
            "to": "<p>+5 à tous les jets de dégâts contre les cibles dont l'Initiative est inférieure à la vôtre et qui n'ont pas encore joué durant cette manche.</p><p>Avoir dépensé son action en avance (Interruption) à une manche précédente ne compte pas comme avoir joué.</p>"
        },
        "rules": {
            "from": [
                {
                    "key": "FlatModifier",
                    "predicate": [
                        "manual"
                    ],
                    "label": "Vanguard: Acting before target?",
                    "hideIfDisabled": false,
                    "selectors": "damage-roll",
                    "value": 5
                }
            ],
            "to": [
                {
                    "key": "FlatModifier",
                    "predicate": [
                        "target:initiative:lower-unacted"
                    ],
                    "label": "Vanguard",
                    "hideIfDisabled": false,
                    "selectors": "damage-roll",
                    "value": 5
                }
            ]
        }
    },
    "CTPJylo6as0PPQ2R": {
        "effect": {
            "from": "<p>Au début de votre tour, vous pouvez réaliser l'une des actions suivantes :</p><ul><li>Échanger votre initiative avec celle d'un autre Dresseur allié, avec son accord. Si vous déplacez ainsi votre propre initiative alors que c'est votre tour, celui-ci prend fin.</li><li>Échanger l'initiative de l'un de vos Pokémon avec celle d'un Pokémon allié, avec l'accord de ce Pokémon ou de son Dresseur.</li></ul><blockquote><p><em>Il est temps de changer de rythme, tu inverses les positions de chacun pour créer la meilleure harmonie possible.</em></p></blockquote>",
            "to": "<p>Au début de votre tour, vous pouvez réaliser l'une des actions suivantes :</p><ul><li>Échanger votre initiative avec celle d'un autre Dresseur allié, avec son accord. Si vous déplacez ainsi votre propre initiative alors que c'est votre tour, celui-ci prend fin.</li><li>Échanger l'initiative de l'un de vos Pokémon avec celle d'un Pokémon allié, avec l'accord de ce Pokémon ou de son Dresseur.</li></ul><p>L'échange dure jusqu'à la fin du combat ; un combattant qui a déjà joué durant la manche ne rejoue pas.</p><blockquote><p><em>Il est temps de changer de rythme, tu inverses les positions de chacun pour créer la meilleure harmonie possible.</em></p></blockquote>"
        }
    },
    "3qtWGQbViSwE7yuC": {
        "effect": {
            "from": "AC: (8 minus Tech Edu Rank, Min 2)\nRange: 8 meters\nEffect: Cause the target to become Slowed, and their Initiative is lowered by 5. On 18+, the target is also Stuck and Trapped.",
            "to": "AC: (8 minus Tech Edu Rank, Min 2)\nRange: 8 meters\nEffect: Cause the target to become Slowed, and their Initiative is lowered by 5. On 18+, the target is also Stuck and Trapped.\nL'Initiative reste réduite de 5 jusqu'à la fin du combat."
        },
        "referenceEffect": "Compendium.pe.effects.Item.peInitGlueCap001"
    },
    "NMifK3flozHvSJ3q": {
        "referenceEffect": "Compendium.pe.effects.Item.peInitSpritz0001"
    },
    "IFZGvIfd3Usmdktc": {
        "effect": {
            "from": "Low Blow - You and the target make Opposed Acrobatics Checks. If you win the target is Vulnerable and has their Initiative set to 0 until the end of your next turn.",
            "to": "<p>Coup bas : jet d'Acrobaties en opposition avec la cible. Si vous l'emportez, la cible est Vulnérable et son Initiative passe à 0 pour un tour : celui de cette manche si elle n'a pas encore joué, sinon celui de la manche suivante.</p>"
        },
        "turnAction": "low-blow"
    },
    "sUpu5RPeGLR5K7iU": {
        "effect": {
            "from": "Change the target's Initiative to 0 for the remainder of the round.",
            "to": "<p>L'Initiative de la cible passe à 0 jusqu'à la fin de la manche.</p><p>Sans effet sur une cible qui a déjà joué durant cette manche.</p>"
        },
        "turnAction": "quash"
    },
    "x8xJKEwM5Zp3jqGw": {
        "effect": {
            "from": "After You is a Rapid Action. The target takes their turn for the round immediately after the user finishes their turn, ignoring Initiative. After You may only affect a target that has not yet acted that round and can only affect willing targets.",
            "to": "<p>Action Rapide. La cible, qui doit être consentante, joue son tour de la manche immédiatement après la fin du vôtre, quelle que soit son Initiative. Si vous avez déjà joué durant cette manche, elle joue immédiatement après le combattant dont c'est le tour.</p><p>Ne peut viser qu'une cible qui n'a pas encore joué durant cette manche : sinon la Capacité est refusée et aucun usage n'est dépensé.</p>"
        },
        "turnAction": "after-you"
    },
    "2udtTSHQRCPTNMqG": {
        "effect": {
            "from": "The user and the target trade Initiative values.",
            "to": "<p>Vous et la cible échangez vos Initiatives jusqu'à la fin du combat.</p><p>Un combattant qui a déjà joué durant la manche ne rejoue pas.</p>"
        },
        "turnAction": "speed-swap"
    },
    "9GiBgLpKpwkvSkmg": {
        "effect": {
            "from": "<p>Au début de votre tour, échangez votre initiative avec celle d'un Dresseur allié consentant, ou celle de l'un de vos Pokémon avec celle d'un Pokémon allié (avec l'accord de ce Pokémon ou de son Dresseur). Si vous déplacez ainsi votre propre initiative alors que c'est votre tour, celui-ci prend fin. L'échange se fait à la main dans le suivi de combat.</p><p><em>Capacité du Trait @UUID[Compendium.pe.feats.Item.CTPJylo6as0PPQ2R]{Sous les feux des projecteurs}.</em></p>",
            "to": "<p>Au début de votre tour, échangez votre initiative avec celle d'un Dresseur allié consentant, ou celle de l'un de vos Pokémon avec celle d'un Pokémon allié (avec l'accord de ce Pokémon ou de son Dresseur). Si vous déplacez ainsi votre propre initiative alors que c'est votre tour, celui-ci prend fin. L'échange dure jusqu'à la fin du combat ; un combattant qui a déjà joué durant la manche ne rejoue pas.</p><p><em>Capacité du Trait @UUID[Compendium.pe.feats.Item.CTPJylo6as0PPQ2R]{Sous les feux des projecteurs}.</em></p>"
        },
        "turnAction": "spotlight"
    },
    "pdMBizDfPChOyey6": {
        "effect": {
            "from": "Bash! lowers the target's Initiative to 0 for 1 full round on 70+.",
            "to": "<p>Sur 70+, l'Initiative de la cible passe à 0 pour un tour : celui de cette manche si elle n'a pas encore joué, sinon celui de la manche suivante.</p>"
        },
        "turnAction": "zero-next",
        "turnThreshold": 70
    },
    "vINbKBHt2nQ7N37v": {
        "effect": {
            "from": "You may perform any of the Dirty Tricks listed below. You may use each trick only once each Scene per target.\n\n» Hinder: You and the target make Opposed Athletics Checks. If you win, the target is Slowed and takes a -2 penalty to all Skill Checks for one full round.\n» Blind: You and the target make Opposed Stealth Checks. If you win, the target is Blinded for one full round.\n» Low Blow: You and the target make Opposed Acrobatics Checks. If you win, the target is Vulnerable and has their Initiative set to 0 until the end of your next turn.",
            "to": "You may perform any of the Dirty Tricks listed below. You may use each trick only once each Scene per target.\n\n» Hinder: You and the target make Opposed Athletics Checks. If you win, the target is Slowed and takes a -2 penalty to all Skill Checks for one full round.\n» Blind: You and the target make Opposed Stealth Checks. If you win, the target is Blinded for one full round.\n» Coup bas (Low Blow) : jet d'Acrobaties en opposition. Si vous l'emportez, la cible est Vulnérable et son Initiative passe à 0 pour un tour : celui de cette manche si elle n'a pas encore joué, sinon celui de la manche suivante."
        },
        "turnAction": "low-blow"
    },
    "Uut6FpUzRObtZvBm": {
        "effect": {
            "from": "Starting at the beginning of the next round, for 5 rounds, the area is considered Rewinding. While Rewinding, Initiative is reversed, and participants instead go from lowest Initiative to highest.",
            "to": "<p>À partir du début de la manche suivante, et pendant 5 manches, la zone est sous Distorsion (Rewinding) : l'ordre d'Initiative est inversé et les combattants, Dresseurs compris, jouent de la plus basse Initiative à la plus haute.</p><p>Les placements « en premier », « en dernier » et « juste après » (Talents, Après Vous) ne sont pas inversés. Utilisée de nouveau, la Capacité relance les 5 manches.</p>"
        },
        "turnAction": "trick-room"
    },
    "1WQ6vh8cbOaUzhaf": {
        "effect": {
            "from": "For the remainder of the encounter, all allied trainers and Pokémon gain +5 to their Initiative. Multiple instances of Tailwind cannot stack. *Grants: Guster\n\nAlt: @UUID[Compendium.pe.effects.Item.9uDrqDIX9OxOn7th]",
            "to": "<p>Jusqu'à la fin du combat, tous les Dresseurs et Pokémon alliés gagnent +5 en Initiative. Vent Arrière ne se cumule pas.</p><p>Octroie : Guster.</p><p>Autre méthode (-5 aux adversaires) : @UUID[Compendium.pe.effects.Item.9uDrqDIX9OxOn7th]</p>"
        },
        "turnAction": "tailwind"
    },
    "DY0SA9QSJAv6LfXa": {
        "effect": {
            "from": "Inflige +10 dégâts contre les cibles ayant une initiative inférieure qui n'ont pas encore agi durant ce tour.",
            "to": "<p>Inflige +10 dégâts contre une cible dont l'Initiative est inférieure à la vôtre et qui n'a pas encore joué durant cette manche.</p>"
        },
        "rules": {
            "from": [],
            "to": [
                {
                    "key": "FlatModifier",
                    "predicate": [
                        "target:initiative:lower-unacted"
                    ],
                    "hideIfDisabled": false,
                    "selectors": "{item|id}-damage",
                    "value": 10
                }
            ]
        }
    },
    "eP5v3fyYhEOi26WC": {
        "effect": {
            "from": "Against targets with a lower initiative that have not yet acted this round, Fishious Rend deals +10 damage.",
            "to": "<p>Inflige +10 dégâts contre une cible dont l'Initiative est inférieure à la vôtre et qui n'a pas encore joué durant cette manche.</p>"
        },
        "rules": {
            "from": [],
            "to": [
                {
                    "key": "FlatModifier",
                    "predicate": [
                        "target:initiative:lower-unacted"
                    ],
                    "hideIfDisabled": false,
                    "selectors": "{item|id}-damage",
                    "value": 10
                }
            ]
        }
    }
};

export { TURN_ORDER_125 };
