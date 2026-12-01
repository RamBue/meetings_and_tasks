# Sitzungs-Cockpit

Webanwendung zum Verwalten von Meetings und Pendenzen. Entstanden als Abschlussarbeit zum Webengineer NDK HF (IBAW).

Heute werden Einladungen, Traktandenlisten, Protokolle und Pendenzenlisten in Word- und Excel-Dokumenten geführt. Das Sitzungs-Cockpit ersetzt das durch eine zentrale Anwendung. Der Schwerpunkt liegt auf der Verwaltung der Pendenzen: planen, überwachen und verschieben mit wenig Aufwand.

## Funktionsumfang

**Etappe 1 (Pflichtumfang)**

- Meeting-Übersicht mit farblicher Kategorisierung
- Meeting-Detailseite mit Besetzung, Protokoll, Pendenzen und Traktanden
- Pendenzen als Bausteine: hinzufügen, terminieren, bearbeiten, als erledigt markieren
- Pendenzenübersicht mit Filter (Status, Verantwortliche) und PDF-Export
- Echtzeit-Update aller Seiten ohne manuellen Reload (Socket.io)

**Zusätzlich aus Etappe 2**

- Traktanden mit Entscheiden, Informationen und Pendenzen, inklusive Löschen und Verschieben in ein anderes Meeting (nur solange das Traktandum leer ist)
- Besetzung mit Dropdown und Mehrfachauswahl
- Protokoll-PDF hochladen, Genehmigung und Korrekturen erfassen
- PDF-Export der Meeting-Detailseite als Einladung oder Protokoll

- Meetings anlegen, verschieben und löschen
- Anmeldung mit einem gemeinsamen Zugang (ein Benutzer, ein Passwort), mehrere Geräte gleichzeitig möglich

**Nicht umgesetzt**

- Slider in der Meeting-Übersicht
- Drag & Drop für Pendenzen
- Benutzerverwaltung mit mehreren Konten und Rollen, Suchfunktion (laut Projektantrag nicht Teil der Arbeit)

## Technik

| Bereich | Technik |
|---|---|
| Frontend | React 19, Vite, React Router, React Bootstrap |
| Backend | Node.js, Express 4 (ES-Module), Mongoose |
| Datenbank | MongoDB |
| Echtzeit | Socket.io |
| PDF-Export | jsPDF, jsPDF-AutoTable (im Browser) |
| Datei-Upload | Multer |
| Betrieb | Docker Compose lokal, Render in der Cloud |

## Projektstruktur

```
.
├── backend/            Express-API
│   └── src/
│       ├── config/        Datenbank, Kategorien, Socket.io
│       ├── controllers/   Logik pro Ressource
│       ├── middleware/    Datei-Upload, Prüfung der IDs
│       ├── models/        Mongoose-Modelle
│       ├── routes/        REST-Routen
│       └── server.js
├── frontend/           React-App
│   └── src/
│       ├── components/    Bausteine (Pendenz, Traktandum, Entscheid, ...)
│       ├── config/        API-Adresse, Kategorien mit Farben
│       ├── hooks/         useDataChanged (Socket.io)
│       ├── pages/         Übersicht, Detailseite, Pendenzen
│       ├── services/      Aufrufe der REST-API
│       └── utils/         PDF-Export
├── docs/               Datenmodell (Hackolade)
├── compose.yaml        Docker Compose (Backend, Frontend, MongoDB)
├── render.yaml         Deployment auf Render
└── .env.example        Vorlage für die Umgebungsvariablen
```

## Lokal starten

### Mit Docker (empfohlen)

Voraussetzung: Docker Desktop.

```bash
cp .env.example .env
docker compose up -d --build
```

Danach läuft:

- Frontend: <http://localhost:8080>
- Backend (API): <http://localhost:5002>
- MongoDB: nur im Docker-Netzwerk erreichbar, die Daten liegen im Volume `mongo-data`

Nach jeder Codeänderung muss neu gebaut werden, denn Docker kopiert den Code beim Build in das Image:

```bash
docker compose up -d --build backend frontend
```

Achtung: `docker compose down -v` löscht auch das Volume und damit alle Daten.

### Ohne Docker (Entwicklung mit Live-Reload)

Voraussetzung: Node.js 24 und eine erreichbare MongoDB.

```bash
# Backend (Port 5002)
cd backend
npm install
npm run dev

# Frontend (Port 5173), in einem zweiten Terminal
cd frontend
npm install
npm run dev
```

In der `.env` zeigt `MONGODB_URI` auf den Docker-Host `mongo`. Ohne Docker ersetzt du ihn durch deine eigene Adresse, zum Beispiel `mongodb://localhost:27017/meetings_and_tasks_db`.

## Umgebungsvariablen

| Variable | Wo | Bedeutung |
|---|---|---|
| `PORT` | Backend | Port der API, Standard `5002` |
| `MONGODB_URI` | Backend | Verbindung zur MongoDB |
| `CORS_ORIGIN` | Backend | Erlaubte Adressen des Frontends, durch Komma getrennt. Gilt auch für Socket.io |
| `AUTH_USER` | Backend | Benutzername der Anmeldung |
| `AUTH_PASSWORD_HASH` | Backend | Hash des Passworts, erzeugt mit `npm run hash-password` (siehe Abschnitt Anmeldung) |
| `JWT_SECRET` | Backend | Geheimer Text (mindestens 32 Zeichen) zum Signieren der Anmeldungen |
| `JWT_EXPIRES_IN` | Backend | Gültigkeit einer Anmeldung, Standard `7d` |
| `VITE_API_URL` | Frontend (beim Build) | Adresse des Backends, Standard `http://localhost:5002` |

`VITE_API_URL` wird beim Build in die App eingebaut. Ändert sie sich, muss das Frontend neu gebaut werden.

## Anmeldung

Die Anwendung ist durch eine Anmeldung geschützt. Es gibt einen gemeinsamen Zugang (ein Benutzer, ein Passwort), der aus den Umgebungsvariablen kommt. Mehrere Geräte können gleichzeitig mit denselben Zugangsdaten angemeldet sein, denn der Server merkt sich keine Sitzungen: Nach der Anmeldung stellt er ein signiertes Token aus (JWT, standardmässig 7 Tage gültig), das der Browser bei jeder Anfrage mitschickt.

**Zugang einrichten**

1. Passwort-Hash erzeugen (im Ordner `backend`, das Passwort wird unsichtbar eingegeben, mindestens 12 Zeichen):

   ```bash
   npm run hash-password
   ```

2. Geheimen Text für `JWT_SECRET` erzeugen:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

3. `AUTH_USER`, `AUTH_PASSWORD_HASH` und `JWT_SECRET` in die `.env` (lokal) bzw. in die Umgebungsvariablen des Backends auf Render eintragen. Fehlt einer der Werte, ist keine Anmeldung möglich.

**Wirkung**

- Alle Routen unter `/api` ausser `POST /api/auth/login` verlangen das Token im Header `Authorization: Bearer <Token>`, ebenso die Verbindung für Socket.io. `GET /api/auth/me` prüft ein Token.
- Das Passwort wird nur als scrypt-Hash gespeichert. Nach 10 Fehlversuchen sperrt das Backend die Anmeldung für die Adresse während 15 Minuten.
- Das Frontend speichert das Token im `localStorage` und meldet bei Ablauf oder Ablehnung durch das Backend automatisch ab.
- **Passwort ändern oder alle Geräte abmelden:** `AUTH_PASSWORD_HASH` bzw. `JWT_SECRET` ändern. Mit neuem `JWT_SECRET` werden alle bestehenden Anmeldungen ungültig. Bei geändertem `AUTH_USER` ebenfalls.

## REST-API

Alle Routen liegen unter `/api` und verlangen eine Anmeldung (siehe oben). Die Ressourcen Pendenzen, Meetings, Traktanden, Entscheide und Informationen bieten die üblichen Aufrufe `GET /`, `GET /:id`, `POST /`, `PUT /:id` und `DELETE /:id`.

| Pfad | Ressource | Hinweise |
|---|---|---|
| `/api/tasks` | Pendenzen | Filter: `status`, `meetingId`, `agendaItemId`, `assignedUser` |
| `/api/meetings` | Meetings | `GET /:id` liefert Meeting, fällige Pendenzen und Traktanden |
| `/api/meetings/:id/protocol` | Protokoll-PDF | `POST` lädt hoch (max. 20 MB, nur PDF), `DELETE` löscht die Datei und setzt Genehmigung und Korrekturen zurück |
| `/api/meetings/:id/protocol/download` | Protokoll-PDF | `GET` lädt herunter |
| `/api/agenda-items` | Traktanden | Filter: `meetingId` |
| `/api/decisions` | Entscheide | Filter: `meetingId`, `agendaItemId`. Die Nummer wird pro Meeting automatisch vergeben |
| `/api/informations` | Informationen | Filter: `meetingId`, `agendaItemId` |
| `/api/users` | Benutzer | `GET` und `POST` |
| `/api/categories` | Meeting-Kategorien | `GET` |

## Fehlerbehandlung

Das Backend antwortet bei Fehlern immer mit JSON und verrät nichts über Server oder Datenbank (keine Stacktraces, Pfade oder Datenbanktexte; Details stehen nur im Log):

| Status | Wann | Antwort |
|---|---|---|
| 400 | Prüffehler | `{ "message": "Validation failed", "errors": [{ "field": "title", "code": "too_short", "min": 3 }] }`. Codes: `required`, `too_short`, `too_long`, `invalid`, `invalid_format` |
| 400 | ungültiges JSON, ungültige ID oder Parameter | `{ "message": "Invalid JSON" }` bzw. `{ "message": "Invalid value", "errors": [...] }` |
| 400 / 413 | Protokoll-Upload | `{ "message": "...", "code": "not_pdf" \| "file_too_large" \| "no_file" }` |
| 401 | fehlende oder ungültige Anmeldung | `{ "message": "Unauthorized" }` |
| 404 | Eintrag oder Adresse unbekannt | `{ "message": "Not found" }` |
| 409 | Eintrag existiert schon, Traktandum nicht mehr änderbar | `{ "message": "..." }` |
| 413 | Anfrage zu gross | `{ "message": "Request too large" }` |
| 429 | zu viele Anfragen oder Anmeldeversuche | `{ "message": "Too many requests" }` |
| 500 | unerwarteter Fehler | `{ "message": "Internal server error" }` |

Im Frontend übersetzt `services/apiError.js` diese Antworten in verständliche deutsche Meldungen, zum Beispiel «Pendenz konnte nicht gespeichert werden: Titel ist zu kurz (mindestens 3 Zeichen).» Ist der Server nicht erreichbar (etwa weil er auf dem Free-Plan schläft), erscheint ein entsprechender Hinweis. Unerwartete Darstellungsfehler fängt `components/ErrorBoundary.jsx` ab und zeigt statt eines weissen Bildschirms eine Fehlerseite mit «Seite neu laden».

## Datenmodell

```
Meeting ──< AgendaItem (Traktandum) ──< Decision (Entscheid)
   │                  │             ──< Information
   │                  └────────────── < Task (Pendenz)
   └── chair, businessUnitLeads, excusedUsers, minutesBy ──> User
```

- Ein Meeting hat Titel, Kategorie, Ort, Beginn und Ende, Besetzung (Leitung, Bereichsleitung, Entschuldigte, Gäste, Protokoll) und die Angaben zum Protokoll (hochgeladene PDF, Genehmigung, Korrekturen).
- Ein Traktandum gehört zu einem Meeting und hat eine Beschreibung (Freitext, max. 500 Zeichen), Verantwortliche sowie geplante und effektive Zeiten.
- Entscheide, Informationen und Pendenzen können einem Traktandum zugeordnet sein.
- **Zuordnung der Pendenzen:** Auf der Meeting-Detailseite erscheinen unter «Fällige Pendenzen aus vorherigen Meetings» alle Pendenzen, deren Fälligkeitsdatum zwischen dem Tag nach dem letzten Meeting (egal welcher Kategorie) und dem Tag des Meetings liegt, den Meeting-Tag eingeschlossen. Gibt es kein früheres Meeting, zählt nur der Meeting-Tag. Erledigte Pendenzen werden dort nicht angezeigt, ausser sie wurden in genau diesem Meeting abgehakt: Dann merkt sich die Pendenz das Meeting (`completedInMeeting`) und bleibt dort durchgestrichen sichtbar. Wird das Häkchen entfernt, entfällt die Zuordnung. Nicht angezeigt werden ebenso die Pendenzen, die bei einem Traktandum desselben Meetings erfasst wurden (sie erscheinen nur dort). Wer das Datum ändert, verschiebt die Pendenz damit automatisch in das passende Meeting.
- **Traktandum verschieben:** Im Bearbeiten-Formular eines Traktandums steht das Meeting-Datum. Ein anderes Datum verschiebt das Traktandum in das Meeting, das an diesem Tag stattfindet. Gibt es an dem Tag kein Meeting, erscheint eine Meldung. Bei mehreren Meetings am selben Tag gilt dasjenige mit derselben Kategorie, sonst bleibt die Zuordnung offen.
- **Traktandum löschen:** Mit dem Knopf «Löschen» beim Traktandum, nach einer Rückfrage.
- **Sperre:** Verschieben und Löschen sind nur möglich, solange das Traktandum keinen Entscheid, keine Information und keine Pendenz enthält, denn dann hat das Meeting noch nicht stattgefunden. Das Backend erzwingt das (`409 Conflict`), das Frontend deaktiviert den Knopf und das Datumsfeld und erklärt den Grund.
- Ein Hackolade-Export des Datenmodells liegt in [docs](docs/). Er enthält alle Modelle (Meeting, Traktandum, Entscheid, Information, Pendenz und User) und entspricht den Mongoose-Modellen im Backend. Bei Änderungen an den Modellen muss er nachgeführt werden.

Die Kategorien mit ihren Farben stehen in `backend/src/config/categories.js` und `frontend/src/config/categories.js`.

## Echtzeit mit Socket.io

Das Backend sendet nach jedem Anlegen, Ändern oder Löschen von Pendenzen, Traktanden, Entscheiden, Informationen und Meetings das Event `data:changed` an alle verbundenen Clients:

```json
{ "entity": "task", "action": "updated", "id": "<id>" }
```

Die Seiten (Übersicht, Detailseite, Pendenzenliste) hören darauf mit dem Hook `useDataChanged` und laden ihre Daten im Hintergrund neu. Offene Eingaben gehen dabei nicht verloren.

Das Event geht bewusst an alle und nicht nur an ein Meeting, weil sich eine verschobene Pendenz auf zwei Meetings auswirkt.

## PDF-Export

Die PDFs entstehen im Browser, das Backend ist daran nicht beteiligt.

- **Pendenzenliste** (Pendenzenübersicht): Tabelle im A4-Querformat mit den aktuell gefilterten Pendenzen.
- **Einladung und Protokoll** (Meeting-Detailseite): A4 hoch, im Aufbau der Seite mit Karten, Badges und Checkboxen. Die Einladung zeigt den geplanten Ablauf, das Protokoll zusätzlich Entscheide, Informationen, Pendenzen, effektive Zeiten und die Genehmigung.

## Deployment auf Render

Das Deployment ist in `render.yaml` beschrieben. Es besteht aus zwei Diensten:

- **Backend:** Docker-Dienst (Frankfurt, Free-Plan). Umgebungsvariablen `MONGODB_URI`, `CORS_ORIGIN`, `AUTH_USER`, `AUTH_PASSWORD_HASH` und `JWT_SECRET`. `CORS_ORIGIN` muss die Adressen des Frontends enthalten, auch eigene Domains.
- **Frontend:** statische Seite. Build mit `npm ci && npm run build`, Umgebungsvariable `VITE_API_URL`. Alle Pfade werden auf `index.html` umgeleitet.

Render baut nach einem Push auf `main` automatisch neu, sofern `autoDeploy` im Dashboard aktiv ist.

Zu beachten:

- Auf dem Free-Plan schläft das Backend nach einer Weile ein. Die erste Anfrage danach dauert etwa eine halbe Minute.
- Hochgeladene Protokoll-PDFs liegen im Dateisystem des Backends. Auf Render ist dieses nicht dauerhaft, die Dateien gehen bei einem neuen Deploy verloren. Für den dauerhaften Betrieb braucht es einen persistenten Datenträger oder einen Objektspeicher.
- Wenn die `package.json` im Frontend oder Backend geändert wird, muss die `package-lock.json` dazu passen, sonst scheitert `npm ci` im Build. Am sichersten erzeugt man sie mit derselben npm-Version wie im Build (Node 24).

## Entwicklung

```bash
cd frontend
npm run lint     # ESLint
npm run build    # Produktions-Build
```

Automatisierte Tests gibt es nicht. Die Abläufe aus Etappe 1 werden manuell geprüft.
