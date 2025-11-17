import React, { useState } from 'react';
import { Building, Users, TrendingUp, Activity } from 'lucide-react';
import DashboardCard from '../ui/DashboardCard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import AddCompanyForm from './Admin/AddCompanyForm';
import CompanyTable from './Admin/CompanyTable';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { formatDistanceToNow } from 'date-fns';

// Helper to format the timestamp
const formatTimeAgo = (dateString: string) => {
  if (!dateString) return '';
  return `${formatDistanceToNow(new Date(dateString))} ago`;
};

// Helper to render activity details
const renderActivityDetails = (activity: any) => {
  const { action, details } = activity;
  switch (action) {
    case 'company_created':
      return {
        action: 'New company registered',
        subject: details.company_name,
      };
    case 'batch_created':
      return {
        action: 'Batch created',
        subject: `${details.batch_title} in ${details.company_name}`,
      };
    default:
      return {
        action: action.replace(/_/g, ' '),
        subject: '',
      };
  }
};

const AdminDashboard: React.FC = () => {
  const [isAddCompanyDialogOpen, setIsAddCompanyDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: companies, isLoading: isLoadingCompanies, error: companiesError } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error("No access token found.");
      }
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
      console.log("[DEBUG] AdminDashboard API_BASE_URL:", API_BASE_URL);
      const response = await fetch(`${API_BASE_URL}/companies/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }
      return response.json();
    },
  });

  const { data: recentActivities, isLoading: isLoadingActivities } = useQuery({
    queryKey: ['recentActivities'],
    queryFn: async () => {
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error("No access token found.");
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
      const response = await fetch(`${API_BASE_URL}/dashboard/admin/recent-activities`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch recent activities');
      return response.json();
    },
    staleTime: 60 * 1000, // Refetch every minute
  });

  const handleCompanyAdded = () => {
    queryClient.invalidateQueries({ queryKey: ['companies'] });
    toast({
      title: "Company Added",
      description: "The company list has been updated.",
    });
  };

  if (isLoadingCompanies) {
    return <div>Loading dashboard data...</div>;
  }

  if (companiesError) {
    return <div>Error loading companies: {companiesError?.message}</div>;
  }

  const totalCompanies = companies ? companies.length : 0;

  const stats = [
    {
      title: 'Total Companies',
      value: totalCompanies.toString(),
      change: '+12%',
      changeType: 'positive' as const,
      icon: Building
    },
    {
      title: 'Active Users',
      value: '1,248',
      change: '+8%',
      changeType: 'positive' as const,
      icon: Users
    },
    {
      title: 'Monthly Growth',
      value: '23.5%',
      change: '+4.2%',
      changeType: 'positive' as const,
      icon: TrendingUp
    },
    {
      title: 'System Health',
      value: '99.9%',
      change: 'Excellent',
      changeType: 'positive' as const,
      icon: Activity
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in p-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
          Admin Dashboard
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          System overview and management
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <DashboardCard
            key={index}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            changeType={stat.changeType}
            icon={stat.icon}
          />
        ))}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-4">
          Recent Activities
        </h2>
        <div className="space-y-4">
          {isLoadingActivities ? (
            <p>Loading activities...</p>
          ) : recentActivities && recentActivities.length > 0 ? (
            recentActivities.map((activity: any) => {
              const { action, subject } = renderActivityDetails(activity);
              return (
                <div key={activity.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
                  <div>
                    <p className="font-medium text-slate-800 dark:text-white">
                      {action}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {subject}
                    </p>
                  </div>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {formatTimeAgo(activity.created_at)}
                  </span>
                </div>
              );
            })
          ) : (
            <p>No recent activities found.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
