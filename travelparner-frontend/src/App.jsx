import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
const Login = lazy(() => import('./components/Login.jsx'));
const Register = lazy(() => import('./components/Register.jsx'));
const Dashboard = lazy(() => import('./components/Dashboard.jsx'));
const TripList = lazy(() => import('./components/TripList.jsx'));
const TripForm = lazy(() => import('./components/TripForm.jsx'));
const TripDetail = lazy(() => import('./components/TripDetail.jsx'));
const Destinations = lazy(() => import('./components/Destinations.jsx'));
const DestinationDetail = lazy(() => import('./components/DestinationDetail.jsx'));
const TravelGuide = lazy(() => import('./components/TravelGuide.jsx'));
const PlaceExplorer = lazy(() => import('./components/PlaceExplorer.jsx'));
const SavedPlaces = lazy(() => import('./components/SavedPlaces.jsx'));
const AnalyticsDashboard = lazy(() => import('./components/AnalyticsDashboard.jsx'));
const Profile = lazy(() => import('./components/Profile.jsx'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard.jsx'));
const ForgotPassword = lazy(() => import('./components/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('./components/ResetPassword.jsx'));
const PublicTripView = lazy(() => import('./components/PublicTripView.jsx'));
import AiAssistant from './components/AiAssistant';
import InstallPwaPrompt from './components/InstallPwaPrompt';
import './App.css';

/**
 * PrivateRoute — redirects to /login if not authenticated.
 */
const PrivateRoute = ({ children }) => {
  const { currentUser } = useAuth();
  return currentUser ? children : <Navigate to="/login" replace />;
};

/**
 * PublicRoute — redirects to /dashboard if already authenticated.
 */
const PublicRoute = ({ children }) => {
  const { currentUser } = useAuth();
  return currentUser ? <Navigate to="/dashboard" replace /> : children;
};

const FloatingAiAssistant = () => {
  const { pathname } = useLocation();
  return pathname === '/ai-guide' ? null : <AiAssistant />;
};

/**
 * Root App component — wraps everything in AuthProvider and Router.
 */
function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
        <Suspense fallback={<div role="status" aria-live="polite">Loading page...</div>}>
        <Routes>
          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Public routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <ForgotPassword />
              </PublicRoute>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicRoute>
                <ResetPassword />
              </PublicRoute>
            }
          />
          <Route
            path="/trips/share/:token"
            element={<PublicTripView />}
          />

          {/* Protected routes */}
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />

          {/* User Profile */}
          <Route
            path="/profile"
            element={
              <PrivateRoute>
                <Profile />
              </PrivateRoute>
            }
          />

          {/* Admin Dashboard */}
          <Route
            path="/admin"
            element={
              <PrivateRoute>
                <AdminDashboard />
              </PrivateRoute>
            }
          />

          {/* Trip routes */}
          <Route
            path="/trips"
            element={
              <PrivateRoute>
                <TripList />
              </PrivateRoute>
            }
          />
          <Route
            path="/trips/new"
            element={
              <PrivateRoute>
                <TripForm />
              </PrivateRoute>
            }
          />
          <Route
            path="/trips/:id"
            element={
              <PrivateRoute>
                <TripDetail />
              </PrivateRoute>
            }
          />
          <Route
            path="/trips/:id/edit"
            element={
              <PrivateRoute>
                <TripForm />
              </PrivateRoute>
            }
          />

          {/* Destinations */}
          <Route
            path="/destinations"
            element={
              <PrivateRoute>
                <Destinations />
              </PrivateRoute>
            }
          />
          <Route
            path="/destinations/:id"
            element={
              <PrivateRoute>
                <DestinationDetail />
              </PrivateRoute>
            }
          />
          <Route
            path="/ai-guide"
            element={
              <PrivateRoute>
                <TravelGuide />
              </PrivateRoute>
            }
          />
          <Route
            path="/places"
            element={
              <PrivateRoute>
                <PlaceExplorer />
              </PrivateRoute>
            }
          />
          <Route
            path="/saved-places"
            element={
              <PrivateRoute>
                <SavedPlaces />
              </PrivateRoute>
            }
          />

          {/* Analytics */}
          <Route
            path="/analytics"
            element={
              <PrivateRoute>
                <AnalyticsDashboard />
              </PrivateRoute>
            }
          />

          {/* 404 fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        </Suspense>
        <FloatingAiAssistant />
        <InstallPwaPrompt />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
