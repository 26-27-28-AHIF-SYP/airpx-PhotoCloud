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
# AirPx PhotoCloud Web

Responsive React/Vite client for signing in and viewing, uploading, and downloading
the authenticated user's photos. Bearer tokens stay in memory and are discarded
on logout, page refresh, or an API `401` response. The client does not persist or
log private photo data.

## Local development

```bash
cp .env.example .env.local
```sh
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
Vite proxies relative `/api` requests to `http://localhost:8080`. Set
`VITE_API_BASE_URL` in a local `.env` file to use a different API base URL; see
[`.env.example`](.env.example). Never include credentials in that URL. The
Compose web container and API share a host through Nginx's `/api` proxy.

The client uses the backend's `/api/pictures` API, including the authenticated
`POST /api/pictures/missing` duplicate check for uploads. It fetches original
files for the gallery because the backend does not provide a thumbnail
endpoint. Albums are listed from the authenticated, owner-scoped `/api/albums`
endpoint. Creating or editing albums and managing shares are not available in
the current backend.

For a direct cross-origin API deployment, configure `CORS_ORIGINS` in
`backend/.env` with the exact trusted browser origins. Local development only
allows the explicitly listed Vite hosts in the Quarkus dev profile.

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
The original PhotoCloud dashboard layout and Nutzer/Admin switch are retained.
The authenticated Admin view is a **Demo / Mockdaten** UI only: it has no admin
role or backend endpoints, and its users, jobs, shares, and metrics are examples.
Real admin roles and endpoints, album management, and share management remain
follow-up work. The implemented backend uses `/api/pictures`; it does not expose
`/api/photos` aliases or a thumbnail route.
