import { useState } from "react";
import Table from "react-bootstrap/Table";
import Container from "react-bootstrap/Container";
import Form from "react-bootstrap/Form";
import Card from "react-bootstrap/Card";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Button from "react-bootstrap/Button";
import { FaEdit } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../config/api";
import { apiFetch } from "../services/apiFetch";
import { apiError, errorMessage } from "../services/apiError";

function TasksTable({ tasks, loadTasks }) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const handleEdit = (task) => {
    navigate(`/tasks/${task._id}/edit`);
  };
  const toggleTaskStatus = async (task) => {
    setError("");

    try {
      const newStatus = task.status === "done" ? "open" : "done";

      const response = await apiFetch(
        `${API_BASE_URL}/api/tasks/${task._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        },
      );

      if (!response.ok) {
        throw await apiError(response, "Status konnte nicht aktualisiert werden");
      }

      loadTasks();
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Status konnte nicht aktualisiert werden"));
    }
  };
  return (
    <Container className="mt-4">
      {error && (
        <div className="text-danger mb-2" role="alert">
          {error}
        </div>
      )}
      {/* Schmale Fenster: jede Pendenz als Karte, die Felder untereinander */}
      <Row xs={1} md={2} className="g-3 d-lg-none">
        {tasks.map((task) => {
          const isDone = task.status === "done";

          return (
            <Col key={task._id}>
              <Card className="h-100">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
                    <h5
                      className={`mb-0 ${isDone ? "text-decoration-line-through" : ""}`}
                    >
                      {task.title}
                    </h5>
                    <Form.Check
                      type="checkbox"
                      id={`task-done-${task._id}`}
                      label="Erledigt"
                      checked={isDone}
                      onChange={() => toggleTaskStatus(task)}
                      className="check-accent flex-shrink-0"
                    />
                  </div>

                  <dl
                    className={`task-card-fields mb-3 ${isDone ? "text-decoration-line-through" : ""}`}
                  >
                    <dt>Kategorie</dt>
                    <dd>{task.category}</dd>

                    <dt>Verantwortlich</dt>
                    <dd>{task.assignedUser}</dd>

                    <dt>Fällig am</dt>
                    <dd>{new Date(task.dueDate).toLocaleDateString("de-CH")}</dd>

                    <dt>Erstellt am</dt>
                    <dd>{new Date(task.createdAt).toLocaleDateString("de-CH")}</dd>

                    {task.description && (
                      <>
                        <dt>Beschreibung</dt>
                        <dd>{task.description}</dd>
                      </>
                    )}
                  </dl>

                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => handleEdit(task)}
                  >
                    <FaEdit className="me-1" /> Bearbeiten
                  </Button>
                </Card.Body>
              </Card>
            </Col>
          );
        })}
      </Row>

      <Table striped bordered hover size="sm" className="d-none d-lg-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Erstellt am</th>
            <th>Kategorie</th>
            <th>Titel</th>
            <th>Beschreibung</th>
            <th>Verantwortlich</th>
            <th>Fällig am</th>
            <th className="text-center">Bearbeiten</th>
            <th className="text-center">Erledigt</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task, index) => (
            <tr
              key={task._id}
              className={
                task.status === "done" ? "text-decoration-line-through" : ""
              }
            >
              <td>{index + 1}</td>

              <td>{new Date(task.createdAt).toLocaleDateString("de-CH")}</td>

              <td>{task.category}</td>
              <td>{task.title}</td>
              <td>{task.description}</td>
              <td>{task.assignedUser}</td>
              <td>{new Date(task.dueDate).toLocaleDateString("de-CH")}</td>
              {/* Oben ausgerichtet (auf Höhe der ersten Textzeile), waagrecht zentriert */}
              <td className="text-center align-top">
                <FaEdit
                  className="d-block mx-auto mt-1"
                  style={{ cursor: "pointer" }}
                  onClick={() => handleEdit(task)}
                />
              </td>
              <td className="text-center align-top">
                <Form.Check
                  type="checkbox"
                  checked={task.status === "done"}
                  onChange={() => toggleTaskStatus(task)}
                  className="check-accent check-center mt-1"
                  aria-label="Erledigt"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Container>
  );
}

export default TasksTable;
