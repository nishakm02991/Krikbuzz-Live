
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./routes/ProtectedRoute";

// Main Pages
import Home from "./pages/Home";
import Matches from "./pages/Matches";
import Upcoming from "./pages/Upcoming";
import Scorecard from "./pages/Scorecard";
import LiveMatch from "./pages/LiveMatch";
import LiveWatch from "./pages/LiveWatch";
import Commentary from "./pages/Commentary";

// Cricket Information Pages
import Teams from "./pages/Teams";
import Players from "./pages/Players";
import Rankings from "./pages/Rankings";

// AI and Community Pages
import AIPredictions from "./pages/AIPredictions";
import AIAssistant from "./pages/AIAssistant";
import AIMatchCentre from "./pages/AIMatchCentre";
import Community from "./pages/Community";

// User Pages
import LeaderboardPage from "./pages/LeaderboardPage";
import Profile from "./pages/Profile";

// Replay Pages
import HistoricalReplay from "./pages/HistoricalReplay";
import ReplayPlayer from "./pages/ReplayPlayer";

// Authentication Pages
import Login from "./pages/Login";
import Register from "./pages/Register";

// Admin
import AdminDashboard from "./pages/AdminDashboard";

// Legal Pages
import PrivacyPolicy from "./pages/PrivacyPolicy";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />

            {/* Matches */}
            <Route path="/matches" element={<Matches />} />
            <Route path="/upcoming" element={<Upcoming />} />
            <Route path="/live/:matchId" element={<LiveMatch />} />

            {/* Live Watch - Video, Commentary and Highlights */}
            <Route path="/watch" element={<LiveWatch />} />

            {/* Scorecard */}
            <Route path="/scorecard" element={<Scorecard />} />
            <Route
              path="/scorecard/real/:matchId"
              element={<Scorecard />}
            />
            <Route
              path="/scorecard/demo/:matchId"
              element={<Scorecard />}
            />

            {/* Commentary */}
            <Route path="/commentary" element={<Commentary />} />

            {/* Cricket Information */}
            <Route path="/teams" element={<Teams />} />
            <Route path="/players" element={<Players />} />
            <Route path="/rankings" element={<Rankings />} />

            {/* Leaderboard */}
            <Route path="/leaderboard" element={<LeaderboardPage />} />

            {/* AI Features */}
            <Route path="/predictions" element={<AIPredictions />} />
            <Route path="/ai-assistant" element={<AIAssistant />} />
            <Route
              path="/ai-match/:matchId"
              element={<AIMatchCentre />}
            />

            {/* Fan Community */}
            <Route path="/community" element={<Community />} />

            {/* User Profile */}
            <Route path="/profile" element={<Profile />} />

            {/* Historical Replay */}
            <Route path="/replay" element={<HistoricalReplay />} />
            <Route path="/replay/:matchId" element={<ReplayPlayer />} />
          </Route>

          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Public Privacy Policy */}
          <Route
            path="/privacy-policy"
            element={<PrivacyPolicy />}
          />

          {/* Admin Protected Route */}
          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
