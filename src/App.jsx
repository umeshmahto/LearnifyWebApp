import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from './Dashboard/components/Sidebar';
import Header from './Dashboard/components/Header';
import Courses from './Dashboard/pages/Courses/Courses';
import Batches from './Dashboard/pages/Batches';
import Students from './Dashboard/pages/Student/Students';
import Instructors from './Dashboard/pages/Instructors';
import Enrollments from './Dashboard/pages/Enrollments';
import AdminAttendance from './Dashboard/pages/Attendance';
import AdminFees from './Dashboard/pages/Fees';
import Overview from './Dashboard/pages/Overview';
import Certification from './Dashboard/pages/Certification';
import Settings from './Dashboard/pages/Settings';
import LoginPanel from './Dashboard/components/auth/LoginPanel';
import NotFound from './Dashboard/components/auth/NotFound';
import AdminLogin from './Dashboard/pages/Login';
import StudentLogin from './Dashboard/pages/Student/StudentLogin';
import StudentRegistration from './Dashboard/pages/Student/StudentRegistration';
import StudentCourseCatalog from './Dashboard/pages/Student/StudentCourseCatalog';
import StudentMyLearning from './Dashboard/pages/Student/StudentMyLearning';
import StudentAttendance from './Dashboard/pages/Student/StudentAttendance';
import StudentFees from './Dashboard/pages/Student/StudentFees';
import StudentSettings from './Dashboard/pages/Student/StudentSettings';
import { useAuth } from './auth/AuthContext';
import OTPPage from './Dashboard/pages/Student/OTPPage';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';

const publicPaths = ['/login-panel', '/admin-login', '/student-login', '/otp-page', '/student-registration-form'];
const allRoles = ['ROLE_ADMIN', 'ROLE_USER', 'ROLE_STUDENT'];

function RoleAwareCourses() {
  const { role } = useAuth();
  return role === 'ROLE_ADMIN' ? <Courses /> : <StudentCourseCatalog />;
}

function RoleAwareSettings() {
  const { role } = useAuth();
  return role === 'ROLE_ADMIN' ? <Settings /> : <StudentSettings />;
}

function RoleAwareAttendance() {
  const { role } = useAuth();
  return role === 'ROLE_ADMIN' ? <AdminAttendance /> : <StudentAttendance />;
}

function RoleAwareFees() {
  const { role } = useAuth();
  return role === 'ROLE_ADMIN' ? <AdminFees /> : <StudentFees />;
}

function AppContent() {
  const location = useLocation();
  const isPublicPage = publicPaths.includes(location.pathname);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className={isPublicPage ? 'public-app' : 'app-shell'}>
      {!isPublicPage && <Sidebar mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />}
      <div className={isPublicPage ? 'public-content' : 'app-main'}>
        {!isPublicPage && <Header onMenuClick={() => setMobileNavOpen(true)} />}
        <main className={isPublicPage ? 'public-main' : 'app-content'}>
          <Routes>
            <Route path="/login-panel" element={<LoginPanel />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/student-login" element={<StudentLogin />} />
            <Route path="/student-registration-form" element={<StudentRegistration />} />
            <Route path="/otp-page" element={<OTPPage />} />

            <Route path="/" element={<ProtectedRoute allowedRoles={allRoles}><Overview /></ProtectedRoute>} />
            <Route path="/courses" element={<ProtectedRoute allowedRoles={['ROLE_ADMIN', 'ROLE_STUDENT', 'ROLE_USER']}><RoleAwareCourses /></ProtectedRoute>} />
            <Route path="/batches" element={<ProtectedRoute allowedRoles={['ROLE_ADMIN']}><Batches /></ProtectedRoute>} />
            <Route path="/students/*" element={<ProtectedRoute allowedRoles={['ROLE_ADMIN']}><Students /></ProtectedRoute>} />
            <Route path="/enrollments" element={<ProtectedRoute allowedRoles={['ROLE_ADMIN']}><Enrollments /></ProtectedRoute>} />
            <Route path="/instructors" element={<ProtectedRoute allowedRoles={['ROLE_ADMIN']}><Instructors /></ProtectedRoute>} />
            <Route path="/my-learning" element={<ProtectedRoute allowedRoles={['ROLE_STUDENT', 'ROLE_USER']}><StudentMyLearning /></ProtectedRoute>} />
            <Route path="/attendance" element={<ProtectedRoute allowedRoles={allRoles}><RoleAwareAttendance /></ProtectedRoute>} />
            <Route path="/fees" element={<ProtectedRoute allowedRoles={allRoles}><RoleAwareFees /></ProtectedRoute>} />
            <Route path="/certification" element={<ProtectedRoute allowedRoles={allRoles}><Certification /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute allowedRoles={['ROLE_ADMIN', 'ROLE_STUDENT', 'ROLE_USER']}><RoleAwareSettings /></ProtectedRoute>} />
            <Route path="*" element={<ProtectedRoute allowedRoles={allRoles}><NotFound /></ProtectedRoute>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider><AppContent /></AuthProvider>
    </Router>
  );
}
