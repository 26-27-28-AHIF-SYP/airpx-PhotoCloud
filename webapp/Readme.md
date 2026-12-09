# AirPX PhotoCloud – Dashboard

Die Web-App verwendet React mit Vite; es gibt keine zusätzlichen
Frontend-Routen. Ohne API-Konfiguration startet die Vorschau mit Beispieldaten.
Der Schalter „Nutzer / Admin“ wechselt in diesem Mockup zwischen dem normalen
Dashboard und einer Admin-Übersicht. Er simuliert keine Anmeldung oder echte
Rollen-/Zugriffsprüfung.

Die UI ist nach Verantwortlichkeiten aufgeteilt: gemeinsame Layout- und
Darstellungskomponenten liegen in `src/components/`, Seiten nach Funktionsbereich
in `src/features/`, Beispieldaten in `src/data/` und wiederverwendbare Helfer in
`src/utils/`. `src/App.jsx` koordiniert Ansichten und gemeinsamen Zustand.

## Lokal starten

```bash
npm install
npm run dev
npm test
npm run build
```

## Backend-Modus

Kopiere `.env.example` nach `.env.local` und setze `VITE_API_BASE_URL=/api`.
Der Vite-Entwicklungsserver leitet `/api` standardmäßig an
`http://localhost:8080` weiter; `VITE_API_PROXY_TARGET` überschreibt dieses
Ziel. Für Deployments muss die API unter der konfigurierten Adresse erreichbar
sein. Bei einer API auf einer anderen Origin muss der Server zusätzlich
Cross-Origin-Anfragen der Web-App erlauben.

Mit konfigurierter API erscheint die Anmeldung. Das Bearer-Token wird nur in
`sessionStorage` der aktuellen Browser-Registerkarte gespeichert. Der Modus
lädt authentifizierte Fotometadaten, ruft Originalbilder mit dem Token ab und
lädt Bilder auf den Server hoch. Der API-Client stellt außerdem Aufrufe für
Alben und Hash-Abfragen bereit.

Favoriten, Tags pro Foto, Albumzuordnungen in den Fotometadaten, Umbenennen,
Verschieben/Kopieren, Löschen sowie Admin-Aktionen sind im Backend derzeit
nicht verfügbar und werden im Backend-Modus nicht als funktionierende Aktionen
angeboten. Die bestehenden Mockup-Aktionen bleiben ohne API-Konfiguration
verfügbar und sind flüchtig: sie gehen beim Neuladen verloren.

In der Mock-Vorschau zeigt die Übersicht zuletzt hinzugefügte Medien und neue
Fotos aus geteilten Alben. Dabei wird jeweils das geteilte Album samt Absender angezeigt.
Die Profilaktionen öffnen Vorschauseiten für Benachrichtigungen, Profil,
Speicher & Abo, Geräte & Sync, Einstellungen und Hilfe. Die
Servereinstellungen sind ebenfalls als interaktive Vorschau erreichbar.
Änderungen an diesen Vorschauseiten werden nicht dauerhaft gespeichert.
„Teilen“ zeigt alle geteilten Alben;
unter „Fotos“ ist die vollständige Galerie verfügbar. Favoriten sind über den
Kategorie-Filter auswählbar. Verschachtelte Alben filtern die Galerie auf das
ausgewählte Album. In Galerie und Übersicht lassen
sich einzelne Fotos öffnen. Die Galerie kann nach Kategorie und Album gefiltert
werden; die Detailansicht zeigt Dateiname, Größe, MIME-Typ, Aufnahmedatum,
Alben und SHA-256. Fotos können in ein Album verschoben oder in ein weiteres
Album kopiert werden; „Fotos (ohne Album)“ entfernt die Albumzuordnungen. Das
Kopieren fügt im Mockup nur eine Albumzuordnung hinzu und dupliziert keine
Bilddatei. Diese Aktionen befinden sich im Dropdown „Album wechseln“. Der
Fototitel entspricht dem Dateinamen ohne Endung; beim Umbenennen wird der
Dateiname mit seiner bestehenden Endung angepasst. Die Auflösung wird aus dem
geladenen Bild ermittelt, da sie im Backend nicht als Bildmetadatum gespeichert
wird.

Das Admin-Dashboard ist auf einen kleinen privaten Host ausgerichtet: Es zeigt
eine sortier- und seitenweise navigierbare Nutzerliste mit Detailansicht,
Speicherbelegung, laufende Uploads und Synchronisierungen, aktive Share-Links
sowie CPU-, RAM-, Speicher- und Netzwerkauslastung. Die Admin-Sektionen lassen
sich ein- und ausklappen. Die rechte Admin-Seitenleiste enthält das Profil und
Sprunglinks zur Nutzer-, Speicher-, Server-, Job- und Share-Verwaltung.
Servereinstellungen sind in der Mock-Vorschau noch nicht verbunden. Alle Kennzahlen,
Jobs, Nutzer, Share-Links und
Statusanzeigen sind Mockup-Daten im Frontend. Die Foto-Tags und Beispielwerte
für Metadaten sind ebenfalls Demo-Daten; das Backend liefert im Foto-DTO aktuell
Dateiname, Aufnahmedatum, Größe, MIME-Typ und SHA-256. Mockup-Uploads erscheinen nur in der aktuellen Browser-Sitzung und werden nicht
in eine Cloud übertragen. Im Backend-Modus werden Uploads an den konfigurierten
Server gesendet.
In den Mock-Detailansichten lassen sich Fotos und Nutzer bearbeiten, sperren
oder löschen; diese Mockup-Änderungen gelten nur bis zum Neuladen. Im
Backend-Modus persistieren nur Uploads serverseitig; Änderungen an
Foto-Metadaten, Profileinstellungen, Handy-Synchronisierung und echte
Admin-Funktionen benötigen noch passende Backend-Endpunkte.

## Research: Technologie und Synchronisierung

- **Web oder Desktop:** React mit Vite ist für die responsive Fotoübersicht und
  Verwaltung geeignet und bereits festgelegt. Eine Desktop-App (z. B. mit
  Electron oder Tauri) würde eine separate Installation erfordern und bietet
  hier wenig Mehrwert: Fotos entstehen üblicherweise am Handy, die Übersicht
  funktioniert im Browser.
- **Technologien und Anbindung:** Die Web-App nutzt React/Vite. Web- und
  Mobile-App sollen dieselbe REST-API über HTTPS verwenden (JSON für Metadaten,
  Datei-Uploads für Fotos). Das Backend wird aktuell folgende Technologien verwenden; Quarkus, Java
  und PostgreSQL.
