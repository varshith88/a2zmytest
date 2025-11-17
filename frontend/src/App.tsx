import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { Suspense, lazy, useState, useEffect } from "react";
import Home from "./pages/Home";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/Layout/DashboardLayout";

// Lazy load components for better performance
const About = lazy(() => import("./pages/About"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const CompaniesPage = lazy(() => import("./pages/CompaniesPage"));
const Settings = lazy(() => import("./pages/Settings"));
const QuestionsPage = lazy(() => import("./pages/QuestionsPage"));
const CandidatesPage = lazy(() => import("./pages/CandidatesPage"));
const ResultsPage = lazy(() => import("./pages/ResultsPage"));
const CreateBatchPage = lazy(() => import("./pages/CreateBatchPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const BrowseCompaniesPage = lazy(() => import("./pages/BrowseCompaniesPage"));
const MyApplicationsPage = lazy(() => import("./pages/MyApplicationsPage"));
const ScheduleExamPage = lazy(() => import("./pages/ScheduleExamPage"));
const ExamPage = lazy(() => import("./pages/ExamPage"));
const ConductExamPage = lazy(() => import("./pages/ConductExamPage"));
const CompanySettingsPage = lazy(() => import("./pages/CompanySettingsPage"));
const ExamResultsPage = lazy(() => import("./pages/ExamResultsPage"));

// Loading component
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
  </div>
);

// Page transition wrapper
const PageTransition = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);
  const [transitionStage, setTransitionStage] = useState("fadeIn");

  useEffect(() => {
    if (location !== displayLocation) {
      setTransitionStage("fadeOut");
    }
  }, [location, displayLocation]);

  return (
    <div
      className={`${transitionStage} transition-opacity duration-300 ease-in-out`}
      onAnimationEnd={() => {
        if (transitionStage === "fadeOut") {
          setTransitionStage("fadeIn");
          setDisplayLocation(location);
        }
      }}
    >
      <Suspense fallback={<LoadingSpinner />}>
        {children}
      </Suspense>
    </div>
  );
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <ThemeProvider defaultTheme="light">
        <BrowserRouter>
            <PageTransition>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/login" element={<Login />} />
              <Route path="/register" element={<RegisterPage />} />
              
              {/* Protected Routes with Dashboard Layout */}
            <Route 
                path="/"
              element={
                <ProtectedRoute>
                    <DashboardLayout />
                </ProtectedRoute>
              } 
              >
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="admin" element={<ProtectedRoute allowedRoles={['admin']}><CompaniesPage /></ProtectedRoute>} />
                  <Route path="hr" element={<ProtectedRoute allowedRoles={['hr']}><Dashboard /></ProtectedRoute>} />
                  <Route path="candidate" element={<ProtectedRoute allowedRoles={['candidate']}><Dashboard /></ProtectedRoute>} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="questions" element={<ProtectedRoute allowedRoles={['admin', 'hr', 'admin_supervisor', 'company']}><QuestionsPage /></ProtectedRoute>} />
                  <Route path="candidates" element={<ProtectedRoute allowedRoles={['admin', 'hr']}><CandidatesPage /></ProtectedRoute>} />
                  <Route path="results" element={<ProtectedRoute allowedRoles={['admin', 'hr', 'candidate']}><ResultsPage /></ProtectedRoute>} />
                  <Route path="batches/create" element={<ProtectedRoute allowedRoles={['admin', 'hr']}><CreateBatchPage /></ProtectedRoute>} />
                  <Route path="conduct-exam" element={<ProtectedRoute allowedRoles={['admin', 'hr']}><ConductExamPage /></ProtectedRoute>} />
                  <Route path="company-settings" element={<ProtectedRoute allowedRoles={['company', 'hr']}><CompanySettingsPage /></ProtectedRoute>} />
                  <Route path="exams/schedule" element={<ProtectedRoute allowedRoles={['admin', 'hr']}><ScheduleExamPage /></ProtectedRoute>} />
                  <Route path="browse-companies" element={<ProtectedRoute allowedRoles={['candidate']} requiresNoCompany={true}><BrowseCompaniesPage /></ProtectedRoute>} />
                  <Route path="my-applications" element={<ProtectedRoute allowedRoles={['candidate']} requiresCompany={true}><MyApplicationsPage /></ProtectedRoute>} />
                  <Route path="exam/:examId/results" element={<ProtectedRoute allowedRoles={['admin', 'hr', 'company']}><ExamResultsPage /></ProtectedRoute>} />
              </Route>
              
              <Route path="/exam/take/:examLink" element={<ExamPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
            </PageTransition>
        </BrowserRouter>
        </ThemeProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
