import React from 'react';
import { ScheduleExamForm } from "@/components/Dashboard/HR/ScheduleExamForm";

const ScheduleExamPage: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900 py-10">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-center text-slate-900 dark:text-white mb-6">Schedule New Exam</h1>
        <ScheduleExamForm />
      </div>
    </div>
  );
};

export default ScheduleExamPage; 