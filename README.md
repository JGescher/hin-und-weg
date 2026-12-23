# hin&weg

Visualisierungs- und Analysetool für Wanderungsdaten, siehe [hin-und-weg.online](https://hin-und-weg.online/).

## Entwickeln

Benötigt wird [Node.js](https://nodejs.org/) ab Version 22.12.

| Befehl | Wirkung |
| --- | --- |
| `npm install` | lädt alle Bibliotheken |
| `npm start` | baut und startet die Anwendung |
| `npm run dev` | startet die Anwendung; Änderungen an der Oberfläche sind sofort sichtbar |
| `npm run typecheck` | prüft die Typen |
| `npm test` | prüft Berechnungen, Import und Klassifikation |
| `npm run test:app` | bedient die gebaute Anwendung (vorher `npm run build`) |
| `npm run pack` | erzeugt eine Zip-Datei für das eigene Betriebssystem im Ordner `release` |

Auf GitHub werden bei jedem Pull Request alle Prüfungen ausgeführt und Zip-Dateien für Windows, macOS und Linux erzeugt.

## Aufbau

- `src/core`: Daten, Berechnungen, Klassifikation, Import und Projektdateien. Dieser Teil kommt ohne Oberfläche und ohne Electron aus.
- `src/main`: Hauptprozess mit Menü, Dateizugriff, Einstellungen und Offline-Karten.
- `src/preload`: Schnittstelle zwischen Oberfläche und Hauptprozess, beschrieben in `src/shared/api.ts`. Die Oberfläche hat keinen anderen Zugriff auf den Computer.
- `src/renderer`: Oberfläche. `state` enthält das geladene Projekt und die Auswahl, `charts` die Diagramme, `map` die Karte.
- `src/shared`: Übersetzungen und Einstellungen für beide Seiten.
- `test/fixtures`: Ergebnisse der Version 2.1.0 vor der Umstellung. Sie stellen sicher, dass sich keine Werte ändern.
- `distdata` und `offline`: Beispieldaten und Offline-Karten, die der Anwendung beiliegen.

PrimeReact bleibt vorerst bei Version 10, weil Version 11 eine kostenpflichtige Lizenz benötigt.
