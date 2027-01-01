# widget-android-suivi-hydratation

Un widget pour l'écran d'accueil Android qui suit l'eau et le café bus dans la journée, et rappelle de boire au travail sans notification, son ni vibration.

## Fonctionnement

- **Objectif :** 1,5 L par jour, affiché en 15 carreaux de 0,1 L. Une rangée correspond à une gourde.
- **Ajouts :** un bouton pour une gourde (0,5 L), un autre pour un café (0,1 L, compté dans le total), et une flèche pour annuler le dernier ajout.
- **Rappel visuel :** les jours de travail, le widget attend une gourde de plus à 10:30, 13:00 et 15:30. En cas de retard, les carreaux manquants sont cerclés de crème et le retard s'affiche en litres.
- **Historique :** le grand format carré montre aussi la semaine en cours.

## Apparence

Verre brun avec un reflet en haut et un liseré clair, teinte pêche `#F0A077`. L'effet est peint : on ne voit pas le fond d'écran à travers le widget. Les couleurs sont dans la constante `K` de `widget.js`, le dégradé du verre dans `GLASS`.

## Réglages

Ils se trouvent en haut de `widget.js`. Les volumes sont en centilitres et les heures en minutes depuis minuit.

| Constante | Rôle |
| --- | --- |
| `GOAL` | objectif du jour |
| `BOTTLE`, `COFFEE` | volume d'une gourde et d'un café |
| `STEPS` | heures auxquelles une gourde de plus est attendue |
| `WORK` | jours et heures de travail |

L'affichage est prévu pour trois gourdes : si l'objectif ou le volume de la gourde change, il faut aussi adapter `STEPS`, avec une heure par gourde.

## Fichiers

- `widget.js` : le code du widget
- `widget.json` : sa configuration
- `look.json` : les choix de design

## Installation

Ce widget fonctionne dans l'app Claude pour Android (Android 12 ou plus récent). Ce n'est pas une application autonome : il s'ajoute à l'écran d'accueil depuis un artefact Claude, et une modification de ce dépôt ne met pas à jour un widget déjà installé.
