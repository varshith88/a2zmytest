import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Trash2, Edit, Upload, Plus } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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
} from '@/components/ui/alert-dialog';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const questionSchema = z.object({
  text: z.string().min(1, 'Question text is required.'),
  difficulty: z.string().optional(),
  question_type: z.enum(['multiple_choice', 'short_answer', 'true_false', 'MCQ'], {
    required_error: 'Question type is required.',
  }),
  category: z.enum(['IT', 'Non-IT'], {
    required_error: 'Category is required.',
  }),
  subject: z.string().optional(),
  options: z.string().optional(),
  correct_answer: z.string().optional(),
});

type QuestionFormValues = z.infer<typeof questionSchema>;

interface Question {
  id: number;
  text: string;
  difficulty: string;
  question_type: string;
  category: string;
  subject: string;
  options?: string | string[];
  correct_answer: string;
  created_at: string;
  updated_at: string;
  created_by_user_id: number;
  company_id: number;
}

const QuestionsPage: React.FC = () => {
  const { toast } = useToast();
  const { token, user, refetchUser } = useAuth();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [activeCategory, setActiveCategory] = useState<"IT" | "Non-IT">("IT");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [questionToDeleteId, setQuestionToDeleteId] = useState<number | null>(null);
  const [searchText, setSearchText] = useState<string>("");

  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(questionSchema),
    defaultValues: {
      text: '',
      difficulty: 'Easy',
      question_type: 'multiple_choice',
      category: 'IT',
      subject: '',
      options: '',
      correct_answer: '',
    },
  });

  // Fetch Questions
  const { data: questions, isLoading, isError, error, refetch } = useQuery<Question[], Error>({
    queryKey: ['questions', activeCategory, user?.id, searchText],
    queryFn: async () => {
      if (!token) {
        console.error("No authentication token available");
        throw new Error('Authentication token not available');
      }
      
      const params: { category?: string; created_by_user_id?: number; limit?: number; search?: string } = {};
      params.category = activeCategory;
      // Fetch a reasonable page size for UI responsiveness; backend supports pagination
      params.limit = 500;
      if (searchText.trim()) params.search = searchText.trim();

      if (user?.role === 'admin_supervisor' && user.id) {
        params.created_by_user_id = Number(user.id);
      }

      try {
      const response = await axios.get(`${API_BASE_URL}/questions/`, {
        headers: { Authorization: `Bearer ${token}` },
        params: params,
      });
      return response.data;
      } catch (error: any) {
        // Check if it's an authentication error
        if (error.response && error.response.status === 401) {
          console.error("Authentication error (401) when fetching questions");
          // Try to refresh the auth token
          throw new Error('Authentication failed - please log in again');
        }
        throw error;
      }
    },
    // Aggressive but bounded retry strategy suitable for cloud/network blips
    retry: 3,
    retryDelay: (attempt) => Math.min(2000 * attempt, 4000),
    staleTime: 60_000, // cache questions for 1 minute to avoid repeat fetches
    gcTime: 5 * 60_000,
  });

  // Handle auth error and retry
  useEffect(() => {
    if (isError && error && error.message.includes('Authentication failed')) {
      // Show a toast notification
      toast({
        title: "Session expired",
        description: "Your session has expired. Trying to reconnect...",
        variant: "destructive",
      });
      
      // Try to refresh the token and refetch
      const refreshAndRetry = async () => {
        try {
          // This will also update the token in the context if successful
          await refetchUser();
          // Refetch the questions with the new token
          setTimeout(() => {
            refetch();
          }, 1000); // Add a small delay
        } catch (refreshError) {
          console.error("Failed to refresh authentication:", refreshError);
          toast({
            title: "Authentication Error",
            description: "Please log in again to continue.",
            variant: "destructive",
          });
          // Redirect to login page
          window.location.href = "/login";
        }
      };
      
      refreshAndRetry();
    }
  }, [isError, error, toast, refetchUser, refetch]);

  // Create Question
  const createQuestionMutation = useMutation<Question, Error, any>({
    mutationFn: async (newQuestionData) => {
      if (!token) throw new Error('Authentication token not available');
      
      // Make a copy of the data to manipulate
      const dataToSend = { ...newQuestionData };
      
      // Ensure we're sending the proper format for the backend
      if (typeof dataToSend.options === 'string' && dataToSend.question_type === 'multiple_choice') {
        // Split by new line, clean up "Option X: " prefixes, and filter out empty strings
        const cleanedOptions = dataToSend.options.split('\n').map((option: string) => 
          option.replace(/^Option [a-zA-Z]:\s*/, '').trim()
        ).filter(option => option.length > 0);
        dataToSend.options = cleanedOptions;
      }
      
      console.log("Final data being sent to API (Create):", dataToSend);
      
      try {
        const response = await axios.post(`${API_BASE_URL}/questions/`, dataToSend, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
      } catch (error) {
        console.error("API Error Response:", error.response?.data || error.message);
        if (error.response?.data) {
          throw new Error(`Server error: ${JSON.stringify(error.response.data)}`);
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      toast({ title: 'Question Created', description: 'The new question has been added.' });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (err) => {
      console.error("Mutation error details:", err);
      toast({
        title: 'Failed to Create Question',
        description: err.message || 'An error occurred.',
        variant: 'destructive',
      });
    },
  });

  // Update Question
  const updateQuestionMutation = useMutation<Question, Error, any>({
    mutationFn: async (updatedQuestionData) => {
      if (!token || !editingQuestion) throw new Error('Authentication token or question ID not available');
      
      // Make a copy of the data to manipulate
      const dataToSend = { ...updatedQuestionData };
      
      // Ensure we're sending the proper format for the backend
      if (typeof dataToSend.options === 'string' && dataToSend.question_type === 'multiple_choice') {
        // Split by new line, clean up "Option X: " prefixes, and filter out empty strings
        const cleanedOptions = dataToSend.options.split('\n').map((option: string) => 
          option.replace(/^Option [a-zA-Z]:\s*/, '').trim()
        ).filter(option => option.length > 0);
        dataToSend.options = cleanedOptions;
      }
      
      console.log("Final update data being sent to API (Update):", dataToSend);
      
      const response = await axios.put(`${API_BASE_URL}/questions/${editingQuestion.id}`, dataToSend, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      toast({ title: 'Question Updated', description: 'The question has been updated.' });
      setIsDialogOpen(false);
      setEditingQuestion(null);
    },
    onError: (err) => {
      console.error("Mutation error details:", err);
      toast({
        title: 'Failed to Update Question',
        description: err.message || 'An error occurred while updating the question.',
        variant: 'destructive',
      });
    },
  });

  // Delete Question
  const deleteQuestionMutation = useMutation<void, Error, number>({
    mutationFn: async (questionId) => {
      if (!token) throw new Error('Authentication token not available');
      await axios.delete(`${API_BASE_URL}/questions/${questionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      toast({ title: 'Question Deleted', description: 'The question has been removed.' });
      setIsDeleteDialogOpen(false); // Close the dialog after successful deletion
      setQuestionToDeleteId(null); // Clear the ID
    },
    onError: (err) => {
      console.error("Mutation error details:", err);
      toast({
        title: 'Failed to Delete Question',
        description: err.message || 'An error occurred.',
        variant: 'destructive',
      });
    },
  });

  // Upload Questions
  const uploadQuestionsMutation = useMutation<any, Error, File>({
    mutationFn: async (file: File) => {
      if (!token) throw new Error('Authentication token not available');

      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await axios.post(`${API_BASE_URL}/questions/upload/`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      } catch (error: any) {
        console.error("API Error Response during upload:", error.response?.data || error.message);
        if (error.response && error.response.data && error.response.data.detail) {
          throw new Error(`Server error during upload: ${error.response.data.detail}`);
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      toast({ title: 'Questions Uploaded', description: 'Your questions have been successfully uploaded.' });
      setIsUploadDialogOpen(false);
      setSelectedFile(null);
    },
    onError: (err) => {
      console.error("Mutation error details during upload:", err);
      toast({
        title: 'Upload Failed',
        description: err.message || 'An error occurred during file upload.',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (values: QuestionFormValues) => {
    if (editingQuestion) {
      updateQuestionMutation.mutate(values);
    } else {
      createQuestionMutation.mutate(values);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleUploadSubmit = () => {
    if (selectedFile) {
      uploadQuestionsMutation.mutate(selectedFile);
    } else {
      toast({ title: 'No file selected', description: 'Please select a CSV file to upload.', variant: 'destructive' });
    }
  };

  const handleEditClick = (question: Question) => {
    setEditingQuestion(question);
    let parsedOptions: string[] = [];
    if (typeof question.options === 'string' && question.options.startsWith('[') && question.options.endsWith(']')) {
      try {
        parsedOptions = JSON.parse(question.options);
      } catch (e) {
        console.error("Failed to parse options JSON string:", e);
        parsedOptions = [];
      }
    } else if (Array.isArray(question.options)) {
      parsedOptions = question.options;
    }

    // Set form values for editing
    form.reset({
      text: question.text,
      difficulty: question.difficulty,
      question_type: question.question_type as 'multiple_choice' | 'short_answer' | 'true_false' | 'MCQ',
      category: question.category as 'IT' | 'Non-IT',
      subject: question.subject,
      options: question.question_type === 'multiple_choice' && parsedOptions.length > 0
                 ? parsedOptions.map((opt: string, index: number) => `Option ${String.fromCharCode(97 + index)}: ${opt}`).join('\n')
                 : '', // Always provide an empty string if not applicable or parsed options are empty
      correct_answer: question.correct_answer,
    });
    setIsDialogOpen(true);
  };

  const handleAddClick = (defaultType: "IT" | "Non-IT" = 'IT') => {
    setEditingQuestion(null);
    form.reset();
    form.setValue('category', defaultType);
    form.setValue('question_type', 'multiple_choice'); // Default to multiple_choice
    form.setValue('difficulty', 'Easy'); // Default to Easy
    setIsDialogOpen(true);
  };

  const handleDeleteClick = (questionId: number) => {
    setQuestionToDeleteId(questionId);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (questionToDeleteId) {
      deleteQuestionMutation.mutate(questionToDeleteId);
    }
  };

  // Add login redirect UI if we're getting authentication errors
  if (isError && error && error.message.includes('Authentication')) {
    return (
      <div className="container mx-auto py-8 flex flex-col items-center justify-center">
        <h1 className="text-3xl font-bold mb-6 text-red-500">Authentication Error</h1>
        <p className="mb-4">Your session has expired or you are not logged in. Please log in again to continue.</p>
        <button 
          onClick={() => window.location.href = "/login"}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors"
        >
          Login Now
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Manage Questions</h1>

      <div className="flex justify-between items-center mb-4 space-x-2">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="Search questions (text or subject)..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Upload className="mr-2 h-4 w-4" /> Upload Questions
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Questions</DialogTitle>
              <DialogDescription>
                Upload a CSV or Excel file containing questions. The file should have columns for 'text', 'difficulty', 'type', 'subject', 'options' (optional, for multiple choice), and 'correct_answer'.
              </DialogDescription>
            </DialogHeader>
            <Input type="file" accept=".csv, .xls, .xlsx" onChange={handleFileChange} />
            <DialogFooter>
              <Button onClick={handleUploadSubmit} disabled={uploadQuestionsMutation.isPending || !selectedFile}>
                {uploadQuestionsMutation.isPending ? 'Uploading...' : 'Upload'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleAddClick(activeCategory === 'IT' ? 'IT' : 'Non-IT')}>
              <Plus className="mr-2 h-4 w-4" /> Create New Question
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingQuestion ? 'Edit Question' : 'Create New Question'}</DialogTitle>
              <DialogDescription>
                {editingQuestion ? 'Edit the details of the question.' : 'Fill in the details for a new question.'}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="text"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Question Text</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Enter question text" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem className="hidden">
                      <FormControl>
                        <Input type="hidden" {...field} value={activeCategory} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="question_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Question Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                          <SelectItem value="short_answer">Short Answer</SelectItem>
                          <SelectItem value="true_false">True/False</SelectItem>
                          <SelectItem value="MCQ">MCQ</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Data Structures, History" {...field} />
                      </FormControl>
                      <FormDescription>Optional: The subject or topic of the question.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="difficulty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Difficulty</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select difficulty" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="options"
                  render={({ field }) => (
                    <FormItem className={form.watch('question_type') === 'multiple_choice' ? 'block' : 'hidden'}>
                      <FormLabel>Options (one per line)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Enter each option on a new line" {...field} />
                      </FormControl>
                      <FormDescription>
                        For multiple choice questions, enter each option on a new line. Example: "Option a: ...\nOption b: ..."
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="correct_answer"
                  render={({ field }) => (
                    <FormItem className={form.watch('question_type') === 'short_answer' || form.watch('question_type') === 'true_false' ? 'block' : 'hidden'}>
                      <FormLabel>Correct Answer</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter the correct answer" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createQuestionMutation.isPending || updateQuestionMutation.isPending}>
                    {editingQuestion ? (updateQuestionMutation.isPending ? 'Saving...' : 'Save Changes') : (createQuestionMutation.isPending ? 'Creating...' : 'Create Question')}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={activeCategory} onValueChange={(value) => setActiveCategory(value as "IT" | "Non-IT")}>
        <TabsList className="grid w-fit grid-cols-2">
          <TabsTrigger value="IT">IT Questions</TabsTrigger>
          <TabsTrigger value="Non-IT">Non-IT Questions</TabsTrigger>
        </TabsList>

        <TabsContent value="IT" className="mt-0">
          {isLoading ? (
            <div>Loading IT questions...</div>
          ) : isError ? (
            <div className="text-red-500">Error loading IT questions: {error?.message || 'Network Error'}</div>
          ) : (
            <div className="rounded-md border overflow-y-auto max-h-[70vh]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Text</TableHead>
                    <TableHead className="w-[100px]">Category</TableHead>
                    <TableHead className="w-[150px]">Question Type</TableHead>
                    <TableHead className="w-[100px]">Subject</TableHead>
                    <TableHead className="w-[100px]">Difficulty</TableHead>
                    <TableHead className="w-[300px]">Options</TableHead>
                    <TableHead className="w-[150px]">Correct Answer</TableHead>
                    <TableHead className="w-[150px]">Created At</TableHead>
                    <TableHead className="w-[150px]">Updated At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {questions?.filter(q => q.category === 'IT').map((question) => (
                    <TableRow key={question.id}>
                      <TableCell className="font-medium">{question.text}</TableCell>
                      <TableCell>{question.category}</TableCell>
                      <TableCell>{question.question_type}</TableCell>
                      <TableCell>{question.subject}</TableCell>
                      <TableCell>{question.difficulty}</TableCell>
                      <TableCell>
                        {(() => {
                          if (question.options && (question.question_type === 'multiple_choice' || question.question_type === 'MCQ')) {
                            // Ensure options is an array (it should be coming as one from backend)
                            const optionsArray = Array.isArray(question.options) 
                                ? question.options 
                                : (typeof question.options === 'string' && question.options.startsWith('[')) 
                                  ? JSON.parse(question.options) : [];

                            if (Array.isArray(optionsArray) && optionsArray.length > 0) {
                              return (
                                <ul className="list-disc list-inside">
                                  {optionsArray.map((option, idx) => (
                                    <li key={idx}>{option}</li>
                                  ))}
                                </ul>
                              );
                            } else {
                              return '-'; // Display hyphen if options are empty or not a valid array
                            }
                          } else {
                            return '-'; // Display hyphen for non-multiple choice questions or if no options
                          }
                        })()}
                      </TableCell>
                      <TableCell>{question.correct_answer}</TableCell>
                      <TableCell>{new Date(question.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</TableCell>
                      <TableCell>{new Date(question.updated_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button variant="outline" size="sm" onClick={() => handleEditClick(question)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog open={isDeleteDialogOpen && questionToDeleteId === question.id} onOpenChange={setIsDeleteDialogOpen}>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="sm" onClick={() => handleDeleteClick(question.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This will permanently delete your
                                  question and remove your data from our servers.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={confirmDelete}>Continue</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="Non-IT" className="mt-0">
          <h2 className="text-2xl font-semibold mb-4">Non-IT Questions</h2>
          {isLoading ? (
            <div>Loading Non-IT questions...</div>
          ) : isError ? (
            <div className="text-red-500">Error loading Non-IT questions: {error?.message || 'Network Error'}</div>
          ) : (
            <div className="rounded-md border overflow-y-auto max-h-[70vh]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Text</TableHead>
                    <TableHead className="w-[100px]">Category</TableHead>
                    <TableHead className="w-[150px]">Question Type</TableHead>
                    <TableHead className="w-[100px]">Subject</TableHead>
                    <TableHead className="w-[100px]">Difficulty</TableHead>
                    <TableHead className="w-[300px]">Options</TableHead>
                    <TableHead className="w-[150px]">Correct Answer</TableHead>
                    <TableHead className="w-[150px]">Created At</TableHead>
                    <TableHead className="w-[150px]">Updated At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {questions?.filter(q => q.category === 'Non-IT').map((question) => (
                    <TableRow key={question.id}>
                      <TableCell className="font-medium">{question.text}</TableCell>
                      <TableCell>{question.category}</TableCell>
                      <TableCell>{question.question_type}</TableCell>
                      <TableCell>{question.subject}</TableCell>
                      <TableCell>{question.difficulty}</TableCell>
                      <TableCell>
                        {(() => {
                          if (question.options && (question.question_type === 'multiple_choice' || question.question_type === 'MCQ')) {
                            // Ensure options is an array (it should be coming as one from backend)
                            const optionsArray = Array.isArray(question.options) 
                                ? question.options 
                                : (typeof question.options === 'string' && question.options.startsWith('[')) 
                                  ? JSON.parse(question.options) : [];

                            if (Array.isArray(optionsArray) && optionsArray.length > 0) {
                              return (
                                <ul className="list-disc list-inside">
                                  {optionsArray.map((option, idx) => (
                                    <li key={idx}>{option}</li>
                                  ))}
                                </ul>
                              );
                            } else {
                              return '-'; // Display hyphen if options are empty or not a valid array
                            }
                          } else {
                            return '-'; // Display hyphen for non-multiple choice questions or if no options
                          }
                        })()}
                      </TableCell>
                      <TableCell>{question.correct_answer}</TableCell>
                      <TableCell>{new Date(question.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</TableCell>
                      <TableCell>{new Date(question.updated_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button variant="outline" size="sm" onClick={() => handleEditClick(question)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog open={isDeleteDialogOpen && questionToDeleteId === question.id} onOpenChange={setIsDeleteDialogOpen}>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="sm" onClick={() => handleDeleteClick(question.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This will permanently delete your
                                  question and remove your data from our servers.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={confirmDelete}>Continue</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default QuestionsPage;