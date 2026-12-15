# Lot `pe-balls`

Les 18 Poké Balls des règles de Noigrumes : nom et texte français, coût d'artisanat en citation,
modificateur et règles. Schéma 0.127 (aucune migration : les copies déjà sur les fiches ne changent
pas, les reglisser depuis le compendium).

| Ancien nom | Nouveau nom | Modificateur permanent |
|---|---|---|
| Basic Ball | Basic Ball | -15 |
| Great Ball | Super Ball | 0 |
| Ultra Ball | Hyper Ball | +15 |
| Lure Ball | Appât Ball | 0 |
| Dive Ball | Scuba Ball | 0 |
| Dusk Ball | Sombre Ball | 0 |
| Quick Ball | Rapide Ball | 0 |
| Heavy Ball | Masse Ball | 0 |
| Level Ball | Niveau Ball | 0 |
| Moon Ball | Lune Ball | 0 |
| Love Ball | Love Ball | 0 |
| Nest Ball | Faiblo Ball | 0 |
| Timer Ball | Chrono Ball | 0 |
| Repeat Ball | Bis Ball | 0 |
| Net Ball | Filet Ball | 0 |
| Luxury Ball | Luxe Ball | 0 |
| Friend Ball | Copain Ball | 0 |
| Premier Ball | Honor Ball | 0 |

Automatisation :

- règles de l'objet : Appât, Scuba, Sombre, Lune (cases à cocher) ; Love, Faiblo, Bis (cochées
  d'office quand le système le voit, sinon à cocher) ; Filet (types) ;
- code (`ballSituationalBonus`, `system/capture.js`) : Rapide, Chrono, Masse, Niveau ;
- à la main : Luxe, Copain, Honor (effets après la capture).

Import, **Foundry fermé**, depuis la racine du dépôt :

```powershell
.\scripts\pack-tools\pack.ps1 import pe-balls
```
