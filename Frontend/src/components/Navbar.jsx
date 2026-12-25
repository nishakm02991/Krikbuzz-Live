
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  Home,
  Radio,
  CalendarDays,
  ClipboardList,
  MessageSquare,
  Trophy,
  Users,
  UserRound,
  BrainCircuit,
  Target,
  Menu,
  X,
  Search,
  LogOut,
  ChevronDown,
  History,
  BarChart3,
  Tv,
  Medal,
} from "lucide-react";

import NotificationButton from "./NotificationButton";
import { useAuth } from "../context/AuthContext";

const navigation = [
  { label: "Home", path: "/", icon: Home },
  { label: "Live Matches", path: "/matches", icon: Radio },
  { label: "Live Watch", path: "/watch", icon: Tv },
  { label: "Upcoming Matches", path: "/upcoming", icon: CalendarDays },
  { label: "Scorecard", path: "/scorecard", icon: ClipboardList },
  { label: "Commentary", path: "/commentary", icon: MessageSquare },
  { label: "Teams", path: "/teams", icon: Users },
  { label: "Players", path: "/players", icon: UserRound },
  { label: "Rankings", path: "/rankings", icon: Trophy },
  { label: "Leaderboard", path: "/leaderboard", icon: Medal },
  { label: "Predictions", path: "/predictions", icon: Target },
  { label: "AI Assistant", path: "/ai-assistant", icon: BrainCircuit },
  { label: "Fan Community", path: "/community", icon: Users },
  { label: "Profile", path: "/profile", icon: UserRound },
];

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const isLoggedIn = Boolean(
    localStorage.getItem("krikbuzz_token")
  );

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate("/login");
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const query = searchValue.trim();

    if (query) {
      navigate(`/matches?search=${encodeURIComponent(query)}`);
      setSearchValue("");
      setMenuOpen(false);
      setProfileOpen(false);
    }
  };

  const closeMenu = () => setMenuOpen(false);

  const navigateFromProfile = (path) => {
    setProfileOpen(false);
    navigate(path);
  };

  return (
    <>
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <Activity size={34} />

          <div>
            <strong>Krikbuzz</strong>
            <span>Live</span>
          </div>

          <button
            type="button"
            className="sidebar-close"
            aria-label="Close navigation"
            onClick={closeMenu}
          >
            <X size={22} />
          </button>
        </div>

        <nav className="sidebar-navigation">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              onClick={closeMenu}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}

          {isLoggedIn && user?.role === "ADMIN" && (
            <NavLink
              to="/admin"
              onClick={closeMenu}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <BarChart3 size={18} />
              <span>Admin Dashboard</span>
            </NavLink>
          )}

          <NavLink
            to="/replay"
            onClick={closeMenu}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <History size={18} />
            <span>Historical Replay</span>
          </NavLink>
        </nav>

        <div className="sidebar-premium">
          <Trophy size={25} />
          <strong>Go Premium</strong>
          <p>Unlock advanced cricket features.</p>

          <button
            type="button"
            onClick={() => navigate("/register")}
          >
            Upgrade Now
          </button>
        </div>

        <div className="sidebar-footer">
          <span>You are in the game!</span>
          <small>© Krikbuzz Live</small>
        </div>
      </aside>

      {menuOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close menu"
          onClick={closeMenu}
        />
      )}

      <header className="top-header">
        <button
          type="button"
          className="mobile-menu"
          aria-label="Open navigation"
          onClick={() => setMenuOpen(true)}
        >
          <Menu size={24} />
        </button>

        <form className="header-search" onSubmit={handleSearch}>
          <Search size={18} />

          <input
            type="search"
            placeholder="Search for matches, teams, or players..."
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            aria-label="Search matches, teams or players"
          />
        </form>

        <div className="header-actions">
          <div className="header-live-indicator">
            <span />
            Live
          </div>

          {isLoggedIn && <NotificationButton />}

          <div className="profile-menu">
            <button
              type="button"
              className="profile-trigger"
              onClick={() =>
                setProfileOpen((previous) => !previous)
              }
              aria-expanded={profileOpen}
              aria-label="Toggle profile menu"
            >
              <span className="profile-avatar">
                <UserRound size={17} />
              </span>

              <span className="profile-name">
                {user ? "Nisha Mishra" : "Guest"}
              </span>

              <ChevronDown size={15} />
            </button>

            {profileOpen && (
              <div className="profile-dropdown">
                {isLoggedIn ? (
                  <>
                    <div className="profile-dropdown-info">
                      <strong>Nisha Mishra</strong>
                      <span>
                        {user?.email || "Krikbuzz Member"}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigateFromProfile("/profile")
                      }
                    >
                      <UserRound size={16} />
                      My Profile
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                    >
                      <LogOut size={16} />
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        navigateFromProfile("/login")
                      }
                    >
                      Login
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigateFromProfile("/register")
                      }
                    >
                      Sign Up
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

export default Navbar;
