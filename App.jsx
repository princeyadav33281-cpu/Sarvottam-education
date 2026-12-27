import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import Admin from './pages/Admin.jsx';
import UpdatePassword from './pages/UpdatePassword.jsx';
import Study from './pages/Study.jsx';
import Manage from './pages/Manage.jsx';
import Exams from './pages/Exams.jsx';
import Courses from './pages/Courses.jsx';
import Tests from './pages/Tests.jsx';
import Attempt from './pages/Attempt.jsx';
import Library from './pages/Library.jsx';
import Institute from './pages/Institute.jsx';
import { Admission, Verify } from './pages/Public.jsx';
import AdminPanel from './pages/AdminPanel.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="admission" element={<Admission />} />
        <Route path="verify/:id" element={<Verify />} />
        <Route path="register" element={<Login mode="register" />} />
        <Route path="forgot" element={<Login mode="forgot" />} />
        <Route path="update-password" element={<UpdatePassword />} />
        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="school" element={<Study />} />
          <Route path="institute" element={<Institute />} />
          <Route path="library" element={<Library />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/:id" element={<Attempt />} />
          <Route path="courses/:id?" element={<Courses />} />
          <Route path="exams/:id?" element={<Exams />} />
        </Route>
        <Route element={<ProtectedRoute roles={['teacher', 'admin', 'super_admin']} />}>
          <Route path="manage" element={<Manage />} />
        </Route>
        <Route element={<ProtectedRoute roles={['admin', 'super_admin']} />}>
          <Route path="admin" element={<Admin />} />
          <Route path="panel" element={<AdminPanel />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
