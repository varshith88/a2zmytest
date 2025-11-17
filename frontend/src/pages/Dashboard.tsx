import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminDashboard from '../components/Dashboard/AdminDashboard';
import HRDashboard from '../components/Dashboard/HRDashboard';
import CandidateDashboard from '../components/Dashboard/CandidateDashboard';
import CompanyDashboard from '../components/Dashboard/CompanyDashboard';

const Dashboard: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const renderDashboard = () => {
    switch (user.role) {
      case 'admin':
        return <AdminDashboard />;
      case 'hr':
        return <HRDashboard />;
      case 'company':
        return <CompanyDashboard />;
      case 'candidate':
        return <CandidateDashboard />;
      case 'admin_supervisor':
        return (
          <div className="p-6">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Welcome, Admin Supervisor!</h2>
            <p className="text-slate-600 dark:text-slate-300 mt-2">Use the navigation to manage questions.</p>
          </div>
        );
      default:
        return <div>Invalid role</div>;
    }
  };

  return <>{renderDashboard()}</>;
};

export default Dashboard;
