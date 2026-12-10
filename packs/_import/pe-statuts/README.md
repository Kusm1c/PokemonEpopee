# Lot `pe-statuts`

Les statuts de Pokémon Épopée dans le compendium Effets, traduits, réécrits au même format et
reliés au moteur de jets de statut (`src/module/statuses/`). 34 documents complets (remplacés à
l'import) et 3 dossiers sous « Conditions » : Statuts, Pièges, Manteaux. Le correctif `effects/_patch-icones-ptr.json`
repointe les icônes des fiches PTR Frozen (`Frostbite.svg`) et Flinch (`Fear.svg`), dont les
fichiers ont été renommés. Le compendium Capacités
reçoit le dossier « Statuts PE » et la Capacité « Détonation de Poudre » que donne la Nuée de Poudre.

Chaque fiche : effet permanent, puis « Résistances (jet de statut au début du tour) » par bandes
de résultat, puis immunités et purge au rappel. Schéma 0.119, source `PE`, `persistent` vidé
(l'ancien jet de sauvegarde de PTR ne s'applique plus).

Import, Foundry fermé :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-statuts
```

Un second import ne change rien.

## Documents

Les slugs restent ceux que les conditions portaient déjà (anglais, ou dérivés de l'ancien nom) :
une copie posée sur un acteur avant la traduction est toujours reconnue par le moteur.

| Dossier | Ancien nom | Nouveau nom | Slug | Durée | Valeur | Règles |
|---|---|---|---|---|---|---|
| Statuts | Infatuation | Amoureux | `infatuation` | rencontre | — | — |
| Statuts | Brûlure | Brûlure | `burned` | illimitée | — | ATQ -2 MdS |
| Statuts | Confused | Confusion | `confused` | rencontre | — | — |
| Statuts | Poisoned | Empoisonnement | `poisoned` | illimitée | intensité 2 | (ancienne DÉF SPÉ -2 de PTR retirée) |
| Statuts | Frostbite | Engelure | `frostbite` (slug cassé réparé) | illimitée | — | ATQ SPÉ -2 MdS ; icône `Frostbite.svg` |
| Statuts | Paralysis | Paralysie | `paralysis` | illimitée | — | Vitesse divisée par 2 (`system.stats.spd.halved`) ; -20 aux jets de compétence après un résultat Aucune à Moyenne |
| Statuts | Fear | Peur | `fear` | rencontre | — | -20 aux jets de compétence après un résultat Aucune à Moyenne ; icône `Fear.svg` |
| Statuts | Rage | Rage | `rage` | rencontre | — | — |
| Statuts | Suppressed | Répression | `suppressed` | rencontre | — | — |
| Statuts | Sleep | Sommeil | `sleep` | illimitée | intensité 5 | (Vulnérable de PTR retiré) |
| Pièges | — | Immobilisé (nouveau) | `immobilized` | 1 tour | — | -25 précision et compétences |
| Pièges | Secretion | Sécrétion | `secretion` | 5 tours (+2 si réappliquée) | — | — |
| Pièges | Time Howl | Hurle-Temps | `time-howl` | 20 tours | — | — |
| Pièges | Flame Dance | Danse Flammes | `flame-dance` | 5 tours | — | — |
| Pièges | Magma Vortex | Vortex Magma | `magma-vortex` | 5 tours | — | — |
| Pièges | Free Fall | Chute Libre | `free-fall` | 1 tour | — | — |
| Pièges | Sand Tomb | Tourbi-Sable | `sand-tomb` | 5 tours | — | — |
| Pièges | Ice Age | Ère Glacière | `ice-age` | 1 tour | — | — |
| Pièges | Embrace | Étreinte | `embrace` | 5 tours | — | — |
| Pièges | Block | Barrage | `block` | rencontre | — | — |
| Pièges | Binding | Ligotage | `binding` | 5 tours | — | — |
| Pièges | Clamp | Claquoir | `clamp` | 5 tours | — | — |
| Pièges | Siphon | Siphon | `siphon` | 5 tours | — | — |
| Pièges | Spirit Lock | Verrou Enchanté | `spirit-lock` | 5 tours | — | — |
| Pièges | Harassment | Harcèlement | `harassment` | 5 tours | — | — |
| Manteaux | Fire Whirl | Tourniquet | `fire-whirl` | rencontre | — | — |
| Manteaux | Mud Throw | Lance-Boue | `mud-throw` | rencontre | — | — |
| Manteaux | Powder Cloud | Nuée de Poudre | `powder-cloud` | rencontre | intensité 1 | donne la Capacité Détonation de Poudre |
| Manteaux | Roots | Racines | `roots` | rencontre | — | — |
| Manteaux | Aurora Veil | Voile Aurore | `aurora-veil` | rencontre | — | — |
| Manteaux | Mist Coat | Brume | `mist-coat` | rencontre | — | MdS (5 stats, PRE, ÉVA) forcées à 0 |
| Manteaux | Power Coat | Puissance | `power-coat` | rencontre | — | taux de critique +15 |
| Manteaux | Substitute | Clonage | `substitute` | rencontre | PV du clone, affichés dans le nom : « Clonage (12 PV) » | — |
| Manteaux | Aqua Ring | Anneau Hydro | `aqua-ring` | rencontre | — | — |

Capacité (compendium Capacités, dossier « Statuts PE ») :

| Nom | Slug | Propriétés |
|---|---|---|
| Détonation de Poudre | `detonation-de-poudre` | Insecte, Statut, sans jet de précision ni dégâts, Soi, À volonté ; naturelle, emplacement gratuit ; `flags.pe.statusAction` = `powder-cloud-detonation` |

La Nuée de Poudre la donne par `GrantItem` ; elle disparaît avec la Nuée. « Utiliser » applique
l'explosion : 4 Fragments de PV par niveau d'intensité en dégâts de statut, puis la Nuée prend fin.

## Ce que le moteur automatise

Au début du tour d'un acteur (Pokémon hors de sa Poké Ball, ou Dresseur) qui porte un de ces
statuts : pop-up (statuts à jeter, statuts sans jet, Actions à sacrifier, +25 chacune, lien
discret « Passer tous les statuts »), puis une
fenêtre de jet standard par statut (Fragment de Vitesse, dés de MdS de Vitesse, Sommeil -10 par
intensité, lignes de sacrifice pré-cochées), puis la carte de résultat.

- PV perdus ou soignés (Fragments de PV, Confusion : Fragment d'ATQ ou d'ATQ SPÉ), appliqués en
  dégâts fixes en une fois ; Brûlure et Engelure à la fin du tour.
- Intensités (Empoisonnement, Sommeil, Nuée de Poudre), durée des Pièges (Complète : -4 tours),
  compte à rebours des Manteaux (2 jets), PV du clone, guérison.
- Immunités de type et « seuls les Pokémon » (Amoureux) : statut listé sans jet.
- Hurle-Temps : les autres statuts ne sont pas jetés et les PV ne changent pas.
- Clonage : les dégâts d'une attaque (hors Capacités Son) frappent d'abord le clone, sans surplus.
- Le résultat du dernier jet reste sur le statut (option de jet `status:<slug>:<bande>`) : Paralysie
  et Peur donnent -20 aux jets de compétence jusqu'au jet suivant.
- Paralysie : Vitesse divisée par 2 sur la fiche (initiative, Fragment de Vitesse des jets de statut).
- Boutons de fiche : « Jets de statut » (en-tête et liste des statuts), « Rappel » (Pokémon : purge au rappel).

Non automatisé (aucun système ne le suit) : Actions et déplacements (dont les modes de déplacement
divisés par 2 de Paralysie), cibles interdites, détection du rappel (bouton « Rappel » à cliquer),
réduction de dégâts de Tourniquet, Lance-Boue et Voile Aurore, bonus « Très Forte » de Brume et
Puissance.
