# Benutzerstories für airpx – PhotoCloud

## Als Benutzer möchte ich:

### 1. Meine Fotos organisieren und verwalten
**Weil** ich Fotos so leichter finde, sie logisch und hierarchisch ordnen kann und selbst bestimme, wer worauf Zugriff hat.

**Acceptance Criteria:**
1. Ich kann Alben erstellen, um Fotos nach Thema zu gruppieren (z. B. Urlaub, Familie, Haustiere).
2. Ich kann Alben verschachteln (z. B. „Urlaube" enthält „Strandreise 2023", das „Sonnenuntergang" enthält).
3. Ich kann jedem Album Berechtigungen zuweisen (Ansehen, Speichern, Hinzufügen, Löschen).
4. Ich kann die zugewiesenen Berechtigungen jedes Albums einsehen.

### 2. Fotos mit Freunden teilen
**Weil** ich Fotos einfach teilen und dabei Privatsphäre und Kontrolle behalten möchte.

**Acceptance Criteria:**
1. Ich kann Alben mit einzelnen Freunden teilen und ihnen Berechtigungen (Ansehen, Speichern, Hinzufügen, Löschen) vergeben.
2. Ich kann sehen, welche Freunde Zugriff auf welche Alben haben.
3. Ich kann öffentliche Alben teilen, die jeder ansehen und liken kann.
4. Ich kann Fotos oder Alben per QR-Code schnell teilen.

### 3. Fotos leicht finden und suchen
**Weil** ich Fotos schnell nach Inhalt, Details oder Text finden möchte, in einer übersichtlichen Suche.

**Acceptance Criteria:**
1. Ich kann Fotos mit KI-gestützten Tags suchen (z. B. alle Fotos mit Katzen oder aus „Beach Park").
2. Ich kann nach Metadaten suchen (Datum, Ort, Kamerainformationen).
3. Ich kann per KI-Texterkennung Fotos mit bestimmtem Text finden (z. B. „Hotel-Schild").
4. Ich sehe die Suchergebnisse in einer klaren, intuitiven Oberfläche.

### 4. KI-Funktionen zur Verwaltung nutzen
**Weil** KI Zeit spart, Fotos sinnvoll kategorisiert und Informationen ohne manuelles Taggen sichtbar macht.

**Acceptance Criteria:**
1. Meine Fotos werden automatisch nach Datum, Ort, Event und Personen organisiert.
2. Gesichter und Objekte werden automatisch erkannt (z. B. Familienmitglieder auf einem Gruppenfoto).
3. Text in Bildern wird automatisch erkannt (z. B. Schilder oder Dokumente).
4. Ich sehe die KI-Ergebnisse in einer klaren, intuitiven Oberfläche.

### 5. Auf Mobilgerät und Web zugreifen
**Weil** ich meine Fotos unterwegs, an jedem Gerät und auch offline nutzen möchte – mit konsistenter Erfahrung.

**Acceptance Criteria:**
1. Ich kann meine Fotos auf meinem Android-Gerät verwalten und ansehen.
2. Ich kann meine Fotos im Browser (Web-App) ansehen.
3. Ich kann auf dem Mobilgerät auch ohne Internetverbindung auf meine Fotos zugreifen.
4. Ich kann denselben Account auf Mobil- und Web-Plattform nutzen.

### 6. Sicherheit und Privatsphäre gewährleisten
**Weil** ich die Kontrolle über Zugriff und Daten behalten, mein Konto zusätzlich schützen und bestehende Accounts nutzen möchte.

**Acceptance Criteria:**
1. Ich kann steuern, wer meine Fotos sehen und wie er sie nutzen darf.
2. Ich kann Zwei-Faktor-Authentifizierung (2FA) einrichten.
3. Ich kann Single Sign-On (SSO) mit anderen Diensten nutzen.
4. Ich kann airpx auf meinem eigenen Server hosten und habe so volle Kontrolle.

### 7. Datenschutz und Datensicherheit gewährleisten
**Weil** ich informierte Entscheidungen treffen und sicher sein möchte, dass meine Erinnerungen privat bleiben.

**Acceptance Criteria:**
1. Ich verstehe, wie meine Daten gespeichert und genutzt werden.
2. Ich kann meine Daten von jedem Gerät aus erreichen.
3. Ich kann meine Daten jederzeit löschen oder exportieren.
4. Ich kann darauf vertrauen, dass meine Fotos sicher gespeichert und vor unbefugtem Zugriff geschützt sind.

---

## Als Freund möchte ich:

### 8. Mir zugesendete Fotos ansehen
**Weil** ich sehen möchte, was Freunde mit mir geteilt haben, informiert bleibe und meine Zugriffsrechte kenne.

**Acceptance Criteria:**
1. Ich kann Fotos aus Alben sehen, zu denen ich eingeladen wurde.
2. Ich kann in meinem Profil Fotos sehen, die Freunde mit mir geteilt haben.
3. Ich erhalte Benachrichtigungen, wenn Freunde neue Fotos oder Alben teilen.
4. Ich kann sehen, welche Fotos mir zugewiesen wurden und welche Berechtigungen ich dafür habe.

### 9. Meine eigenen Fotos teilen
**Weil** ich meine Fotos mit Freunden teilen und dabei Privatsphäre und Kontrolle behalten möchte.

**Acceptance Criteria:**
1. Ich kann Alben mit Freunden teilen und ihnen Berechtigungen (Ansehen, Speichern, Hinzufügen, Löschen) vergeben.
2. Ich kann Fotos aus Alben sehen, zu denen ich eingeladen wurde.
3. Ich kann sehen, welche Fotos ich mit Freunden geteilt habe und welche Berechtigungen diese haben.

## US-40: airpx im Web verwenden

**Status: teilweise umgesetzt.** Anmeldung, private Fotogalerie, Upload und Download sowie responsive Darstellung sind verfügbar. Alben werden nur für den angemeldeten Eigentümer aufgelistet. Alben anlegen und bearbeiten sowie Freigaben verwalten sind noch nicht implementiert; dafür fehlen Backend-Endpunkte und Berechtigungsoperationen.

Die Admin-Dashboard-Ansicht in der Web-App ist ausschließlich ein UI-Mockup. Es gibt weder Admin-Rollen noch echte Admin-Endpunkte; die dargestellten Nutzer, Jobs, Freigaben und Systemwerte sind Beispieldaten. Als Folgearbeit sind ein autorisiertes Admin-Rollenmodell und passende Admin-Endpunkte nötig. Album- und Freigabeverwaltung bleiben ebenfalls offen.
