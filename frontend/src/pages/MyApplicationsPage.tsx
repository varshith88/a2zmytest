import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { CheckCircle, Building } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyApplicationsPage: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="text-center text-slate-600 dark:text-slate-400">Loading user data...</div>;
  }

  if (!user || user.role !== 'candidate') {
    return <div className="text-center text-red-500">Access Denied. This page is for candidates only.</div>; // Should be handled by ProtectedRoute
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
          My Applications
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          View the companies you have applied to.
        </p>
      </div>

      {user.companyId ? (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-4 flex items-center space-x-2">
            <CheckCircle className="text-green-500" size={24} />
            <span>Applied Company</span>
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-lg">
            You have successfully applied to:
            <span className="font-semibold ml-1 text-blue-500">{user.companyName || 'Your Company'}</span>
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Further details about your application will be available on your dashboard or via notifications.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 flex flex-col items-center justify-center text-center">
          <Building className="text-blue-500 mb-4" size={48} />
          <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-2">
            No Companies Applied Yet
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            It looks like you haven't applied to any companies yet.
            <br />
            Browse available companies to find your next opportunity!
          </p>
          <Link
            to="/browse-companies"
            className="bg-blue-500 text-white px-6 py-3 rounded-lg text-lg font-medium hover:bg-blue-600 transition-colors shadow-lg"
          >
            Browse Companies
          </Link>
        </div>
      )}
    </div>
  );
};

export default MyApplicationsPage; 