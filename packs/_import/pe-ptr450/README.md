# Lot `pe-ptr450`

Contenu de la reprise de PTR 4.5.0 (voir la page de projet « Reprise PTR 4.5.0 » et
« Météo et environnement »). Schéma 0.129, source `PE`. Non testé dans Foundry.

Import, Foundry fermé :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-ptr450
```

Les documents complets sont remplacés à chaque import ; les correctifs (`*.patch.json`,
`formes.patches.json`) ne changent un champ que s'il a encore la valeur attendue (sinon : conflit
signalé, champ laissé tel quel). Un second import ne change rien.

## species : formes à la casse des sprites

`species/formes.patches.json` : 12 correctifs de `system.form` (Motisma, Kyurem, Dialga, Palkia,
Giratina, Primo-Kyogre, Primo-Groudon) pour que la forme corresponde au nom du sprite.

## effects : climats, champs, zones

Nouveau dossier « Environnement » (`peEnvDossier0001`). Chaque Effet porte sa définition dans
`flags.pe.environment` (lue par la fenêtre Météo et `src/module/environment/global-effects.js`) :
type (`weather`, `field`, `zone`), clé, durée (5), durée prolongée (8) et objets qui la prolongent,
côté (`caster` : Vent Arrière), contact avec le sol, effets de début de tour et à l'arrivée.

| Effet | id | Règles | Le moteur fait aussi |
|---|---|---|---|
| Climat : Ensoleillé | `peEnvClimSoleil1` | Feu +2 MdS de dégâts, Eau -2 ; options `environment:weather:sunny`, `effect:sunny` (Chlorophyll) | Roche Chaude → 8 tours |
| Climat : Pluvieux | `peEnvClimPluie01` | Eau +2, Feu -2 ; `effect:rainy` (Swift Swim) | Roche Humide |
| Climat : Tempête de Sable | `peEnvClimSable01` | Roche : Déf. Spé. +2 MdS ; `effect:dusty` (Sand Force, Sand Rush) | début de tour : -2 Fragments de PV à chaque combattant (Pokémon ou Dresseur) non Roche/Sol/Acier, sauf Sable Volant et Envelocape ; Roche Lisse |
| Climat : Tempête de Neige | `peEnvClimNeige01` | non-Glace : Vitesse -2 MdS ; Glace : Déf. Spé. +2 ; `effect:snowy` (Slush Rush) | Roche Glace |
| Climat : Brume | `peEnvClimBrume01` | toutes les MdS forcées à 0 ; Réaction et Bouclier +10 au jet de précision | à l'arrivée : MdS purgées ; Roche Fumée |
| Champ Électrifié | `peEnvChampElec01` | Électrik +2 MdS (lanceur au sol) ; `effect:electric-terrain` (Surge Surfer) | Sommeil refusé au sol ; Champ’Duit |
| Champ Brumeux | `peEnvChampBrum01` | Dragon -2 MdS contre une cible au sol | à l'arrivée : statuts purgés au sol ; statuts refusés au sol |
| Champ Herbu | `peEnvChampHerb01` | Plante +2 MdS (lanceur au sol) ; `effect:grassy` (Toison Herbue) | début de tour : +2 Fragments de PV au sol |
| Champ Psychique | `peEnvChampPsy001` | Psy +2 MdS (lanceur au sol) | Interruption et Réaction refusées au sol |
| Déluge Plasmique | `peEnvZonePlasma1` | option `environment:zone:ion-deluge` | (Normal → Électrik à la main) |
| Distorsion | `peEnvZoneDistor1` | option | ordre d'Initiative inversé dès la manche en cours |
| Gravité | `peEnvZoneGravit1` | `environment:gravity` | tous au sol ; Vol et Lévitation plus immunisés au Sol |
| Zone Magique | `peEnvZoneMagiq01` | option | (objets tenus à la main) |
| Zone Étrange | `peEnvZoneEtrang1` | option | Défense et Défense Spéciale inversées |
| Vent Arrière | `peEnvZoneVentAr1` | Vitesse des Pokémon doublée (`system.stats.spd.doubled`) | du côté du lanceur ; un par côté |

« +2 Combat Stage de dégâts » s'écrit `FlatModifier` sur `<type>-damage-stages` : ajouté aux MdS
d'Attaque (ou d'Attaque Spéciale) du lanceur pour ses dés de dégâts, dans la limite de ±6.

Dans le dossier « Abilities », 13 Effets posés par MassApplyEffect : « Effet : Aura de Type (…) »
(11 types, +5 aux dégâts du type), « Effet : Gluco-Voile » (Sommeil refusé), « Effet : Voile
Pastel » (Empoisonnement refusé).

Chaque Effet et chaque objet porte son nom et son texte en anglais (`flags.pe.i18n.en`) et son nom
français (`flags.pe.i18n.fr`) ; les textes anglais (et les noms anglais des climats et de la Roche
Fumée) sont marqués à relire dans `flags.pe.i18nMachine`.

## items : Roches et Champ’Duit

| Objet | id | Sprite | Revente |
|---|---|---|---|
| Roche Chaude | `peRocheChaude001` | `heat rock.webp` (Poképédia, EV) | 2 000 ₽ |
| Roche Humide | `peRocheHumide001` | `damp rock.webp` | 2 000 ₽ |
| Roche Lisse | `peRocheLisse0001` | `smooth rock.webp` | 2 000 ₽ |
| Roche Glace | `peRocheGlace0001` | `icy rock.webp` | 2 000 ₽ |
| Roche Fumée | `peRocheFumee0001` | `smoke rock.webp` (Roche Humide grisée) | 2 000 ₽ (proposition) |
| Champ’Duit | `peChampDuit00001` | `terrain extender.webp` (remplace l'ancien fichier de même nom, inutilisé) | 2 000 ₽ |

Prix des jeux : 4 000 ₽ à l'achat (PokéAPI), revente à la moitié. La Roche Fumée n'existe pas
dans les jeux : nom, sprite et prix sont une proposition.

## moves, abilities, feats : correctifs

- Capacités qui lancent un climat, un champ ou une zone : `flags.pe.turnAction: "environment"` et
  `flags.pe.environmentEffect` (Zénith/Sunny Day, Rain Dance, Sandstorm, Hail et Snowscape →
  Tempête de Neige, Champ Électrifié, Champ Herbu, Misty Terrain, Psychic Terrain, Ion Deluge,
  Gravity, Magic Room, Wonder Room). L'ancien Effet de référence de Champ Électrifié et de Champ
  Herbu est retiré (le Champ vient maintenant de la fenêtre Météo).
- Distorsion et Vent Arrière gardent leur action (`trick-room`, `tailwind`), qui passe maintenant
  par la Zone ; leur texte est réécrit (dès la manche en cours ; Vitesse doublée pendant 5 manches).
  L'Effet de référence de Vent Arrière (+5 Initiative) est retiré.
- Defog, Cloud Nine, Air Lock : `turnAction: "environment-clear"` (le climat prend fin).
- **Textes des lanceurs** (second import) : chaque Talent et chaque Capacité qui lance un climat,
  un champ ou une zone dit sa durée (5 tours ; 8 avec la Roche ou le Champ’Duit, pour les climats
  et les champs), qu'il remplace le climat ou le champ en jeu, et résume l'effet, avec un lien vers
  l'Effet. Le texte stocké garde sa langue (anglais pour la plupart, français pour Champ
  Électrifié, Champ Herbu, Distorsion et Vent Arrière) ; l'autre langue va dans
  `flags.pe.i18n.<langue>.system.effect`. Déluge Plasmique passe en portée `Field` (une zone sur
  tout le terrain).
- Talents : Drought, Drizzle, Sand Stream, Snow Warning, Electric Surge, Grassy Surge, Misty
  Surge, Psychic Surge, Seed Sower, Hadron Engine (+ Att. Spé. +2 MdS sur Champ Électrifié),
  Orichalcum Pulse (+ Att. +1 MdS au soleil, -1 sous la neige), Grass Cloak (+10 Évasion sur
  Champ Herbu).
- MassApplyEffect : Power Spot (alliés à 2 m), Victory Star (Pokémon alliés de la rencontre),
  Type Aura (11 types, 3 m, le lanceur compris), Sweet Veil et Pastel Veil (3 m).
- Dons Climate Control et Climate Control [CR] : option `environment:climate-control` (deux
  climats à la fois ; la fenêtre ne précoche alors aucun climat à retirer s'il n'y en a qu'un).

Vérification : `node scripts/check-content.mjs packs/_import/pe-ptr450/<pack> --existing …` :
0 erreur, 1 avertissement voulu (la ligne Brume de Réaction/Bouclier est masquée hors de ces
Capacités).
