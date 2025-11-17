import React from 'react';
import CreateBatchForm from '../components/Dashboard/HR/CreateBatchForm';

const CreateBatchPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-4">Create New Batch</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-6">
        Schedule a new exam batch and assign candidates.
      </p>
      <CreateBatchForm />
    </div>
  );
};

export default CreateBatchPage; 