import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import CreateHrForm from './Company/CreateHrForm';
import HrTable from './Company/HrTable';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQuery } from '@tanstack/react-query';
import DashboardCard from '../ui/DashboardCard';
import { Users, Calendar, FileText } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const CompanyDashboard: React.FC = () => {
  const { user } = useAuth();
  const [isCreateHrDialogOpen, setCreateHrDialogOpen] = useState(false);

  const { data: stats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['companyDashboardStats'],
    queryFn: async () => {
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No access token found');
      
      const response = await fetch(`${API_BASE_URL}/company/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch dashboard stats');
      }
      return response.json();
    },
  });

  const logoUrl = user?.company?.logo_url 
    ? `${API_BASE_URL}/${user.company.logo_url}` 
    : undefined;

  return (
    <div className="space-y-6 p-6 animate-fade-in">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-white">
            {user?.company?.name} Dashboard
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Manage your company's HR users and settings.
          </p>
        </div>
        <Dialog open={isCreateHrDialogOpen} onOpenChange={setCreateHrDialogOpen}>
          <DialogTrigger asChild>
            <Button>Create New HR</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New HR User</DialogTitle>
              <CardDescription>Enter the details for the new HR user.</CardDescription>
            </DialogHeader>
            <CreateHrForm onHrAdded={() => setCreateHrDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <DashboardCard
          title="Total HR Users"
          value={isLoadingStats ? '...' : stats?.total_hr_users ?? '0'}
          change="N/A"
          changeType="neutral"
          icon={Users}
        />
        <DashboardCard
          title="Batches Created"
          value={isLoadingStats ? '...' : stats?.total_batches_created ?? '0'}
          change="N/A"
          changeType="neutral"
          icon={Calendar}
        />
        <DashboardCard
          title="Exams Conducted"
          value={isLoadingStats ? '...' : stats?.total_exams_conducted ?? '0'}
          change="N/A"
          changeType="neutral"
          icon={FileText}
        />
      </div>

      <div className="grid grid-cols-1 gap-6">
        <HrTable />
      </div>
    </div>
  );
};

export default CompanyDashboard; 