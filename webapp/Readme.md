# AirPX PhotoCloud – Dashboard

Die Web-App ist aktuell bewusst auf eine einzelne, responsive Dashboard-Seite
beschränkt. Sie verwendet React mit Vite; es gibt keine zusätzlichen
Frontend-Routen. Der Schalter „Nutzer / Admin“ wechselt für die Mockup-
Vorschau zwischen dem normalen Dashboard und einer Admin-Übersicht. Er
simuliert keine Anmeldung oder echte Rollen-/Zugriffsprüfung.

Die UI ist nach Verantwortlichkeiten aufgeteilt: gemeinsame Layout- und
Darstellungskomponenten liegen in `src/components/`, Seiten nach Funktionsbereich
in `src/features/`, Beispieldaten in `src/data/` und wiederverwendbare Helfer in
`src/utils/`. `src/App.jsx` koordiniert Ansichten und gemeinsamen Zustand.

## Lokal starten

```bash
npm install
npm run dev
```

Die Übersicht zeigt zuletzt hinzugefügte Medien und neue Fotos aus geteilten
Alben. Dabei wird jeweils das geteilte Album samt Absender angezeigt.
Benachrichtigungen erscheinen beim Profil. „Teilen“ zeigt alle geteilten Alben;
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
Servereinstellungen sind in der Vorschau noch nicht verbunden. Alle Kennzahlen,
Jobs, Nutzer, Share-Links und
Statusanzeigen sind Mockup-Daten im Frontend. Die Foto-Tags und Beispielwerte
für Metadaten sind ebenfalls Demo-Daten; das Backend liefert im Foto-DTO aktuell
Dateiname, Aufnahmedatum, Größe, MIME-Typ und SHA-256. Uploads erscheinen nur
in der aktuellen Browser-Sitzung und werden nicht in eine Cloud übertragen.
In den Detailansichten lassen sich Fotos und Nutzer bearbeiten, sperren oder
löschen; diese Mockup-Änderungen gelten nur bis zum Neuladen. Automatische
Handy-Synchronisierung, echte Admin-Funktionen, Profileinstellungen und
dauerhafte Änderungen benötigen noch eine Backend-Anbindung.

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
