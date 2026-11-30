import { useState } from "react";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Stack from "react-bootstrap/Stack";
import Modal from "react-bootstrap/Modal";
import {
  updateMeeting,
  uploadProtocol,
  downloadProtocol,
  deleteProtocol,
} from "../services/meetingService";
import { errorMessage } from "../services/apiError";

function ProtokollBaustein({ meeting, onSaved }) {
  const [isEditing, setIsEditing] = useState(false);
  const [corrections, setCorrections] = useState(
    meeting.protocolCorrections || "",
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    setCorrections(meeting.protocolCorrections || "");
    setError("");
  };

  const handleCancel = () => {
    resetForm();
    setIsEditing(false);
  };

  const handleDownload = async () => {
    setError("");

    try {
      await downloadProtocol(meeting._id, meeting.protocolOriginalName);
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Protokoll konnte nicht heruntergeladen werden"));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError("");

    try {
      await deleteProtocol(meeting._id);
      setShowDelete(false);
      onSaved();
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Protokoll konnte nicht gelöscht werden"));
      setShowDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await updateMeeting(meeting._id, { protocolCorrections: corrections });
      setIsEditing(false);
      onSaved();
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Angaben konnten nicht gespeichert werden"));
    } finally {
      setSaving(false);
    }
  };

  const toggleApproved = async () => {
    try {
      await updateMeeting(meeting._id, {
        protocolApproved: !meeting.protocolApproved,
      });
      onSaved();
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Genehmigung konnte nicht gespeichert werden"));
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      await uploadProtocol(meeting._id, file);
      onSaved();
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "PDF konnte nicht hochgeladen werden"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  if (!isEditing) {
    return (
      <Card className="mb-4">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-start mb-3">
            <h4 className="mb-0">Protokoll des letzten Meetings</h4>
            <Button
              variant="light"
              className="btn-soft"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              Bearbeiten
            </Button>
          </div>

          <Stack gap={3}>
            <div>
              <strong>Dokument:</strong>{" "}
              {meeting.protocolOriginalName ? (
                <>
                  <Button
                    variant="link"
                    className="p-0 align-baseline"
                    onClick={handleDownload}
                  >
                    {meeting.protocolOriginalName}
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    className="ms-3"
                    onClick={() => {
                      setError("");
                      setShowDelete(true);
                    }}
                  >
                    Löschen
                  </Button>
                </>
              ) : (
                "–"
              )}
            </div>

            <Form.Group>
              <Form.Label className="mb-1">
                {meeting.protocolOriginalName
                  ? "PDF ersetzen"
                  : "PDF hochladen"}
              </Form.Label>
              <Form.Control
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                disabled={uploading}
              />
            </Form.Group>

            <Form.Check
              type="checkbox"
              id={`protokoll-genehmigt-${meeting._id}`}
              label="Protokoll genehmigt"
              checked={!!meeting.protocolApproved}
              onChange={toggleApproved}
              className="check-neutral"
            />

            <div>
              <strong>Korrekturen / Präzisierungen:</strong>
              <div>{meeting.protocolCorrections || "–"}</div>
            </div>
          </Stack>

          {error && <div className="text-danger mt-2">{error}</div>}
        </Card.Body>

        <Modal
          show={showDelete}
          onHide={() => setShowDelete(false)}
          centered
          className="text-body"
        >
          <Modal.Header closeButton>
            <Modal.Title>Protokoll löschen</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p>
              Möchten Sie das Protokoll{" "}
              <strong>{meeting.protocolOriginalName}</strong> wirklich löschen?
            </p>
            <p className="mb-0">
              Die hochgeladene Datei wird endgültig gelöscht. Auch die
              Genehmigung und die Korrekturen / Präzisierungen werden
              zurückgesetzt.
            </p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="danger" onClick={handleDelete} disabled={deleting}>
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
      </Card>
    );
  }

  return (
    <Card className="mb-4">
      <Card.Body>
        <h4 className="mb-3">Protokoll des letzten Meetings</h4>

        <Form onSubmit={handleSave}>
          <Form.Group className="mb-3">
            <Form.Label>Korrekturen / Präzisierungen</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={corrections}
              onChange={(e) => setCorrections(e.target.value)}
            />
          </Form.Group>

          {error && <div className="text-danger mb-2">{error}</div>}

          <div className="d-flex gap-2">
            <Button type="submit" variant="primary" disabled={saving}>
              Speichern
            </Button>
            <Button variant="outline-secondary" onClick={handleCancel}>
              Abbrechen
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}

export default ProtokollBaustein;
