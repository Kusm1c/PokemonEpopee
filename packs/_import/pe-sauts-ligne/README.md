# Lot pe-sauts-ligne : retours à la ligne en <br> dans les textes stockés (22/12/2026)

Dans les textes du compendium, un « \\n » littéral (antislash + n, parfois suivi d'un antislash seul, comme dans
Arme Vivante) ou un vrai retour à la ligne sans balise de bloc s'affichait tel quel ou se repliait en espace. Ils deviennent `<br>`
(`system.effect` et `system.referenceEffect`) ; les champs en texte brut (`snippet`, `notes`, `trigger`) gardent un vrai
retour à la ligne. Les textes déjà balisés (`<p>`, `<ul>`, `<br>`…) gardent leurs retours à la ligne de mise en page.

Les mêmes règles sont appliquées à l'exécution (`normalizeItemTexts`, `content-i18n.js`) : un texte saisi plus tard avec
un retour à la ligne brut s'affiche aussi correctement, sans nouveau lot. Les espèces sont exclues (paragraphes bruts).

Objets : feats 873, abilities 217, moves 116, items 63, references 21, effects 16, capabilities 14, spirit-actions 12,
edges 3, poke-edges 2. Chaque opération vérifie l'ancienne valeur.

    .\scripts\pack-tools\pack.ps1 import pe-sauts-ligne      (Foundry fermé)
