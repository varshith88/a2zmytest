import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from '@/hooks/use-api';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

const formSchema = z.object({
  title: z.string().min(2, { message: 'Batch title must be at least 2 characters.' }),
  description: z.string().optional(),
  batch_password: z.string().min(1, { message: 'Batch password is required.' }),
  candidate_file: z.any()
    .refine((fileList) => fileList.length > 0, 'Candidate file is required.')
    .refine((fileList) => {
        const file = fileList[0];
        return file && ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv'].includes(file.type);
    }, 'File must be an Excel (.xlsx) or CSV (.csv) file.'),
});

type CreateBatchFormValues = z.infer<typeof formSchema>;

interface Batch {
  id: number;
  title: string;
  description?: string;
}

const CreateBatchForm: React.FC = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const api = useApi();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<CreateBatchFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      batch_password: '',
    },
  });

  const createBatchMutation = useMutation<Batch, Error, { title: string; description?: string; candidate_file: File; batch_password: string }>({
    mutationFn: async (newBatch) => {
      const formData = new FormData();
      formData.append('title', newBatch.title);
      if (newBatch.description) {
        formData.append('description', newBatch.description);
      }
      formData.append('candidate_file', newBatch.candidate_file);
      formData.append('batch_password', newBatch.batch_password);
      
      const result = await api.request<Batch>(`/batches/`, {
        method: 'POST',
        body: formData
      });

      if (!result) {
        throw new Error(api.error?.message || 'Failed to create batch');
      }
      return result;
    },
    onSuccess: (data) => {
      toast({
        title: 'Batch Created Successfully',
        description: `Batch "${data.title}" has been created.`,
      });
      queryClient.setQueryData(['batches'], (oldData: Batch[] | undefined) => {
          return oldData ? [...oldData, data] : [data];
      });
      navigate('/dashboard');
    },
    onError: (error) => {
      toast({
        title: 'Error Creating Batch',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (values: CreateBatchFormValues) => {
    createBatchMutation.mutate({
      title: values.title,
      description: values.description,
      candidate_file: values.candidate_file[0],
      batch_password: values.batch_password,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold">Batch Details</h2>
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Batch Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Frontend Developer Batch 4" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Add a short description for the batch" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-6">
            <h2 className="text-2xl font-semibold">Upload Candidates</h2>
            <FormField
              control={form.control}
              name="candidate_file"
              render={({ field: { value, onChange, ...fieldProps } }) => (
                <FormItem>
                  <FormLabel>Candidate File</FormLabel>
                  <FormControl>
                    <Input
                      type="file"
                      accept=".csv, .xlsx"
                      {...fieldProps}
                      onChange={(e) => onChange(e.target.files)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="batch_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Batch Password</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter password for the batch"
                        {...field}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span>
                      </Button>
                    </div>
                  </FormControl>
                  <FormDescription>Candidates will need to enter this password before taking the exam.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={createBatchMutation.isPending}>
            {createBatchMutation.isPending ? 'Creating...' : 'Create Batch'}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default CreateBatchForm;