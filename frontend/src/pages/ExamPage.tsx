import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { format, isBefore, isAfter, differenceInSeconds } from 'date-fns';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { CheckCircle, XCircle, Clock, Check, HelpCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const passwordFormSchema = z.object({
  batch_password: z.string().min(1, { message: "Batch password is required." }),
});

type PasswordFormValues = z.infer<typeof passwordFormSchema>;

interface QuestionForCandidate {
  id: number;
  text: string;
  question_type: string;
  subject: string | null;
  options: string[] | null;
  difficulty: string | null;
  category: string;
  unique_exam_link: string | null;
  password_required?: boolean;
}

interface Exam {
  id: number;
  title: string;
  description: string | null;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  start_time: string;
  end_time: string;
  total_questions: number;
  unique_exam_link: string | null;
  questions: QuestionForCandidate[];
}

interface ExamResult {
  score: number;
  passed: boolean;
  message: string;
  correct_answers: number;
  total_questions: number;
}

type ExamStatus = 'loading' | 'waiting' | 'ready' | 'error';

const ExamPage: React.FC = () => {
  const { examLink } = useParams<{ examLink: string }>();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const { toast } = useToast();

  const [exam, setExam] = useState<Exam | null>(null);
  const [examStatus, setExamStatus] = useState<ExamStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [examStarted, setExamStarted] = useState<boolean>(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [timeUntilStart, setTimeUntilStart] = useState<number>(0);
  const [timerId, setTimerId] = useState<NodeJS.Timeout | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState<boolean>(false);
  const [isPasswordVerified, setIsPasswordVerified] = useState<boolean>(false);
  const [securityEnabled, setSecurityEnabled] = useState<boolean>(false);
  const [violationCount, setViolationCount] = useState<number>(0);
  const WARNING_LIMIT = 3; // warn up to 3 times
  const SUBMIT_LIMIT = 6;  // on 6th violation, auto-submit
  const [fullscreenExitCount, setFullscreenExitCount] = useState<number>(0);
  const FULLSCREEN_SUBMIT_THRESHOLD = 4; // on 4th fullscreen exit, auto-submit

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: {
      batch_password: '',
    },
  });

  useEffect(() => {
    const fetchExam = async () => {
      if (!examLink) {
        setExamStatus('error');
        setError("Exam link is missing.");
        return;
      }
      try {
        const response = await axios.get(`${API_BASE_URL}/exam/verify/${examLink}`);
        setExam(response.data);
        const now = new Date();
        const startTime = new Date(response.data.start_time);
        const endTime = new Date(response.data.end_time);

        console.log("Current time (now):", now);
        console.log("Exam start time (startTime):", startTime);
        console.log("Exam end time (endTime):", endTime);
        console.log("isBefore(now, startTime):", isBefore(now, startTime));
        console.log("isAfter(now, endTime):", isAfter(now, endTime));
        console.log("password_required:", response.data.password_required);

        if (isBefore(now, startTime)) {
          setExamStatus('waiting');
          setTimeUntilStart(differenceInSeconds(startTime, now));
          return;
        }

        if (isAfter(now, endTime)) {
          setExamStatus('error');
          setError("This exam has already ended.");
          return;
        }
        
        if (response.data.password_required) {
            setExamStatus('waiting');
            setShowPasswordPrompt(true);
            return;
        }
        
        setExamStatus('ready');
      } catch (err: any) {
        console.error("Error fetching exam:", err);
        setExamStatus('error');
        setError(err.response?.data?.detail || "Failed to load exam details.");
      }
    };
    fetchExam();

    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [examLink]);
  
  useEffect(() => {
    if (examStatus === 'waiting' && timeUntilStart > 0) {
      const timer = setInterval(() => {
        setTimeUntilStart(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            if (!showPasswordPrompt) {
              window.location.reload();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [examStatus, timeUntilStart, showPasswordPrompt]);

  const handleTimeUp = () => {
    toast({
        title: "Time's Up!",
        description: "Your time has expired. Submitting your exam automatically.",
        variant: "destructive"
    });
    handleSubmit();
  };
  
  const startExam = () => {
    if (exam && (!showPasswordPrompt || isPasswordVerified)) {
      // Request fullscreen for better focus
      const el: any = document.documentElement;
      if (el && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {/* ignore */});
      }
      setExamStarted(true);
      setSecurityEnabled(true);
      const durationInSeconds = exam.duration_minutes * 60;
      setTimeLeft(durationInSeconds);
      const id = setInterval(() => {
        setTimeLeft((prevTime) => {
          if (prevTime <= 1) {
            clearInterval(id);
            handleTimeUp();
            return 0;
          }
          return prevTime - 1;
        });
      }, 1000);
      setTimerId(id);
      toast({
        title: "Exam Started",
        description: "Good luck!",
        variant: "default",
      });
    }
  };

  // Security: disable copy/paste, context menu, certain shortcuts; monitor fullscreen
  useEffect(() => {
    if (!securityEnabled) return;

    const preventDefault = (e: Event) => e.preventDefault();

    const recordViolation = (reason: string) => {
      setViolationCount((prev) => {
        const next = prev + 1;
        const remainingToSubmit = Math.max(SUBMIT_LIMIT - next, 0);
        if (next < WARNING_LIMIT) {
          toast({ title: 'Focus warning', description: `Please keep the exam in focus. (${next}/${WARNING_LIMIT})` });
        } else if (next === WARNING_LIMIT) {
          toast({ title: 'Final warning', description: `Further violations may lead to auto-submit.` });
        } else if (next < SUBMIT_LIMIT) {
          toast({ title: 'Violation recorded', description: `${remainingToSubmit} more violation(s) will auto-submit your exam.` });
        } else {
          toast({ title: 'Auto-submitting', description: 'Exceeded allowed violations. Submitting your answers now.' });
          // Submit asynchronously to avoid blocking event loop
          setTimeout(() => {
            handleSubmit();
          }, 0);
        }
        return next;
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      const blockedCombos = (
        (ctrl && ['c','x','v','s','p','u'].includes(key)) || // copy/cut/paste/save/print/view-source
        (ctrl && e.shiftKey && ['i','j','c'].includes(key)) || // devtools
        ['f12','printscreen'].includes(key)
      );
      if (blockedCombos) {
        e.preventDefault();
        e.stopPropagation();
        if (key === 'printscreen') {
          // Attempt to clear clipboard (best-effort)
          if (navigator.clipboard && 'writeText' in navigator.clipboard) {
            try { (navigator.clipboard as any).writeText('Screenshots are disabled during the exam.'); } catch {}
          }
        }
        recordViolation('blocked-shortcut');
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        recordViolation('tab-switch');
      }
    };

    const onFullscreenChange = () => {
      const fs = document.fullscreenElement != null;
      if (!fs) {
        // Track fullscreen exits separately and enforce stricter rule
        setFullscreenExitCount((prev) => {
          const next = prev + 1;
          if (next >= FULLSCREEN_SUBMIT_THRESHOLD) {
            toast({ title: 'Auto-submitting', description: 'Exited fullscreen too many times.' });
            // Best-effort exit and submit
            try { document.exitFullscreen?.(); } catch {}
            setTimeout(() => handleSubmit(), 0);
          } else {
            toast({ title: 'Fullscreen required', description: `Please stay in fullscreen. (${next}/${FULLSCREEN_SUBMIT_THRESHOLD - 1} warnings)` });
            const el: any = document.documentElement;
            el?.requestFullscreen?.().catch(() => {/* ignore */});
          }
          return next;
        });
      }
    };

    const onWindowBlur = () => recordViolation('window-blur');

    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('copy', preventDefault);
    document.addEventListener('cut', preventDefault);
    document.addEventListener('paste', preventDefault);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('copy', preventDefault);
      document.removeEventListener('cut', preventDefault);
      document.removeEventListener('paste', preventDefault);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [securityEnabled, toast]);

  const navigateToQuestion = (index: number) => {
    if (index >= 0 && index < (exam?.questions.length || 0)) {
      setCurrentQuestionIndex(index);
    }
  };

  const handleAnswerSelect = (questionId: number, answer: string) => {
    setAnswers(prev => ({...prev, [questionId]: answer}));
  }

  const handleSubmit = async () => {
    if(isSubmitting) return;
    setIsSubmitting(true);
    if(timerId) clearInterval(timerId);

    try {
      const response = await axios.post(
        `${API_BASE_URL}/exam/submit/${examLink}`,
        { answers }
      );
      setExamResult(response.data);
      toast({
        title: "Exam Submitted!",
        description: "Your results are now available."
      })
    } catch (err: any) {
       console.error("Error submitting exam:", err);
       setError(err.response?.data?.detail || "Failed to submit your exam.");
       setExamStatus('error');
    } finally {
        setIsSubmitting(false);
        setExamStarted(false); 
    }
  }

  const handlePasswordSubmit = async (values: PasswordFormValues) => {
    if (!examLink) return;
    try {
      const response = await axios.post(`${API_BASE_URL}/exam/verify-batch-password/${examLink}`, {
        batch_password: values.batch_password,
      });
      if (response.data.access_granted) {
        setIsPasswordVerified(true);
        setExamStatus('ready');
        toast({
          title: "Access Granted",
          description: "Batch password verified successfully."
        });
        startExam();
      }
    } catch (err: any) {
      console.error("Error verifying batch password:", err);
      toast({
        title: "Verification Failed",
        description: err.response?.data?.detail || "Incorrect batch password.",
        variant: "destructive"
      });
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    const parts = [];
    if (hours > 0) parts.push(hours.toString().padStart(2, '0'));
    parts.push(minutes.toString().padStart(2, '0'));
    parts.push(remainingSeconds.toString().padStart(2, '0'));

    return parts.join(':');
  };

  if (examStatus === 'loading') {
    return <div className="text-center text-slate-600 dark:text-slate-400 min-h-screen flex items-center justify-center">Loading exam...</div>;
  }
  
  if (examStatus === 'waiting') {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
            <Card className="w-full max-w-lg text-center p-6">
                <CardHeader>
                    <Clock className="mx-auto h-12 w-12 text-blue-500 mb-4" />
                    <CardTitle className="text-2xl">
                        {showPasswordPrompt ? "Batch Password Required" : "The Exam Has Not Started Yet"}
                    </CardTitle>
                    <CardDescription>
                        {showPasswordPrompt 
                            ? "Please enter the batch password to start the exam." 
                            : "Please wait for the exam to begin. This page will refresh automatically."}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {showPasswordPrompt ? (
                        <Form {...passwordForm}>
                            <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)} className="space-y-4">
                                <FormField
                                    control={passwordForm.control}
                                    name="batch_password"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Batch Password</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    type="password" 
                                                    placeholder="Enter batch password" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button type="submit" className="w-full" disabled={passwordForm.formState.isSubmitting}>
                                    {passwordForm.formState.isSubmitting ? 'Verifying...' : 'Verify Password'}
                                </Button>
                            </form>
                        </Form>
                    ) : (
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                            <p className="text-sm text-blue-800 dark:text-blue-200">Starts In</p>
                            <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">{formatTime(timeUntilStart)}</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
  }

  if (examStatus === 'error') {
    return (
      <div className="text-center min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-red-600">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-700 dark:text-slate-300">{error}</p>
            <Button onClick={() => navigate(-1)} className="mt-4">Go Back</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="text-center text-slate-600 dark:text-slate-400 min-h-screen flex items-center justify-center">
        Exam data is not available.
      </div>
    );
  }

  if (examResult) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center">
             <Card className="w-full max-w-2xl text-center">
                <CardHeader>
                    <CardTitle className="text-2xl">Exam Results</CardTitle>
                    <CardDescription>Results for: {exam?.title}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Alert variant={examResult.passed ? "default" : "destructive"}>
                      {examResult.passed ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      <AlertTitle>{examResult.passed ? "Congratulations!" : "Status"}</AlertTitle>
                      <AlertDescription>
                        {examResult.message}
                      </AlertDescription>
                    </Alert>
                    <div className="flex justify-around items-center p-4 bg-slate-100 dark:bg-slate-800 rounded-lg">
                        <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Your Score</p>
                            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{examResult.score.toFixed(2)}%</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Correct Answers</p>
                            <p className="text-3xl font-bold">{examResult.correct_answers} / {examResult.total_questions}</p>
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button onClick={() => navigate('/dashboard')} className="w-full">
                        Back to Dashboard
                    </Button>
                </CardFooter>
             </Card>
        </div>
      )
  }

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-slate-900 py-8 px-4 sm:px-6 lg:px-8 select-none"
    >
      {!examStarted ? (
        <div className="flex flex-col items-center">
            <Card className="w-full max-w-2xl">
              <CardHeader>
                <CardTitle className="text-slate-900 dark:text-white">{exam.title}</CardTitle>
                <CardDescription>{exam.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-slate-700 dark:text-slate-300">
                  <strong className="font-medium">Scheduled:</strong> {format(new Date(exam.start_time), 'PPP pp')} - {format(new Date(exam.end_time), 'PPP pp')}
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  <strong className="font-medium">Duration:</strong> {exam.duration_minutes} minutes
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  <strong className="font-medium">Total Questions:</strong> {exam.total_questions}
                </p>
              </CardContent>
              <CardFooter>
                <Button onClick={startExam} className="w-full">Start Exam</Button>
              </CardFooter>
            </Card>
        </div>
      ) : (
        <div className="container mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Main Content */}
            <div className="lg:col-span-8">
                <Card>
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <div>
                          <CardTitle className="text-2xl">{exam.title}</CardTitle>
                          <CardDescription>Question {currentQuestionIndex + 1} of {exam.questions.length}</CardDescription>
                        </div>
                        <div className="flex items-center space-x-2 p-2 rounded-lg bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-200">
                          <Clock className="h-6 w-6" />
                          <span className="text-2xl font-bold">{formatTime(timeLeft)}</span>
                        </div>
                      </div>
                      <Progress value={((currentQuestionIndex + 1) / exam.questions.length) * 100} className="mt-4" />
                    </CardHeader>
                    <CardContent className="p-6">
                        {(() => {
                          const q = exam.questions[currentQuestionIndex];
                          const qId = q.id;
                          const normalizeType = (t?: string) => {
                            const s = (t || '').toLowerCase().replace(/\s|-/g, '_');
                            if (['short_answer','shortanswer','sa','text'].includes(s)) return 'short_answer';
                            if (['true_false','true/false','tf','boolean','bool'].includes(s)) return 'true_false';
                            if (['mcq','multiple_choice','multiplechoice','mc'].includes(s)) return 'multiple_choice';
                            return s || 'multiple_choice';
                          };
                          const qType = normalizeType(q.question_type);
                          const isShort = qType === 'short_answer';
                          const isTF = qType === 'true_false';
                          const derivedOptions = (Array.isArray(q.options) && q.options.length > 0)
                            ? q.options
                            : (isTF ? ['true', 'false'] : []);
                          return (
                            <>
                              <p className="font-semibold text-lg mb-4">{q.text}</p>
                              {isShort ? (
                                <Input
                                  placeholder="Type your answer"
                                  value={(answers[qId] || '') as string}
                                  onChange={(e) => handleAnswerSelect(qId, e.target.value)}
                                />
                              ) : (
                                <RadioGroup
                                  onValueChange={(value) => handleAnswerSelect(qId, value)}
                                  value={answers[qId]}
                                  className="space-y-3"
                                >
                                  {derivedOptions.map((option, idx) => (
                                    <div key={idx} className="flex items-center space-x-3 p-3 rounded-md border border-slate-200 dark:border-slate-700 has-[:checked]:bg-blue-50 dark:has-[:checked]:bg-blue-900/20 has-[:checked]:border-blue-500">
                                      <RadioGroupItem value={option} id={`q${currentQuestionIndex}-o${idx}`} />
                                      <Label htmlFor={`q${currentQuestionIndex}-o${idx}`} className="flex-1 cursor-pointer">{isTF ? option.charAt(0).toUpperCase() + option.slice(1) : option}</Label>
                                    </div>
                                  ))}
                                  {derivedOptions.length === 0 && (
                                    <div className="text-sm text-slate-500">No options available for this question.</div>
                                  )}
                                </RadioGroup>
                              )}
                            </>
                          );
                        })()}
                    </CardContent>
                    <CardFooter className="flex justify-between">
                        <Button variant="outline" onClick={() => navigateToQuestion(currentQuestionIndex - 1)} disabled={currentQuestionIndex === 0}>Previous</Button>
                        {currentQuestionIndex < exam.questions.length - 1 ? (
                          <Button onClick={() => navigateToQuestion(currentQuestionIndex + 1)}>Next</Button>
                        ) : (
                          <Button onClick={handleSubmit} disabled={isSubmitting}>
                              {isSubmitting ? 'Submitting...' : 'Submit Exam'}
                          </Button>
                        )}
                    </CardFooter>
                </Card>
            </div>

            {/* Right Sidebar */}
            <div className="lg:col-span-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Question Navigator</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-5 md:grid-cols-6 lg:grid-cols-5 gap-2">
                      {exam.questions.map((q, index) => {
                        const isAnswered = answers.hasOwnProperty(q.id);
                        const isCurrent = index === currentQuestionIndex;
                        return (
                          <Button
                            key={q.id}
                            variant={isCurrent ? 'default' : isAnswered ? 'outline' : 'destructive'}
                            size="icon"
                            className={`h-10 w-10 rounded-full ${isAnswered && !isCurrent ? 'border-green-500 text-green-500' : ''}`}
                            onClick={() => navigateToQuestion(index)}
                          >
                            {index + 1}
                          </Button>
                        )
                      })}
                    </CardContent>
                </Card>
                <Card className="mt-4">
                  <CardHeader><CardTitle>Legend</CardTitle></CardHeader>
                  <CardContent className="space-y-2 text-sm">
                      <div className="flex items-center"><Button size="icon" variant="default" className="h-6 w-6 mr-2"> </Button> Current</div>
                      <div className="flex items-center"><Button size="icon" variant="outline" className="h-6 w-6 mr-2 border-green-500 text-green-500"> </Button> Answered</div>
                      <div className="flex items-center"><Button size="icon" variant="destructive" className="h-6 w-6 mr-2"> </Button> Not Answered</div>
                  </CardContent>
                </Card>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default ExamPage; 