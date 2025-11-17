import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { CalendarIcon, Check, ChevronsUpDown } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface Question {
  id: number;
  text: string;
  difficulty: string;
  type: string;
  subject: string;
}

const formSchema = z.object({
  title: z.string().min(2, { message: "Exam title must be at least 2 characters." }),
  description: z.string().optional(),
  start_time: z.date({ required_error: "A start date and time is required." }),
  end_time: z.date({ required_error: "An end date and time is required." }),
  duration_minutes: z.number().min(1, { message: "Duration must be at least 1 minute." }),
  question_ids: z.array(z.number()).min(1, { message: "Please select at least one question." }),
  candidate_file: z.any().refine((file) => file instanceof File, { message: "Candidate CSV file is required." }),
});

type ScheduleExamFormValues = z.infer<typeof formSchema>;

export const ScheduleExamForm: React.FC = () => {
  const { token, user } = useAuth();
  const { toast } = useToast();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<number[]>([]);

  const form = useForm<ScheduleExamFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      start_time: undefined,
      end_time: undefined,
      duration_minutes: 60,
      question_ids: [],
      candidate_file: undefined,
    },
  });

  const fetchQuestions = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/questions/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setQuestions(response.data);
    } catch (error) {
      console.error("Error fetching questions:", error);
      toast({
        title: "Error",
        description: "Failed to load questions.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (token) {
      fetchQuestions();
    }
  }, [token]);

  const handleQuestionSelect = (questionId: number) => {
    setSelectedQuestions((prevSelected) =>
      prevSelected.includes(questionId)
        ? prevSelected.filter((id) => id !== questionId)
        : [...prevSelected, questionId]
    );
  };

  useEffect(() => {
    form.setValue("question_ids", selectedQuestions);
  }, [selectedQuestions]);

  const onSubmit = async (values: ScheduleExamFormValues) => {
    const formData = new FormData();
    formData.append("title", values.title);
    formData.append("description", values.description || '');
    
    // Convert local dates to IST before sending to backend
    // Create date objects with explicit IST timezone info
    try {
      // Format dates to explicitly include timezone info (IST = UTC+5:30)
      const startTimeISO = new Date(
        values.start_time.getTime() - (values.start_time.getTimezoneOffset() * 60000)
      ).toISOString();
      
      const endTimeISO = new Date(
        values.end_time.getTime() - (values.end_time.getTimezoneOffset() * 60000)
      ).toISOString();
      
      console.log("Local start time:", values.start_time);
      console.log("Local end time:", values.end_time);
      console.log("ISO start time being sent:", startTimeISO);
      console.log("ISO end time being sent:", endTimeISO);
      
      formData.append("start_time", startTimeISO);
      formData.append("end_time", endTimeISO);
    } catch (error) {
      console.error("Error formatting dates:", error);
      toast({
        title: "Date formatting error",
        description: "There was an error formatting the exam dates.",
        variant: "destructive",
      });
      return;
    }
    
    formData.append("duration_minutes", values.duration_minutes.toString());
    formData.append("question_ids", JSON.stringify(values.question_ids));
    formData.append("candidate_file", values.candidate_file);

    try {
      const response = await axios.post(`${API_BASE_URL}/exams/`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      toast({
        title: "Exam Scheduled Successfully!",
        description: `Exam \'${response.data.title}\' has been scheduled for candidates from the CSV.`, 
      });
      form.reset();
      setSelectedQuestions([]);
    } catch (error: any) {
      console.error("Error scheduling exam:", error);
      toast({
        title: "Error scheduling exam",
        description: error.response?.data?.detail || "An unexpected error occurred.",
        variant: "destructive",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Exam Title</FormLabel>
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
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g., This exam covers React, HTML, CSS, and JavaScript." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="candidate_file"
          render={({ field: { value, onChange, ...fieldProps } }) => (
            <FormItem>
              <FormLabel>Upload Candidate CSV</FormLabel>
              <FormControl>
                <Input 
                  type="file" 
                  accept=".csv" 
                  onChange={(event) => onChange(event.target.files && event.target.files[0])}
                  {...fieldProps}
                />
              </FormControl>
              <FormDescription>
                Upload a CSV file containing candidate emails (and optionally names).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="start_time"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel className="mb-1">Start Time (IST)</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? format(field.value, "PPP HH:mm") : <span>Pick a date and time</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                    <div className="p-3 border-t border-slate-200 dark:border-slate-700">
                      <Input
                        type="time"
                        value={field.value ? format(field.value, "HH:mm") : ""}
                        onChange={(e) => {
                          const [hours, minutes] = e.target.value.split(':').map(Number);
                          const newDate = field.value ? new Date(field.value) : new Date();
                          newDate.setHours(hours, minutes);
                          field.onChange(newDate);
                        }}
                        className="w-full"
                      />
                    </div>
                  </PopoverContent>
                </Popover>
                <FormDescription>All times are in Indian Standard Time (IST)</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="end_time"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel className="mb-1">End Time (IST)</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? format(field.value, "PPP HH:mm") : <span>Pick a date and time</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                    <div className="p-3 border-t border-slate-200 dark:border-slate-700">
                      <Input
                        type="time"
                        value={field.value ? format(field.value, "HH:mm") : ""}
                        onChange={(e) => {
                          const [hours, minutes] = e.target.value.split(':').map(Number);
                          const newDate = field.value ? new Date(field.value) : new Date();
                          newDate.setHours(hours, minutes);
                          field.onChange(newDate);
                        }}
                        className="w-full"
                      />
                    </div>
                  </PopoverContent>
                </Popover>
                <FormDescription>All times are in Indian Standard Time (IST)</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="duration_minutes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Duration (Minutes)</FormLabel>
              <FormControl>
                <Input type="number" placeholder="e.g., 60" {...field} onChange={e => field.onChange(Number(e.target.value))} />
              </FormControl>
              <FormDescription>
                The expected duration of the exam in minutes.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="question_ids"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Select Questions</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant="outline"
                      role="combobox"
                      className={cn(
                        "w-full justify-between",
                        !field.value.length && "text-muted-foreground"
                      )}
                    >
                      {field.value.length > 0
                        ? `${field.value.length} question(s) selected`
                        : "Select questions..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                  <Command>
                    <CommandInput placeholder="Search questions..." />
                    <CommandList>
                      <CommandEmpty>No questions found.</CommandEmpty>
                      <CommandGroup>
                        {questions.map((question) => (
                          <CommandItem
                            key={question.id}
                            value={question.id.toString()}
                            onSelect={() => {
                              handleQuestionSelect(question.id);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedQuestions.includes(question.id)
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            {question.text}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <FormDescription>
                Select the questions to be included in this exam.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full">
          Schedule Exam
        </Button>
      </form>
    </Form>
  );
}; 