import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Signup from "./components/Signup";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import AdminLayout from "./components/AdminLayout";
import { MembersPage, SubscriptionsPage, GymTrafficPage, ArticlesPage, SettingsPage, AttendancePage, LeaderboardPage } from "./pages";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        
        {/* Admin Dashboard Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="subscriptions" element={<SubscriptionsPage />} />
          <Route path="traffic" element={<GymTrafficPage />} />
          <Route path="articles" element={<ArticlesPage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="leaderboard" element={<LeaderboardPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        
        {/* Legacy route - redirect to new admin dashboard */}
        <Route path="/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="*" element={<Login />} />
      </Routes>
    </Router>
  );
}

export default App;
