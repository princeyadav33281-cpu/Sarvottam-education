import { Routes, Route } from 'react-router-dom';

import Layout from './Layout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

import Home from './Home.jsx';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import Profile from './Profile.jsx';
import Admin from './Admin.jsx';
import UpdatePassword from './UpdatePassword.jsx';
import Study from './Study.jsx';
import Manage from './Manage.jsx';
import Exams from './Exams.jsx';
import Courses from './Courses.jsx';
import Tests from './Tests.jsx';
import Attempt from './Attempt.jsx';
import Library from './Library.jsx';
import Institute from './Institute.jsx';
import { Admission, Verify } from './Public.jsx';
import AdminPanel from './AdminPanel.jsx';
import NotFound from './NotFound.jsx';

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
