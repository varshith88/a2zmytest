import React from 'react';
import { Bell, BookOpen, Award, Clock, CheckCircle, AlertCircle, Calendar } from 'lucide-react';
import DashboardCard from '../ui/DashboardCard';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface Company {
  id: number;
  name: string;
  address?: string;
  contact_email?: string;
  phone_number?: string;
}

interface CandidateDashboardStats {
  applied_positions: number;
  completed_exams: number;
  upcoming_exams: number;
  notifications: number;
}

interface ExamData {
  id: number;
  title: string;
  description: string | null;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  candidate_id: number;
  batch_id: number;
}

interface NotificationData {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
  user_id: number;
}

const CandidateDashboard: React.FC = () => {
  const { user, token, refetchUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: upcomingExamsData, isLoading: isLoadingUpcomingExams, error: upcomingExamsError } = useQuery<ExamData[]>({
    queryKey: ['candidateUpcomingExams', user?.id],
    queryFn: async () => {
      if (!token || !user?.id) {
        throw new Error('Authentication token or user ID not available');
      }
      const response = await axios.get(`${API_BASE_URL}/candidate/exams/upcoming`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
    enabled: !!token && user?.role === 'candidate' && !!user?.id,
  });

  const { data: completedExamsData, isLoading: isLoadingCompletedExams, error: completedExamsError } = useQuery<ExamData[]>({
    queryKey: ['candidateCompletedExams', user?.id],
    queryFn: async () => {
      if (!token || !user?.id) {
        throw new Error('Authentication token or user ID not available');
      }
      const response = await axios.get(`${API_BASE_URL}/candidate/exams/completed`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
    enabled: !!token && user?.role === 'candidate' && !!user?.id,
  });

  const { data: notificationsData, isLoading: isLoadingNotifications, error: notificationsError } = useQuery<NotificationData[]>({
    queryKey: ['candidateNotifications', user?.id],
    queryFn: async () => {
      if (!token || !user?.id) {
        throw new Error('Authentication token or user ID not available');
      }
      const response = await axios.get(`${API_BASE_URL}/candidate/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
    enabled: !!token && user?.role === 'candidate' && !!user?.id,
  });

  const stats: CandidateDashboardStats = {
    applied_positions: user?.companyId ? 1 : 0,
    completed_exams: completedExamsData?.length || 0,
    upcoming_exams: upcomingExamsData?.length || 0,
    notifications: notificationsData?.length || 0,
  };

  const renderLoadingError = (error: any) => (
    <div className="text-center text-red-500">
      Error loading data: {error?.message || 'An unknown error occurred.'}
    </div>
  );

  if (isLoadingUpcomingExams || isLoadingCompletedExams || isLoadingNotifications) {
    return <div className="text-center text-slate-600 dark:text-slate-400">Loading dashboard data...</div>;
  }

  if (upcomingExamsError) return renderLoadingError(upcomingExamsError);
  if (completedExamsError) return renderLoadingError(completedExamsError);
  if (notificationsError) return renderLoadingError(notificationsError);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
          Candidate Dashboard
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Track your interview progress and exam schedules
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard
          title="Applied Positions"
          value={stats.applied_positions.toString()}
          change={stats.applied_positions > 0 ? "Associated" : "Not Applied"}
          changeType={stats.applied_positions > 0 ? "positive" : "neutral"}
          icon={BookOpen}
        />
        <DashboardCard
          title="Completed Exams"
          value={stats.completed_exams.toString()}
          change="Passed"
          changeType="positive"
          icon={Award}
        />
        <DashboardCard
          title="Upcoming Exams"
          value={stats.upcoming_exams.toString()}
          change="Tomorrow"
          changeType="neutral"
          icon={Clock}
        />
          <DashboardCard
          title="Notifications"
          value={stats.notifications.toString()}
          change={`${notificationsData?.filter(n => !n.read).length || 0} unread`}
          changeType="neutral"
          icon={Bell}
          />
      </div>

      {/* Dynamic Company Status Section */}
      {user?.role === 'candidate' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 flex flex-col items-center justify-center text-center">
          {user?.companyId ? (
            <>
              <CheckCircle className="text-green-500 mb-4" size={48} />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-2">
                You're All Set!
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                You have successfully applied to:
                <span className="font-semibold ml-1 text-blue-500">{user.companyName || 'Your Company'}</span>
                .<br />
                View your application details here.
              </p>
              <button 
                onClick={() => navigate('/my-applications')}
                className="bg-blue-500 text-white px-6 py-3 rounded-lg text-lg font-medium hover:bg-blue-600 transition-colors shadow-lg"
              >
                View My Application
              </button>
            </>
          ) : (
            <>
              <BookOpen className="text-green-500 mb-4" size={48} />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-2">
                Ready to Apply?
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Discover companies and apply for positions.
              </p>
              <button 
                onClick={() => navigate('/browse-companies')}
                className="bg-blue-500 text-white px-6 py-3 rounded-lg text-lg font-medium hover:bg-blue-600 transition-colors shadow-lg"
              >
                Browse Companies Now
              </button>
            </>
          )}
        </div>
      )}

      {/* Upcoming Exams */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-4 flex items-center space-x-2">
          <Clock className="text-blue-500" size={24} />
          <span>Upcoming Exams</span>
        </h2>
        
        {upcomingExamsData && upcomingExamsData.length > 0 ? (
          <div className="space-y-4">
            {upcomingExamsData.map((exam) => (
              <div key={exam.id} className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-white">
                      {exam.title}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400">
                      {user?.companyName || 'Associated Company'}
                    </p>
                  </div>
                  <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-3 py-1 rounded-full text-sm font-medium capitalize">
                    {exam.status}
                  </span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <Calendar className="text-blue-500" size={16} />
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {format(parseISO(exam.scheduled_at), 'PPP')}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="text-blue-500" size={16} />
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {format(parseISO(exam.scheduled_at), 'p')}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <BookOpen className="text-blue-500" size={16} />
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {exam.duration_minutes} minutes
                    </span>
                  </div>
                </div>
                
                <button className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-2 rounded-lg font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200">
                  Start Exam (Available at scheduled time)
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500 dark:text-slate-400 text-center py-8">
            No upcoming exams scheduled
          </p>
        )}
      </div>

      {/* Recent Notifications */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-4 flex items-center space-x-2">
          <Bell className="text-purple-500" size={24} />
          <span>Recent Notifications</span>
        </h2>
        
        {notificationsData && notificationsData.length > 0 ? (
        <div className="space-y-4">
            {notificationsData.map((notification) => (
              <div key={notification.id} className={`p-4 rounded-lg border-l-4 ${
              notification.type === 'success' 
                ? 'bg-green-50 dark:bg-green-900/20 border-green-400' 
                : notification.type === 'info'
                ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-400'
                : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400'
            } ${!notification.read ? 'ring-2 ring-blue-200 dark:ring-blue-800' : ''}`}>
              <div className="flex items-start space-x-3">
                {notification.type === 'success' ? (
                  <CheckCircle className="text-green-500 mt-1" size={20} />
                ) : notification.type === 'info' ? (
                  <Bell className="text-blue-500 mt-1" size={20} />
                ) : (
                  <AlertCircle className="text-yellow-500 mt-1" size={20} />
                )}
                
                <div className="flex-1">
                  <h3 className="font-medium text-slate-800 dark:text-white">
                    {notification.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {notification.message}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-500 mt-2 block">
                      {format(parseISO(notification.created_at), 'PPP p')}
                  </span>
                </div>
                
                {!notification.read && (
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                )}
              </div>
            </div>
          ))}
        </div>
        ) : (
          <p className="text-center text-slate-500 dark:text-slate-400 py-8">
            No recent notifications.
          </p>
        )}
      </div>
    </div>
  );
};

export default CandidateDashboard;
