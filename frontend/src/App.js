import React, { useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import './styles/design-system.css';
import './styles/responsive.css';
import './styles/performance.css';
import { ToastProvider } from './components/Toast/ToastContainer';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import ConnectionStatus from './components/ConnectionStatus/ConnectionStatus';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RoleBasedDashboard from './pages/RoleBasedDashboard';
import ProtectedRoute from './utils/ProtectedRoute';
import CreateCoursePage from './pages/CreateCoursePage';
import AdminDashboard from './pages/AdminDashboard';
import ManageUsers from './pages/ManageUsers';
import ManageCourses from './pages/ManageCourses';
import CourseListPage from './pages/CourseListPage';
import MyCoursesPage from './pages/MyCoursesPage';
import MyLearningPage from './pages/MyLearningPage';
import UserProfilePage from './pages/UserProfilePage';
import SettingsPage from './pages/SettingsPage';
import CourseAnalytics from './pages/CourseAnalytics';
import CoursePlayer from './pages/CoursePlayer';
import CourseDetailPage from './pages/CourseDetailPage';
import SubscriptionPage from './pages/SubscriptionPage';
import PaymentHistoryPage from './pages/PaymentHistoryPage';
import InstructorRevenuePage from './pages/InstructorRevenuePage';
import { initializeSocket, disconnectSocket } from './services/socketService';
import { loginSuccess } from './store/authSlice';

const App = () => {
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.auth);

  // Restore auth state from localStorage on app load
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    
    if (storedUser && storedToken && !user) {
      dispatch(loginSuccess({
        user: JSON.parse(storedUser),
        token: storedToken
      }));
    }
  }, [dispatch, user]);

  // Initialize socket when user is authenticated
  useEffect(() => {
    if (user && token) {
      initializeSocket();
    }

    return () => {
      if (!user) {
        disconnectSocket();
      }
    };
  }, [user, token]);

  return (
    <ErrorBoundary>
      <ToastProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Admin Routes - Protected */}
            <Route path="/admin" element={
              <ProtectedRoute role="Admin">
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin/users" element={
              <ProtectedRoute role="Admin">
                <ManageUsers />
              </ProtectedRoute>
            } />
            <Route path="/admin/courses" element={
              <ProtectedRoute role="Admin">
                <ManageCourses />
              </ProtectedRoute>
            } />

            {/* Protected Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <RoleBasedDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/create-course"
              element={
                <ProtectedRoute role="Instructor">
                  <CreateCoursePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses"
              element={
                <ProtectedRoute>
                  <CourseListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/:courseId"
              element={
                <ProtectedRoute>
                  <CourseDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-courses"
              element={
                <ProtectedRoute>
                  <MyCoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-learning"
              element={
                <ProtectedRoute>
                  <MyLearningPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <UserProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/:courseId/analytics"
              element={
                <ProtectedRoute role="Instructor">
                  <CourseAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learn/:courseId/:sectionIndex/:lessonIndex"
              element={
                <ProtectedRoute>
                  <CoursePlayer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/subscription"
              element={
                <ProtectedRoute>
                  <SubscriptionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payment-history"
              element={
                <ProtectedRoute>
                  <PaymentHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/instructor/revenue"
              element={
                <ProtectedRoute role="Instructor">
                  <InstructorRevenuePage />
                </ProtectedRoute>
              }
            />
          </Routes>
          
          {/* Connection Status Indicator */}
          {user && <ConnectionStatus />}
        </Router>
      </ToastProvider>
    </ErrorBoundary>
  );
};

export default App;
