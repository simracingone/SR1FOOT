# SR1 Foot

**Préparez vos matchs et suivez votre équipe toute la saison.**

SR1 Foot réunit l’effectif, les compositions, les résultats et les statistiques dans une application Windows pensée pour les entraîneurs et les responsables de clubs de football amateur.

[**Télécharger SR1 Foot 1.3.5 pour Windows**](https://github.com/simracingone/SR1FOOT/releases/download/v1.3.5/SR1FOOT-Windows-v1.3.5.zip) · [**Télécharger SR1 Foot pour Android**](https://github.com/simracingone/SR1FOOT/releases/download/android-v0.4.1/SR1FOOT-Android-v0.4.1.apk) · [Voir les nouveautés](CHANGELOG.md) · [Lire le mode d’emploi](UTILISATION.md)

![Une équipe de football amateur écoute son entraîneur au bord du terrain](docs/presentation/football-amateur.webp)

**Gratuit · Windows 10 et 11 · Hors connexion après l’installation**

L’application est fournie vierge : aucun club, joueur, match, logo personnel ou extension n’est inclus. Chaque utilisateur crée ses propres données. Les extensions seront proposées séparément.

## Installer sur Android

1. Depuis le téléphone Android, téléchargez [SR1 Foot Android 0.4.1 (.apk)](https://github.com/simracingone/SR1FOOT/releases/download/android-v0.4.1/SR1FOOT-Android-v0.4.1.apk).
2. Ouvrez le fichier téléchargé. Si Android le demande, autorisez l’installation depuis votre navigateur ou gestionnaire de fichiers, puis touchez **Installer**. [Aide Android pour cette étape](https://support.google.com/android/answer/9457058?hl=fr).
3. Ouvrez **SR1 Foot** et créez vos propres données, ou importez une sauvegarde compatible depuis les paramètres.

La version Android fonctionne à partir d’Android 8 et conserve ses données sur le téléphone. Elle ne synchronise pas automatiquement les données de la version Windows.

## Avant, pendant et après le match

| Avant le match | Au bord du terrain | Après le match |
| --- | --- | --- |
| Préparez le calendrier, sélectionnez les joueurs disponibles et placez les titulaires et les remplaçants sur le terrain. | Avec l’extension Faits de match, démarrez le chronomètre et ajoutez les actions dans la chronologie. Le mode tactile est également fourni par cette extension. | Retrouvez les résultats et les statistiques des joueurs et gardiens. Créez des bilans et des compositions à partager en PDF ou PNG. |

## L’application en images

**Tableau de bord** · Retrouvez le prochain match, les derniers résultats et les chiffres de l’équipe sélectionnée.

[![Tableau de bord de SR1 Foot avec le prochain match et les derniers résultats d’une équipe fictive](docs/presentation/tableau-de-bord.webp)](docs/presentation/tableau-de-bord.webp)

| Formation | Faits de match |
| --- | --- |
| [![Terrains et joueurs fictifs dans le module Formation](docs/presentation/composition.webp)](docs/presentation/composition.webp) | [![Commandes du match et chronologie dans le module Faits de match](docs/presentation/faits-de-match.webp)](docs/presentation/faits-de-match.webp) |
| Placez votre onze par glisser-déposer et préparez le banc. | Aperçu de l’extension Faits de match, distribuée séparément. |

*La photo d’ambiance est générée. Les captures montrent l’application avec des données fictives.*

## Bien démarrer

1. Téléchargez et décompressez l’archive Windows.
2. Lancez `installer.bat` pour installer les composants nécessaires.
3. Lancez SR1 Foot avec le raccourci créé sur le bureau, ou avec `demarrer.bat`, puis créez votre club et votre équipe dans **Clubs & équipes**.

[Guide d’installation et de mise à jour](INSTALLATION.md) · [Mode d’emploi complet](UTILISATION.md)

## Gérez plusieurs équipes, gardez vos données chez vous

Chargez le club, l’équipe et la rencontre en haut de la fenêtre. Chaque équipe retrouve ses joueurs, ses saisons et ses statistiques. Depuis **Paramètres**, vous pouvez créer une sauvegarde complète, transférer vos données vers une autre installation et personnaliser l’affichage.

Les fiches, photos de joueurs et sauvegardes sont stockées sur votre ordinateur ou votre clé USB.

<details>
<summary>Code source et licence</summary>

SR1 Foot utilise Electron, HTML, CSS et JavaScript. Pour le lancer depuis le code source avec Node.js 22, utilisez `npm install` puis `npm start`.

SR1 Foot est créé par **Philippe Mourier**. Le code et les créations originales du projet sont disponibles sous [CC BY-NC 4.0](LICENSE). Les composants tiers conservent leurs licences.

</details>
