import { Link, NavLink } from "react-router-dom";
import "../styles/navbar.css";

function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Brand on the left */}
        <Link to="/" className="navbar-brand">
         
<span className="brand-icon">
  <span className="brand-c">C</span>
  <sub className="brand-h">H</sub>
</span>

          <span className="brand-name">
            Campus<span>Hire</span>
          </span>
        </Link>

        {/* Navigation links on the right */}
        <div className="navbar-links">
          <NavLink to="/" end className="nav-link">
            Home
          </NavLink>

          <NavLink to="/companies" className="nav-link">
            Companies
          </NavLink>

          <NavLink to="/jobs" className="nav-link">
            Jobs
          </NavLink>

          <NavLink to="/login" className="nav-link nav-login">
            Login
          </NavLink>

          <NavLink to="/register" className="nav-link nav-register">
            Register
          </NavLink>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;