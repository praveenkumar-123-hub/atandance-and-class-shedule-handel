import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import TeacherDashboard from './TeacherDashboard.jsx';
import StudentDashboard from './StudentDashboard.jsx';

const DashboardRouter = () => {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" />;

  return (
    <Routes>
      <Route 
        path="/admin" 
        element={user.role === 'admin' ? <AdminDashboard /> : <Navigate to="/" />} 
      />
      <Route 
        path="/teacher" 
        element={user.role === 'teacher' ? <TeacherDashboard /> : <Navigate to="/" />} 
      />
      <Route 
        path="/student" 
        element={user.role === 'student' ? <StudentDashboard /> : <Navigate to="/" />} 
      />
      <Route 
        path="/" 
        element={
          user.role === 'admin' ? <Navigate to="/admin" /> :
          user.role === 'teacher' ? <Navigate to="/teacher" /> :
          <Navigate to="/student" />
        } 
      />
    </Routes>
  );
};

export default DashboardRouter;