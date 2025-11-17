import React, { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  requiresNoCompany?: boolean;
  requiresCompany?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles, requiresNoCompany, requiresCompany }) => {
  const { user, isAuthenticated, isLoading, hasRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading) return;

  if (!isAuthenticated) {
    toast({
      title: "Authentication Required",
      description: "Please log in to access this page.",
      variant: "destructive",
    });
      navigate('/login', { replace: true });
    } else if (allowedRoles && allowedRoles.length > 0 && (!user || !hasRole(allowedRoles))) {
      toast({
        title: "Access Denied",
        description: "You do not have the necessary permissions to access this page.",
        variant: "destructive",
      });
      navigate('/dashboard', { replace: true });
    } else if (requiresNoCompany && user?.role === 'candidate' && user?.company_id !== null) {
    toast({
      title: "Already Applied",
      description: "You have already applied to a company.",
      variant: "info",
    });
      navigate('/dashboard', { replace: true });
    } else if (requiresCompany && user?.role === 'candidate' && user?.company_id === null) {
    toast({
      title: "Not Applied Yet",
      description: "You need to apply to a company first to view your applications.",
      variant: "info",
    });
      navigate('/browse-companies', { replace: true });
    }
  }, [user, isAuthenticated, isLoading, allowedRoles, requiresNoCompany, requiresCompany, hasRole, toast, navigate]);


  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        <div className="w-16 h-16 border-4 border-blue-400 border-t-transparent rounded-full animate-spin mb-4"></div>
        <h2 className="text-xl font-semibold">Loading...</h2>
        <p className="text-slate-500 dark:text-slate-400">Verifying your authentication...</p>
      </div>
    );
  }

  // Check the conditions again to decide what to render.
  // The useEffect handles the side-effects (toast and navigation), but we still need to render the correct thing.
  if (!isAuthenticated) {
    return null; // or a loading spinner, since useEffect will navigate away
  }

  if (allowedRoles && allowedRoles.length > 0 && (!user || !hasRole(allowedRoles))) {
    return null; // or a loading spinner
  }
  
  if (requiresNoCompany && user?.role === 'candidate' && user?.company_id !== null) {
      return null;
  }

  if (requiresCompany && user?.role === 'candidate' && user?.company_id === null) {
      return null;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
