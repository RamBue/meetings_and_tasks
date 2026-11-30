import { useCallback, useEffect, useState } from "react";
import Container from "react-bootstrap/Container";
import { Link } from "react-router";
import MeetingOverview from "./MeetingOverview";
import { getMeetings } from "../services/meetingService";
import { useDataChanged } from "../hooks/useDataChanged";
import { errorMessage } from "../services/apiError";

// So viele anstehende Meetings werden höchstens gezeigt
const MAX_MEETINGS = 6;

// Übersicht der anstehenden Meetings am Ende der Meeting-Details. Sie gehört
// nicht zum angezeigten Meeting und hebt sich deshalb mit einem eigenen
// Hintergrund über die ganze Seitenbreite ab.
function AnstehendeMeetingsBaustein({ currentMeetingId }) {
  const [meetings, setMeetings] = useState([]);
  const [error, setError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  // Löst ein erneutes Laden aus
  const loadMeetings = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;

    getMeetings()
      .then((data) => {
        if (cancelled) return;
        setMeetings(data);
        setError("");
      })
      .catch((err) => {
        console.error("Fehler beim Laden der anstehenden Meetings:", err);
        if (!cancelled) {
          setError(errorMessage(err, "Meetings konnten nicht geladen werden"));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Echtzeit-Update
  useDataChanged(loadMeetings);

  // Anstehend: noch nicht zu Ende und nicht das Meeting, das gerade offen ist.
  // Die Liste des Backends ist bereits nach Beginn sortiert.
  const now = new Date();
  const upcoming = meetings.filter(
    (meeting) =>
      meeting._id !== currentMeetingId && new Date(meeting.endsAt) >= now,
  );

  return (
    <section className="upcoming-band" aria-labelledby="upcoming-meetings">
      <Container>
        <h4 id="upcoming-meetings" className="mb-1">
          Anstehende Meetings
        </h4>
        <p className="text-muted mb-4">
          Übersicht aller kommenden Meetings. Sie gehört nicht zum Meeting
          oben.
        </p>

        {error && (
          <div className="text-danger mb-3" role="alert">
            {error}
          </div>
        )}

        {!error && (
          <>
            <MeetingOverview
              meetings={upcoming.slice(0, MAX_MEETINGS)}
              emptyText="Keine weiteren Meetings geplant."
            />

            {upcoming.length > MAX_MEETINGS && (
              <p className="mt-4 mb-0">
                <Link to="/">Alle Meetings anzeigen</Link>
              </p>
            )}
          </>
        )}
      </Container>
    </section>
  );
}

export default AnstehendeMeetingsBaustein;
