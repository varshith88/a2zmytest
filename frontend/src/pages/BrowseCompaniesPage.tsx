import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useToast } from '@/hooks/use-toast';
import { BookOpen, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface Company {
  id: number;
  name: string;
  address?: string;
  contact_email?: string;
  phone_number?: string;
}

const BrowseCompaniesPage: React.FC = () => {
  const { user, token, refetchUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Redirect if user is not a candidate or has already applied to a company
  React.useEffect(() => {
    if (user && (user.role !== 'candidate' || user.companyId !== null)) {
      navigate('/dashboard'); // Redirect to dashboard or another appropriate page
    }
  }, [user, navigate]);

  const { data: availableCompanies, isLoading: isLoadingCompanies, error: companiesError } = useQuery<Company[]>({
    queryKey: ['availableCompanies', user?.id],
    queryFn: async () => {
      if (!token || user?.companyId) {
        return [];
      }
      const response = await axios.get(`${API_BASE_URL}/companies/available-for-application`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
    enabled: !!token && user?.role === 'candidate' && user?.companyId === null,
  });

  const applyToCompanyMutation = useMutation({
    mutationFn: async (companyId: number) => {
      if (!token) {
        throw new Error('Authentication token not available');
      }
      const response = await axios.post(`${API_BASE_URL}/candidates/apply-to-company/${companyId}`, {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data;
    },
    onSuccess: () => {
      toast({
        title: 'Application Successful',
        description: 'You have successfully applied to the company.',
      });
      refetchUser(); // Re-fetch user data to update companyId in AuthContext
      queryClient.invalidateQueries({ queryKey: ['availableCompanies'] }); // Invalidate companies list
      // No need to invalidate candidate exams/notifications here, as they are typically fetched after applying
      navigate('/dashboard'); // Redirect to dashboard after successful application
    },
    onError: (error: any) => {
      toast({
        title: 'Application Failed',
        description: error.response?.data?.detail || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    },
  });

  if (isLoadingCompanies) {
    return <div className="text-center text-slate-600 dark:text-slate-400">Loading companies...</div>;
  }

  if (companiesError) {
    return <div className="text-center text-red-500">Error loading companies: {companiesError.message}</div>;
  }

  if (user?.role !== 'candidate' || user?.companyId !== null) {
    // This case should be handled by the useEffect redirect, but as a fallback
    return <div className="text-center text-slate-600 dark:text-slate-400">Redirecting...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
          Browse Companies
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Discover companies and apply for positions.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-4 flex items-center space-x-2">
          <BookOpen className="text-green-500" size={24} />
          <span>Available Companies for Application</span>
        </h2>
        
        {availableCompanies && availableCompanies.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableCompanies.map((company) => (
              <div key={company.id} className="p-4 border rounded-lg bg-slate-50 dark:bg-slate-700">
                <h3 className="font-medium text-slate-800 dark:text-white mb-1">{company.name}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">{company.address || 'No address provided'}</p>
                <button 
                  onClick={() => applyToCompanyMutation.mutate(company.id)}
                  disabled={applyToCompanyMutation.isPending}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors"
                >
                  {applyToCompanyMutation.isPending ? 'Applying...' : 'Apply Now'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-slate-500 dark:text-slate-400">No companies available for application at this time.</p>
        )}
      </div>
    </div>
  );
};

export default BrowseCompaniesPage; 