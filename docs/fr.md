# DAB Pumps

Pompes DAB (DAB Live, DConnect) : état, pression, débit, puissance, alarmes

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **DAB Pumps** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe de votre compte DAB DConnect ou DAB Live, puis enregistrez et cliquez sur **Tester la connexion**. Un compte distinct invité sur votre installation est recommandé : se connecter ailleurs avec le même compte peut le déconnecter. L'intégration ne parle qu'au cloud DAB (pas de connexion locale) et le mot de passe n'est envoyé qu'à DAB. L'intervalle de rafraîchissement (60 s à 1 h, 5 min par défaut) règle la fréquence de lecture du cloud.

## Utilisation

Dans **Découverte**, lancez une recherche : chaque pompe de votre compte est proposée comme appareil. Elle expose, si la pompe les fournit : état, pression (bar), débit (m³/h), puissance (W), alarme (oui/non) et message d'alarme, et si la pompe est en ligne. Toutes les valeurs sont en lecture seule. Les modèles de pompe nomment leurs valeurs différemment : l'intégration les retrouve par nom et par unité, une valeur que votre modèle ne fournit pas n'est donc simplement pas proposée.

## Scènes et tableaux de bord

- **Déclencheurs** : _Alarme de pompe_ (nouvelle alarme ou erreur, variables `pump` et `alarm`) et _Connexion de pompe modifiée_ (en ligne ou hors ligne, variables `pump` et `status`). Les deux se filtrent sur une pompe.
- **Action** : _Actualiser les pompes_ lit le cloud DAB tout de suite ; ses sorties sont `pumps` (pompes trouvées) et `alarms` (pompes en alarme).
- **Widget** _Pompes DAB_ : tuiles en direct de pression, débit et puissance d'une pompe (à choisir dans les réglages du widget), état de toutes les pompes et bouton _Actualiser_.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-dab-pumps/issues).
