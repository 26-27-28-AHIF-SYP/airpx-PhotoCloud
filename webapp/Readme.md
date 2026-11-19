# AirPX PhotoCloud Web-App

Die React/Vite-Web-App verwendet ausschließlich den PhotoCloud-Backend-Server.
Es gibt keinen Mock-Modus und keine eingebauten Beispielkonten, Fotos, Alben,
Benachrichtigungen oder Admin-Kennzahlen. Die öffentliche Startseite ist auch
ohne API-Konfiguration erreichbar. Erst unter `/login` zeigt die App bei
fehlender API-Adresse einen Konfigurationshinweis statt des Anmeldeformulars.

Die UI ist nach Verantwortlichkeiten aufgeteilt: gemeinsame Layout- und
Darstellungskomponenten liegen in `src/components/`, Seiten nach
Funktionsbereich in `src/features/`, öffentliche Seiten in `src/home/`, der
API-Client in `src/services/` und wiederverwendbare Helfer in `src/utils/`.
`src/App.jsx` koordiniert Ansichten und den Serverzustand.

## Öffentliche Seiten

- `/` zeigt die öffentliche Startseite mit Informationen zum Foto-Workflow.
- `/login` zeigt die API-Anmeldung, sofern `VITE_API_BASE_URL` konfiguriert
  ist; andernfalls erscheint dort der Konfigurationshinweis.
- `/register` ist derzeit nur ein Platzhalter zur Servereinrichtung. Die
  eingegebenen Werte werden weder übertragen noch gespeichert; eine
  Registrierung über die Web-Oberfläche ist noch nicht verfügbar.
- `/getstarted` ist derzeit ein Platzhalter ohne weitere Funktion.

## Lokal starten

```bash
cp .env.example .env.local
npm ci
npm run dev
npm test
npm run build
```

`.env.local` verwendet `VITE_API_BASE_URL=/api`. Vite leitet `/api` an
`http://localhost:8080` weiter; `VITE_API_PROXY_TARGET` überschreibt dieses
Ziel. Nach Änderungen an Vite-Umgebungsvariablen den Entwicklungsserver neu
starten. Für Deployments muss die API unter der konfigurierten Adresse
erreichbar sein. Bei einer API auf einer anderen Origin muss der Server
Cross-Origin-Anfragen der Web-App erlauben. Das Nginx-Image für Deployments
verwendet denselben relativen `/api`-Pfad und leitet Anfragen innerhalb des
Compose-Netzwerks an das Backend weiter.
Vite proxies relative `/api` requests to `http://localhost:8080` during local
development. The hosted Nginx container uses the same `/api` path and proxies
it to the backend on the Compose network. Set `VITE_API_BASE_URL` in `.env` to
override the default `/api` base URL.

The login calls `POST /api/auth/login` and keeps the bearer token in memory
until logout or page refresh. The gallery calls `GET /api/pictures` and shows
the default page of up to 20 results. The API currently returns metadata and
the original-image route has no thumbnail variant, so gallery thumbnails
remain mock images. Favorites, album membership, sharing, and admin data are
also still mock data.

Die Übersicht zeigt zuletzt hinzugefügte Medien. Geteilte Alben samt Absender
werden weiterhin mit Mock-Daten angezeigt.
Benachrichtigungen erscheinen beim Profil. „Teilen“ zeigt alle geteilten Alben;
unter „Fotos“ ist die geladene Fotoseite verfügbar. Verschachtelte Alben
filtern die Galerie auf das ausgewählte Album.

## Anmeldung und verfügbare Daten

Das Bearer-Token wird in `sessionStorage` der aktuellen Browser-Registerkarte
gespeichert. Profilname und Rolle kommen aus der Login-Antwort. Die Rolle
`ADMIN` wird serverseitig geprüft; die UI-Umschaltung aus dem früheren Mockup
existiert nicht mehr.

Fotos und persönliche Alben werden vom angemeldeten Konto geladen. Eigene
Fotos können gelöscht und in Foto-Details zwischen Alben kopiert oder
verschoben werden. Alben können angelegt und gelöscht werden; beim Löschen
lassen sich die enthaltenen Fotos in ein anderes Album verschieben oder
dauerhaft vom Server entfernen. Die Navigationspunkte **Alben** und **Teilen**
bleiben auch bei leeren Listen sichtbar. Für leere Foto- und Albumlisten
erscheinen echte Leerzustände. Freigaben, Benachrichtigungen,
Abo-/Speicherdetails, Gerätesynchronisierung sowie Servermetriken zeigen
transparent an, wenn dafür noch keine Backend-Schnittstelle vorhanden ist.
Uploads prüfen vorhandene Fotos über den authentifizierten Endpunkt
`POST /api/pictures/missing`. Die Galerie lädt Originaldateien, da es keinen
Thumbnail-Endpunkt gibt. `GET /api/albums` liefert nur eigene Alben; eine
Verwaltung von Freigaben ist im Backend nicht verfügbar.

Der Admin-Bereich zeigt die echte Kontenliste aus `GET /api/admin/users`.
Administratoren können Konten mit einer USER- oder ADMIN-Rolle erstellen,
Rollen ändern und Konten ohne zugehörige Fotos, Alben oder andere Daten
löschen. Selbstlöschung und das Entfernen oder Herabstufen des letzten
Administrators sind gesperrt. Speicherlimits, Jobs, Share-Links und
Hostmetriken sind noch nicht über Backend-Endpunkte verfügbar und werden nicht
mit Beispieldaten gefüllt.

## Backend

Das Backend unterstützt Login und Registrierung über `POST /api/auth/register`,
geschützte Fotoabfragen und -Uploads sowie die geschützte Liste persönlicher
Alben. Die Web-Oberfläche bietet derzeit keine Konto-Registrierung; ihre Route
`/register` ist nur der oben beschriebene Platzhalter zur Servereinrichtung.
Admin-Konten können die Kontenliste abfragen. Ein bestehender Bootstrap-Account
kann über `AUTH_BOOTSTRAP_ROLE=ADMIN` in `backend/.env` zum Administrator
gemacht werden.
Die Einstellung wird beim Backend-Start auf diesen Bootstrap-Account
angewendet; dessen Passwort wird dabei nicht geändert. Setze den Wert für
normale Konten auf `USER`.

Die Backend-API speichert Fotometadaten in PostgreSQL und Bilddateien im
persistenten Docker-Volume. `docker compose down -v` löscht beide Datensätze.
