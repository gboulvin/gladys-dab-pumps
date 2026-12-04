# DAB Pumps

DAB-Pumpen (DAB Live, DConnect): Zustand, Druck, Durchfluss, Leistung, Alarme

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suchen Sie **DAB Pumps** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und geben Sie E-Mail und Passwort Ihres DAB-DConnect- oder DAB-Live-Kontos ein, speichern Sie und klicken Sie auf **Verbindung testen**. Empfohlen wird ein eigenes, zu Ihrer Anlage eingeladenes Konto: Eine Anmeldung andernorts mit demselben Konto kann es trennen. Die Integration spricht nur mit der DAB-Cloud (keine lokale Verbindung), das Passwort geht nur an DAB. Das Aktualisierungsintervall (60 s bis 1 h, standardmäßig 5 min) legt fest, wie oft die Cloud gelesen wird.

## Verwendung

Starten Sie in **Erkennung** eine Suche: Jede Pumpe Ihres Kontos wird als Gerät angeboten. Sofern die Pumpe sie meldet, bietet sie: Zustand, Druck (bar), Durchfluss (m³/h), Leistung (W), Alarm (an/aus) und Alarmmeldung sowie ob die Pumpe online ist. Alle Werte sind schreibgeschützt. Pumpenmodelle benennen ihre Werte unterschiedlich: Die Integration findet sie über Name und Einheit; ein Wert, den Ihr Modell nicht meldet, wird einfach nicht angeboten.

## Szenen und Dashboards

- **Auslöser**: _Pumpenalarm_ (neuer Alarm oder Fehler, Variablen `pump` und `alarm`) und _Pumpenverbindung geändert_ (online oder offline, Variablen `pump` und `status`). Beide lassen sich auf eine Pumpe filtern.
- **Aktion**: _Pumpen aktualisieren_ liest die DAB-Cloud sofort; Ausgaben sind `pumps` (gefundene Pumpen) und `alarms` (Pumpen im Alarm).
- **Widget** _DAB-Pumpen_: Live-Kacheln für Druck, Durchfluss und Leistung einer Pumpe (in den Widget-Einstellungen wählbar), der Status aller Pumpen und eine Schaltfläche _Aktualisieren_.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-dab-pumps/issues).
