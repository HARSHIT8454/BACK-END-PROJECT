import { NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  FileText,
  BookOpen,
  UserCircle,
  BarChart3,
  LogOut,
  GraduationCap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/drives" className="brand">
          <GraduationCap size={24} />
          <span>Campus Placement Helper</span>
        </NavLink>

        {user ? (
          <>
            <nav className="nav-links">
              <NavLink to="/drives" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Briefcase size={16} />
                Drives
              </NavLink>

              {user.role === 'student' && (
                <NavLink
                  to="/applications"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <FileText size={16} />
                  My Applications
                </NavLink>
              )}

              <NavLink to="/prep" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <BookOpen size={16} />
                Interview Prep
              </NavLink>

              {user.role === 'admin' && (
                <NavLink
                  to="/analytics"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <BarChart3 size={16} />
                  TPO Analytics
                </NavLink>
              )}

              <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <UserCircle size={16} />
                Profile
              </NavLink>
            </nav>

            <div className="nav-user">
              <span className="badge badge-primary">
                {user.name} ({user.role === 'admin' ? 'TPO' : user.branch})
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                <LogOut size={14} />
                Logout
              </button>
            </div>
          </>
        ) : (
          <div className="nav-links">
            <NavLink to="/login" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Login
            </NavLink>
            <NavLink to="/register" className="btn btn-primary btn-sm">
              Register
            </NavLink>
          </div>
        )}
      </div>
    </header>
  );
}
