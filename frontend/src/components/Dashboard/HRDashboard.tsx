import React from 'react';
import { Calendar, FileText, Users, Award, Plus, Clock, Link, Trash2, UserCheck } from 'lucide-react';
import DashboardCard from "../ui/DashboardCard.tsx";
import { useToast } from '../../hooks/use-toast.ts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useApi } from '@/hooks/use-api';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface DashboardStats {
  active_batches: number;
  total_candidates: number;
  exams_conducted: number;
  average_score: number;
}

interface Exam {
  id: number;
  title: string;
  description: string | null;
  scheduled_at: string | null;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: string;
  total_questions: number;
}

interface Batch {
  id: number;
  title: string;
  description: string | null;
  created_at: string;
  company_id: number;
  candidates: Candidate[];
  exams: Exam[];
}

interface Candidate {
  id: number;
  name: string;
  email: string;
  role: string;
  company_id: number | null;
}

const HRDashboard: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const api = useApi();

  const fetchData = async <T,>(url: string, options: Record<string, any> = {}): Promise<T> => {
    const data = await api.request<T>(url, options);
    if (api.error) {
      throw new Error(api.error.message || 'Failed to fetch data');
    }
    return data as T;
  };

  const { data: statsData, isLoading: isLoadingStats, error: statsError } = useQuery<DashboardStats>({
    queryKey: ['hrDashboardStats'],
    queryFn: () => fetchData<DashboardStats>(`/dashboard/hr/stats`, {}),
    enabled: !!user,
  });

  const { data: batchesData, isLoading: isLoadingBatches, error: batchesError } = useQuery<Batch[]>({
    queryKey: ['batches'],
    queryFn: () => fetchData<Batch[]>(`/batches/`, {}),
    enabled: !!user,
  });

  // Recent Email Activity section removed per request

  const deleteBatch = async (batchId: number) => {
    try {
      await api.request(`/batches/${batchId}`, { method: 'DELETE' });
      if (api.error) throw new Error(api.error.message);
      
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['hrDashboardStats'] });
      
      toast({
        title: "Batch Deleted",
        description: "The exam batch has been successfully deleted.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete batch.",
        variant: "destructive",
      });
    }
  };

  const isLoading = isLoadingStats || isLoadingBatches;
  const anyError = statsError || batchesError;

  if (isLoading) {
    return <div className="text-center text-slate-600 dark:text-slate-400">Loading dashboard data...</div>;
  }

  if (anyError) {
    return (
      <div className="text-center text-red-500">
        Error loading dashboard data: {anyError.message}
      </div>
    );
  }

  const stats = [
    {
      title: 'Active Batches',
      value: statsData?.active_batches.toString() || 'N/A',
      change: statsData?.batches_created_last_7_days != null ? `+${statsData.batches_created_last_7_days} this week` : '-',
      changeType: 'positive' as const,
      icon: Calendar
    },
    {
      title: 'Total Candidates',
      value: statsData?.total_candidates.toString() || 'N/A',
      change: statsData?.new_candidates_last_7_days != null ? `+${statsData.new_candidates_last_7_days} new` : '-',
      changeType: 'positive' as const,
      icon: Users
    },
    {
      title: 'Exams Conducted',
      value: statsData?.exams_conducted.toString() || 'N/A',
      change: statsData?.completed_attempts_last_7_days != null ? `+${statsData.completed_attempts_last_7_days} completed` : '-',
      changeType: 'positive' as const,
      icon: FileText
    },
    {
      title: 'Avg. Score',
      value: `${statsData?.average_score?.toFixed(1) || 'N/A'}%`, // Add '%' for display
      change: statsData?.average_score_last_7_days != null ? `${statsData.average_score_last_7_days.toFixed(1)}% (7d)` : '-',
      changeType: 'positive' as const,
      icon: Award
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
            HR Dashboard
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Manage interviews and candidate assessments
          </p>
        </div>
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

      {/* Recent Email Activity removed */}

      <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4">Your Batches & Exams</h2>
      {batchesData && batchesData.length > 0 ? (
        <Accordion type="single" collapsible className="w-full">
          {batchesData.map((batch) => (
            <AccordionItem key={batch.id} value={`batch-${batch.id}`}>
              <div className="flex items-center w-full">
                <AccordionTrigger className="flex-1 text-left py-4">
                  <span className="font-semibold text-lg">{batch.title}</span>
                </AccordionTrigger>
                
                <div className="flex items-center space-x-4 pr-4">
                  <span className="text-sm text-slate-500 dark:text-slate-400">({batch.exams.length} Exams)</span>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete the batch
                          and all of its associated exams and candidate data.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteBatch(batch.id)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              <AccordionContent>
                <div className="space-y-4 p-2">
                  {batch.exams.length > 0 ? (
                    batch.exams.map((exam) => (
                      <div key={exam.id} className="bg-slate-50 dark:bg-slate-700 p-4 rounded-md shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center">
                        <div>
                          <h4 className="font-semibold text-md text-slate-800 dark:text-white">{exam.title}</h4>
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            Scheduled: {exam.scheduled_at ? format(new Date(exam.scheduled_at), 'PPP p') : 'Not scheduled'}
                          </p>
                          <p className="text-sm text-slate-600 dark:text-slate-400">Duration: {exam.duration_minutes} minutes</p>
                          <p className="text-sm text-slate-600 dark:text-slate-400">Status: {exam.status}</p>
                        </div>
                        <div className="flex space-x-2 mt-3 md:mt-0">
                          <Button variant="outline" size="sm" onClick={() => navigate(`/exam/${exam.id}/results`)}>
                            <Award className="h-4 w-4 mr-2" /> View Results
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-600 dark:text-slate-400">No exams scheduled for this batch yet.</p>
                  )}
                  <Button onClick={() => navigate(`/conduct-exam?batch_id=${batch.id}`)} className="mt-4">
                    <Plus className="h-4 w-4 mr-2" /> Schedule New Exam for Batch
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <div className="text-center py-8">
          <p className="text-slate-500 dark:text-slate-400 mb-4">No batches created yet. Create a new batch to schedule exams.</p>
          <Button onClick={() => navigate('/batches/create')}>
            <Plus className="mr-2 h-4 w-4" /> Create New Batch
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl p-6 text-white">
          <FileText className="mb-3" size={32} />
          <h3 className="text-lg font-semibold mb-2">Add Questions</h3>
          <p className="text-purple-100 mb-4">Upload new MCQ questions for exams</p>
          <button 
            onClick={() => navigate('/questions')}
            className="bg-white text-purple-600 px-4 py-2 rounded-lg font-medium hover:bg-purple-50 transition-colors"
          >
            Upload Questions
          </button>
        </div>
        
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-6 text-white">
          <Users className="mb-3" size={32} />
          <h3 className="text-lg font-semibold mb-2">Review Candidates</h3>
          <p className="text-green-100 mb-4">Screen and shortlist applicants</p>
          <button 
            onClick={() => navigate('/candidates')}
            className="bg-white text-green-600 px-4 py-2 rounded-lg font-medium hover:bg-green-50 transition-colors"
          >
            View Applications
          </button>
        </div>

        <div className="bg-gradient-to-r from-orange-500 to-red-600 rounded-xl p-6 text-white">
          <Award className="mb-3" size={32} />
          <h3 className="text-lg font-semibold mb-2">View Results</h3>
          <p className="text-orange-100 mb-4">Check exam results and analytics</p>
          <button 
            onClick={() => navigate('/results')}
            className="bg-white text-orange-600 px-4 py-2 rounded-lg font-medium hover:bg-orange-50 transition-colors"
          >
            View Results
          </button>
        </div>
      </div>
    </div>
  );
};

export default HRDashboard;
