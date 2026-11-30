import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import { deleteMeeting, updateMeeting } from "../services/meetingService";
import { errorMessage } from "../services/apiError";

function formatDateTime(date) {
  return new Date(date).toLocaleString("de-CH", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// datetime-local erwartet "JJJJ-MM-TTThh:mm" in der lokalen Zeit
function toDateTimeLocal(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Stiftsymbol: macht den Titel bzw. den Ort im Bearbeiten-Modus änderbar
function PencilButton({ label, onClick }) {
  return (
    <button
      type="button"
      className="btn btn-link text-white p-0 ms-2 align-baseline"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 16 16"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325" />
      </svg>
    </button>
  );
}

function MeetingKopfBaustein({ meeting, agendaItemCount, onSaved }) {
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [editTitle, setEditTitle] = useState(false);
  const [editLocation, setEditLocation] = useState(false);

  const handleEdit = () => {
    setTitle(meeting.title || "");
    setLocation(meeting.location || "");
    setEditTitle(false);
    setEditLocation(false);
    setStartsAt(toDateTimeLocal(meeting.startsAt));
    setEndsAt(toDateTimeLocal(meeting.endsAt));
    setError("");
    setIsEditing(true);
  };

  const handleCancel = () => {
    setError("");
    setEditTitle(false);
    setEditLocation(false);
    setIsEditing(false);
  };

  // Beim Verschieben des Beginns wandert das Ende mit, die Dauer bleibt gleich
  const handleStartChange = (value) => {
    if (value && startsAt && endsAt) {
      const duration = new Date(endsAt) - new Date(startsAt);
      if (duration > 0) {
        setEndsAt(toDateTimeLocal(new Date(value).getTime() + duration));
      }
    }
    setStartsAt(value);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");

    if (title.trim().length < 3) {
      setError("Der Titel muss mindestens 3 Zeichen lang sein");
      setEditTitle(true);
      return;
    }

    if (new Date(endsAt) <= new Date(startsAt)) {
      setError("Das Ende muss nach dem Beginn liegen");
      return;
    }

    setSaving(true);

    try {
      await updateMeeting(meeting._id, {
        title: title.trim(),
        location: location.trim(),
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
      });
      setEditTitle(false);
      setEditLocation(false);
      setIsEditing(false);
      onSaved();
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Meeting konnte nicht gespeichert werden"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setError("");
    setSaving(true);

    try {
      await deleteMeeting(meeting._id);
      navigate("/");
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Meeting konnte nicht gelöscht werden"));
      setSaving(false);
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-start">
        <div className="flex-grow-1 me-3">
          {isEditing && editTitle ? (
            <Form.Control
              type="text"
              size="lg"
              className="mb-1"
              aria-label="Titel"
              placeholder="Titel eingeben"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              minLength={3}
              required
              autoFocus
            />
          ) : (
            <h2>
              {isEditing ? title : meeting.title}
              {isEditing && (
                <PencilButton
                  label="Titel bearbeiten"
                  onClick={() => setEditTitle(true)}
                />
              )}
            </h2>
          )}

          {!isEditing && (
            <p className="text-white mb-1">
              {formatDateTime(meeting.startsAt)} &ndash;{" "}
              {formatDateTime(meeting.endsAt)}
            </p>
          )}

          {isEditing && editLocation ? (
            <Form.Control
              type="text"
              aria-label="Ort"
              placeholder="Ort eingeben"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              autoFocus
            />
          ) : (
            <p className="text-white mb-0">
              {(isEditing ? location : meeting.location) || "Kein Ort erfasst"}
              {isEditing && (
                <PencilButton
                  label="Ort bearbeiten"
                  onClick={() => setEditLocation(true)}
                />
              )}
            </p>
          )}
        </div>

        {!isEditing && (
          <Button
            variant="light"
            className="btn-soft btn-kopf-edit"
            size="sm"
            onClick={handleEdit}
          >
            Bearbeiten
          </Button>
        )}
      </div>

      {isEditing && (
        <Form onSubmit={handleSave} className="mt-3">
          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Neuer Beginn</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => handleStartChange(e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Neues Ende</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={endsAt}
                  min={startsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  required
                />
              </Form.Group>
            </Col>
          </Row>

          <small className="text-white d-block mb-3">
            Titel und Ort änderst du über das Stiftsymbol. Die Dauer bleibt
            gleich, wenn du nur den Beginn änderst. Die fälligen Pendenzen
            richten sich nach dem neuen Datum.
          </small>

          {error && (
            <div className="bg-white text-danger rounded px-2 py-1 mb-3 d-inline-block">
              {error}
            </div>
          )}

          <div className="d-flex justify-content-between flex-wrap gap-2">
            <div className="d-flex gap-2">
              <Button type="submit" variant="light" disabled={saving}>
                Speichern
              </Button>
              <Button variant="outline-light" onClick={handleCancel}>
                Abbrechen
              </Button>
            </div>

            <Button
              variant="outline-light"
              onClick={() => {
                setError("");
                setShowDelete(true);
              }}
            >
              Meeting löschen
            </Button>
          </div>
        </Form>
      )}

      <Modal
        show={showDelete}
        onHide={() => setShowDelete(false)}
        centered
        className="text-body"
      >
        <Modal.Header closeButton>
          <Modal.Title>Meeting löschen</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            Möchtest du das Meeting <strong>{meeting.title}</strong> wirklich
            löschen?
          </p>
          <p className="mb-0">
            Folgendes wird endgültig gelöscht: {agendaItemCount}{" "}
            {agendaItemCount === 1 ? "Traktandum" : "Traktanden"} mit allen
            Entscheiden und Informationen sowie das hochgeladene Protokoll.
            Pendenzen bleiben erhalten.
          </p>

          {error && <div className="text-danger mt-3">{error}</div>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>
            Endgültig löschen
          </Button>
          <Button
            variant="outline-secondary"
            onClick={() => setShowDelete(false)}
          >
            Abbrechen
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default MeetingKopfBaustein;
