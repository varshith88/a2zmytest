import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { useMemo } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useApi, ApiError } from '@/hooks/use-api';
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const generateTimeOptions = () => {
  const options = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      const formattedHour = hour.toString().padStart(2, '0');
      const formattedMinute = minute.toString().padStart(2, '0');
      const time = `${formattedHour}:${formattedMinute}`;
      const label = format(new Date(2000, 0, 1, hour, minute), 'h:mm a');
      options.push({ value: time, label });
    }
  }
  return options;
};

const timeOptions = generateTimeOptions();

interface Question {
  id: number;
  text: string;
  category: string;
  subject?: string;
}

interface Batch {
  id: number;
  title: string;
  description?: string;
  candidates: any[];
}

// Updated formSchema - 'date' is now directly handled by the Calendar component's state, not part of Zod schema
const formSchema = z.object({
  title: z.string().min(1, { message: 'Please enter an exam title.' }),
  description: z.string().optional(),
  batch_id: z.number().min(1, { message: 'Please select a batch.' }),
  // date is no longer in the Zod schema, it's managed separately
  start_time: z.string().min(1, { message: 'Please select a start time.' }),
  end_time: z.string().min(1, { message: 'Please select an end time.' }),
  question_ids: z.array(z.number()).min(1, { message: 'Please select at least one question.' }),
  duration_minutes: z.number().min(1, { message: 'Duration must be at least 1 minute.' }),
  passing_percentage: z.number().min(0, { message: 'Passing percentage must be at least 0.' }).max(100, { message: 'Passing percentage cannot exceed 100.' }).default(70),
}).refine(data => {
    const [startHour, startMinute] = data.start_time.split(':').map(Number);
    const [endHour, endMinute] = data.end_time.split(':').map(Number);
    return endHour > startHour || (endHour === startHour && endMinute > startMinute);
  }, {
    message: "End time must be after start time",
    path: ["end_time"],
  });

type ConductExamFormValues = z.infer<typeof formSchema>;

const fetchBatches = async (api: ReturnType<typeof useApi>) => {
  const data = await api.request<Batch[]>(`/batches/`);
  if (api.error) {
    throw new Error(api.error.message || 'Failed to fetch batches');
  }
  return data || [];
};

const fetchQuestions = async (api: ReturnType<typeof useApi>) => {
  const data = await api.request<Question[]>(`/questions/`);
  if (api.error) {
    throw new Error(api.error.message || 'Failed to fetch questions');
  }
  return data || [];
};

const ConductExamPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const api = useApi();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'IT' | 'Non-IT' | 'All'>('All');
  // Date is now managed directly by the Calendar component, not part of react-hook-form state initially
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [showManualPassingPercentage, setShowManualPassingPercentage] = useState(false);

  const form = useForm<ConductExamFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      batch_id: 0,
      start_time: '09:00',
      end_time: '10:00',
      question_ids: [],
      duration_minutes: 0, // Initialize duration_minutes
      passing_percentage: 70, // Default passing percentage
    },
  });

  const startTime = form.watch('start_time');
  const endTime = form.watch('end_time');
  const questionIds = form.watch('question_ids');
  const duration = form.watch('duration_minutes'); // Watch duration_minutes from the form


  // useEffect to calculate and set duration_minutes in the form
  useEffect(() => {
    if (startTime && endTime) {
      const [startHour, startMinute] = startTime.split(':').map(Number);
      const [endHour, endMinute] = endTime.split(':').map(Number);

      if (endHour > startHour || (endHour === startHour && endMinute > startMinute)) {
        const startDate = new Date(2000, 0, 1, startHour, startMinute);
        const endDate = new Date(2000, 0, 1, endHour, endMinute);
        const diffMs = endDate.getTime() - startDate.getTime();
        form.setValue('duration_minutes', diffMs / 60000, { shouldValidate: true }); // Update form field
      } else {
        form.setValue('duration_minutes', 0, { shouldValidate: true }); // Reset or set to 0 if invalid
      }
    } else {
      form.setValue('duration_minutes', 0, { shouldValidate: true }); // Reset if times are not selected
    }
  }, [startTime, endTime, form]);

  const { data: batches = [], isLoading: isLoadingBatches, isError: isErrorBatches } = useQuery<Batch[]>({
    queryKey: ['batches'],
    queryFn: () => fetchBatches(api),
    enabled: !!user,
  });

  const { data: questions = [], isLoading: isLoadingQuestions, isError: isErrorQuestions } = useQuery<Question[]>(
    {
      queryKey: ['questions'],
      queryFn: () => fetchQuestions(api),
      enabled: !!user,
    }
  );

    const filteredQuestions = useMemo(() => {
        return questions.filter(question => {
            const matchesCategory = activeTab === 'All' || question.category === activeTab;
            const matchesSearch = searchQuery === '' || question.text.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });
    }, [questions, activeTab, searchQuery]);

  const conductExamMutation = useMutation({
    mutationFn: (data: ConductExamFormValues) => api.request(`/conduct-exam/`, { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      toast("Exam Scheduled!", {
        description: "Exam has been successfully scheduled and links sent.",
      });
      form.reset();
      setSelectedDate(undefined); // Reset selected date
    },
    onError: (error) => {
      console.error("Error conducting exam:", error);
      let errorMessage = "An unexpected error occurred.";
      if (error instanceof ApiError && error.details) {
        if (Array.isArray(error.details.detail) && error.details.detail.length > 0) {
          errorMessage = error.details.detail.map((err: any) => `${err.loc.join('.')}: ${err.msg}`).join('; ');
        } else if (typeof error.details.detail === 'string') {
          errorMessage = error.details.detail;
        } else if (error.details.description) {
          errorMessage = error.details.description;
        } else if (typeof error.details === 'string') {
          errorMessage = error.details;
        } else {
          errorMessage = JSON.stringify(error.details);
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      toast("Failed to schedule exam", {
        description: errorMessage,
      });
    },
  });

  const onSubmit = (values: ConductExamFormValues) => {
    // Manually validate if a date has been selected, as it's no longer in Zod schema
    if (!selectedDate) {
      // No need for form.setError('date') here as it's not in the Zod schema
      toast("Validation Error", {
        description: "Please select a date for the exam.",
      });
      return;
    }

    const [startHour, startMinute] = values.start_time.split(':').map(Number);
    const [endHour, endMinute] = values.end_time.split(':').map(Number);

    // Create full datetime objects with the selected date
    const fullStartTime = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      startHour,
      startMinute
    );
    const fullEndTime = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      endHour,
      endMinute
    );

    // Ensure timezone is UTC for consistency with backend (FastAPI/Pydantic handling)
    // Convert to ISO string, which Pydantic's datetime will parse correctly
    const isoFullStartTime = fullStartTime.toISOString();
    const isoFullEndTime = fullEndTime.toISOString();

    // Construct the payload STRICTLY according to backend's ExamConductSchema
    const payload = {
      title: values.title,
      description: values.description,
      batch_id: values.batch_id,
      start_time: isoFullStartTime,
      end_time: isoFullEndTime,
      question_ids: values.question_ids,
      duration_minutes: values.duration_minutes,
      passing_percentage: values.passing_percentage,
    };

    console.log("Payload sent to backend:", payload);
    console.log("Form validation errors (should be empty):", form.formState.errors);

    conductExamMutation.mutate(payload);
  };

  const batchesToRender = batches || [];

  return (
    <div className="container mx-auto bg-background pt-6 px-6 pb-0">
        <h1 className="text-3xl font-bold mb-6">Conduct Exam</h1>
        <p className="text-muted-foreground mb-8">Select a batch, schedule the exam, and assign questions.</p>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              {/* Left Column: Batch and Schedule */}
              <div className="lg:col-span-2 space-y-6">
                <h2 className="text-2xl font-semibold">1. Exam Details</h2>
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-lg font-semibold">Exam Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Frontend Developer Assessment" {...field} />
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
                      <FormLabel className="text-lg font-semibold">Description (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="A brief description of the exam" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <h2 className="text-2xl font-semibold mt-6">2. Select Batch & Schedule</h2>
                <FormField
                  control={form.control}
                  name="batch_id"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-lg font-semibold">Available Batches</FormLabel>
                      <FormDescription>
                        Select a batch to schedule an exam for. Only unscheduled batches are shown.
                      </FormDescription>
                      <FormControl>
                        <RadioGroup
                          onValueChange={(value) => field.onChange(Number(value))}
                          value={String(field.value || '')}
                          className="grid grid-cols-1 gap-4"
                        >
                          {isLoadingBatches ? (
                            <p className="text-muted-foreground">Loading batches...</p>
                          ) : isErrorBatches ? (
                            <p className="text-red-500">Error fetching batches.</p>
                          ) : batchesToRender.length > 0 ? (
                            batchesToRender.map((batch) => (
                              <div key={batch.id} className="flex items-center gap-2">
                                <FormItem className="flex-1">
                                  <FormControl>
                                    <RadioGroupItem value={String(batch.id)} id={String(batch.id)} className="peer sr-only" />
                                  </FormControl>
                                  <FormLabel
                                    htmlFor={String(batch.id)}
                                    className="flex flex-col items-start rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                                  >
                                    <span className="font-bold text-lg">{batch.title}</span>
                                    <span className="text-sm text-muted-foreground mt-1">{batch.description}</span>
                                  </FormLabel>
                                </FormItem>
                              </div>
                            ))
                          ) : (
                            <p className="text-muted-foreground">No available batches to schedule.</p>
                          )}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Card>
                  <CardHeader>
                    <CardTitle>Schedule</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* The date field is now explicitly managed by useState for the Calendar */}
                    <FormItem className="flex flex-col">
                        <FormLabel>Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !selectedDate && 'text-muted-foreground')}>
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {selectedDate ? format(selectedDate, 'PPP') : <span>Pick a date</span>}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={selectedDate}
                              onSelect={setSelectedDate} // Update local state directly
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        {/* Manually display error for date if not selected */}
                        {!selectedDate && form.formState.isSubmitted && ( // Only show if submitted and date is missing
                          <p className="text-sm font-medium text-destructive">A date is required.</p>
                        )}
                      </FormItem>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField name="start_time" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start Time</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent>
                              {timeOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField name="end_time" render={({ field }) => (
                        <FormItem>
                          <FormLabel>End Time</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select an end time" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {timeOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <FormField name="duration_minutes" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Calculated Duration</FormLabel>
                        <FormControl>
                          <Input type="number" value={field.value} readOnly className="bg-gray-100 dark:bg-gray-700" />
                        </FormControl>
                        {duration !== null && duration > 0 ? (
                          <FormDescription>
                            This exam will be {duration} minutes long.
                          </FormDescription>
                        ) : (
                          <FormDescription className="text-red-500">Please select valid start and end times to calculate duration.</FormDescription>
                        )}
                        <FormMessage />
                      </FormItem>
                    )} />
                  </CardContent>
                </Card>

                <FormField
                  control={form.control}
                  name="passing_percentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-lg font-semibold">Passing Percentage</FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={(value) => {
                            if (value === 'other') {
                              setShowManualPassingPercentage(true);
                              field.onChange(0); // Reset value when switching to manual input
                            } else {
                              setShowManualPassingPercentage(false);
                              field.onChange(Number(value));
                            }
                          }}
                          value={showManualPassingPercentage ? 'other' : String(field.value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select passing percentage" />
                          </SelectTrigger>
                          <SelectContent>
                            {[50, 60, 70, 80, 90, 95].map(percentage => (
                              <SelectItem key={percentage} value={String(percentage)}>{percentage}%</SelectItem>
                            ))}
                            <SelectItem value="other">Other (Manual Input)</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      {showManualPassingPercentage && (
                        <FormControl className="mt-2">
                          <Input
                            type="number"
                            placeholder="Enter custom percentage (0-100)"
                            {...field}
                            onChange={event => field.onChange(Number(event.target.value))}
                            min={0}
                            max={100}
                          />
                        </FormControl>
                      )}
                      <FormDescription>
                        Candidates must score above this percentage to pass the exam.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Right Column: Select Questions */}
              <div className="lg:col-span-3 space-y-6">
                <h2 className="text-2xl font-semibold">2. Select Questions</h2>
                <Input placeholder="Search questions..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="mb-4" />
                <Tabs defaultValue="All" className="w-full" onValueChange={(value) => setActiveTab(value as 'IT' | 'Non-IT' | 'All')}>
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="All">All</TabsTrigger>
                    <TabsTrigger value="IT">IT Questions</TabsTrigger>
                    <TabsTrigger value="Non-IT">Non-IT Questions</TabsTrigger>
                  </TabsList>
                  <TabsContent value={activeTab}>
                    <div className="border rounded-md mt-2 max-h-[400px] overflow-y-auto">
                      {isLoadingQuestions ? (
                        <p className="p-4 text-center">Loading questions...</p>
                      ) : isErrorQuestions ? (
                        <p className="p-4 text-center text-red-500">Failed to load questions.</p>
                      ) : filteredQuestions.length > 0 ? (
                        <table className="w-full">
                          <tbody>
                            {filteredQuestions.map(q => (
                              <tr key={q.id}>
                                <td className="p-2">
                                  <Checkbox
                                    checked={form.watch('question_ids').includes(q.id)}
                                    onCheckedChange={checked => {
                                      const current = form.watch('question_ids');
                                      const newSelected = checked ? [...current, q.id] : current.filter(id => id !== q.id);
                                      form.setValue('question_ids', newSelected, { shouldValidate: true });
                                    }}
                                  />
                                </td>
                                <td className="p-2">{q.text}</td>
                                <td className="p-2">{q.subject}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <p className="p-4 text-center text-muted-foreground">No questions found for this category.</p>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
                <FormField name="question_ids" render={() => <FormMessage />} />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={conductExamMutation.isPending}>
                {conductExamMutation.isPending ? 'Conducting Exam...' : 'Conduct Exam and Send Links'}
              </Button>
            </div>
          </form>
        </Form>
    </div>
  );
};

export default ConductExamPage;