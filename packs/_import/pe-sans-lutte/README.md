# Lot pe-sans-lutte : plus de Lutte élémentaire donnée par les Aptitudes (22/12/2026)

Les 16 Aptitudes du pack `capabilities` qui ouvraient des Lutte élémentaires (Mandibules, Mystique, Fontaine,
Allume-Feu, Induction, Bourrasque, Froideur, Concrétiseur, Télékinétique, Bien construit, Sous-bois, Dust Up,
Drake-Touched, Soul Siphon, Venom Sac, Hateful [Shadow]) perdent leur règle `RollOption` de domaine `struggle`
(l'automatisation), et Malveillant n'a que son texte à corriger. Les deux phrases « Les attaques Lutte peuvent être
de type X… / ajouter l'Attaque Spéciale… » sont retirées des effets anglais ; la phrase d'acquisition
(« Multiple X-Type moves grant … ») reste.

17 objets, 1 fichier. Chaque opération vérifie l'ancienne valeur (`expect`) : un objet modifié depuis dans Foundry est signalé, pas écrasé.

    .\scripts\pack-tools\pack.ps1 import pe-sans-lutte      (Foundry fermé)

Le code des Lutte (`actor/base.js`, `prepareMoves`) n'est pas modifié : sans règle, il ne produit plus de Lutte typée.
Les Pokémon déjà créés gardent leur copie de l'Aptitude : « Actualiser » (macro MJ).
