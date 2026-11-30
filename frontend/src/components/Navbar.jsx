import { useState } from "react";
import Button from "react-bootstrap/Button";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { Link } from "react-router";
import { useNavigate } from "react-router-dom";

import logo from "../assets/logo.svg";
import ActiveButton from "./Button";
import { useAuth } from "../auth/useAuth";

function MyNavbar() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <Navbar
      expand="lg"
      className="app-navbar"
      expanded={expanded}
      onToggle={setExpanded}
    >
      <Container>
        <Navbar.Brand
          as={Link}
          to="/"
          className="d-flex align-items-center gap-2"
        >
          <img src={logo} alt="officimo" height="40" />
        </Navbar.Brand>

        {isAuthenticated && (
          <>
            <Navbar.Toggle aria-controls="basic-navbar-nav" />

            {/* Ein Klick auf einen Link oder Button klappt das Menü in schmalen Fenstern wieder zu */}
            <Navbar.Collapse
              id="basic-navbar-nav"
              onClick={() => setExpanded(false)}
            >
              {/* Schmale Fenster: Links linksbündig, Buttons untereinander in voller Breite */}
              <Nav className="ms-lg-auto align-items-lg-center pb-2 pb-lg-0">
                <Nav.Link as={Link} to="/tasks">
                  Pendenzen
                </Nav.Link>
                <Nav.Link as={Link} to="/">
                  Meetings
                </Nav.Link>

                <div className="ms-lg-3 mt-2 mt-lg-0 d-flex flex-column flex-lg-row gap-2">
                  <ActiveButton text="Neue Pendenz" to="/createTask" />

                  <ActiveButton
                    text="Neues Meeting"
                    to="/createMeeting"
                    variant="primary"
                  />
                </div>

                <Button
                  variant="light"
                  className="btn-soft ms-lg-3 mt-3 mt-lg-0"
                  onClick={handleLogout}
                >
                  Abmelden
                </Button>
              </Nav>
            </Navbar.Collapse>
          </>
        )}
      </Container>
    </Navbar>
  );
}

export default MyNavbar;
