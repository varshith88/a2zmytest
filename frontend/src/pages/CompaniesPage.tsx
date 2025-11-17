import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import AddCompanyForm from '@/components/Dashboard/Admin/AddCompanyForm';
import CompanyTable from '@/components/Dashboard/Admin/CompanyTable';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';

const CompaniesPage: React.FC = () => {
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
      const API_BASE_URL = import.meta.env.VITE_DEV_API_BASE_URL;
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

  const handleCompanyAdded = () => {
    queryClient.invalidateQueries({ queryKey: ['companies'] });
    setIsAddCompanyDialogOpen(false); // Close the dialog on success
    toast({
      title: "Company Added",
      description: "The company list has been updated.",
    });
  };

  if (isLoadingCompanies) {
    return <div>Loading...</div>;
  }

  if (companiesError) {
    return <div>Error: {companiesError?.message}</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
            Registered Companies
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Manage and view all registered companies in the system.
          </p>
        </div>
        <Dialog open={isAddCompanyDialogOpen} onOpenChange={setIsAddCompanyDialogOpen}>
          <DialogTrigger asChild>
            <Button>Add New Company</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add New Company</DialogTitle>
            </DialogHeader>
            <AddCompanyForm 
              onCompanyAdded={handleCompanyAdded}
              onClose={() => setIsAddCompanyDialogOpen(false)} 
            />
          </DialogContent>
        </Dialog>
      </div>

      <CompanyTable companies={companies || []} />
    </div>
  );
};

export default CompaniesPage; 