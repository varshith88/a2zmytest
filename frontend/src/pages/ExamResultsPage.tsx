import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { CheckCircle, XCircle, Download } from "lucide-react";
import { useApi } from "@/hooks/use-api";

interface SubmittedAnswerDetail {
  question_id: number;
  question_text: string;
  submitted_answer: string | null;
  correct_answer: string | null;
  is_correct: boolean;
}

interface CandidateResult {
  name: string;
  email: string;
  phone_number: string | null;
  score: number | null;
  status: string;
  submitted_at: string | null;
  candidate_answers: SubmittedAnswerDetail[] | null;
}

interface ExamResultsBreakdown {
  passed: CandidateResult[];
  failed: CandidateResult[];
  not_attended: CandidateResult[];
}

const CandidateResultTable = ({ candidates }: { candidates: CandidateResult[] }) => {
    if (candidates.length === 0) {
        return <p className="text-sm text-muted-foreground">No candidates in this category.</p>;
    }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Phone Number</TableHead>
          <TableHead>Score</TableHead>
          <TableHead>Submitted At</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {candidates.map((candidate) => (
          <Accordion key={candidate.email} type="single" collapsible className="w-full">
            <AccordionItem value="candidate-details">
              <TableRow>
                <TableCell>{candidate.name}</TableCell>
                <TableCell>{candidate.email}</TableCell>
                <TableCell>{candidate.phone_number || "N/A"}</TableCell>
                <TableCell>
                  {candidate.score !== null ? (
                    <Badge variant={candidate.score >= 60 ? "default" : "destructive"}>
                      {candidate.score.toFixed(2)}%
                    </Badge>
                  ) : (
                    "N/A"
                  )}
                </TableCell>
                <TableCell>
                  {candidate.submitted_at ? formatInTimeZone(new Date(candidate.submitted_at), 'Asia/Kolkata', 'PPP p') : "Not submitted"}
                </TableCell>
                <TableCell>
                    {candidate.candidate_answers && candidate.candidate_answers.length > 0 && (
                        <AccordionTrigger className="w-full text-right !no-underline pr-4">
                            View Answers
                        </AccordionTrigger>
                    )}
                </TableCell>
              </TableRow>
              {candidate.candidate_answers && candidate.candidate_answers.length > 0 && (
                <AccordionContent asChild>
                    <TableRow>
                        <TableCell colSpan={6} className="py-0 px-0">
                            <div className="overflow-x-auto w-full">
                                <Table className="w-full border-t border-slate-200 dark:border-slate-700">
                                    <TableHeader>
                                        <TableRow className="bg-slate-50 dark:bg-slate-700">
                                            <TableHead className="w-[5%]"></TableHead>
                                            <TableHead className="w-[40%]">Question</TableHead>
                                            <TableHead className="w-[25%]">Submitted Answer</TableHead>
                                            <TableHead className="w-[25%]">Correct Answer</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {candidate.candidate_answers.map((qa, index) => (
                                            <TableRow key={qa.question_id || index}>
                                                <TableCell className="text-center">
                                                    {qa.is_correct ? (
                                                        <CheckCircle className="text-green-500" size={20} />
                                                    ) : (
                                                        <XCircle className="text-red-500" size={20} />
                                                    )}
                                                </TableCell>
                                                <TableCell className="font-medium">{qa.question_text}</TableCell>
                                                <TableCell>{qa.submitted_answer || "No answer"}</TableCell>
                                                <TableCell>{qa.correct_answer || "N/A"}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </TableCell>
                    </TableRow>
                </AccordionContent>
              )}
            </AccordionItem>
          </Accordion>
        ))}
      </TableBody>
    </Table>
  );
};


const ExamResultsPage = () => {
    const { examId } = useParams<{ examId: string }>();
    const api = useApi();

    const { data: results, isLoading, error } = useQuery<ExamResultsBreakdown>({
        queryKey: ["examResults", examId],
        queryFn: async () => {
        const response = await api.request(`/exam/${examId}/results`, { method: 'GET' });
        return response;
        },
        enabled: !!examId,
    });

  // Add console logs for debugging
  if (error) {
    console.error("Error loading exam results:", error);
    console.error("Error details:", error.details);
  }
  if (!isLoading && results) {
    console.log("Successfully loaded exam results:", results);
  }

  if (isLoading) return <div>Loading exam results...</div>;
  if (error) return <Alert variant="destructive">
                      <AlertTitle>Error</AlertTitle>
                      <AlertDescription>Failed to load exam results. Please try again later.</AlertDescription>
                   </Alert>;
  if (!results) return null;

  return (
    <div className="container mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle>Exam Results</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Download helpers */}
          {(() => {
            const toCsv = (rows: CandidateResult[]) => {
              const header = ['Name','Email','Phone Number'];
              const data = rows.map(r => [r.name, r.email, r.phone_number || '']);
              const csv = [header, ...data].map(cols => cols.map(v => `"${(v ?? '').toString().replaceAll('"','""')}"`).join(',')).join('\n');
              return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            };
            const download = (blob: Blob, filename: string) => {
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = filename;
              document.body.appendChild(a);
              a.click();
              a.remove();
              URL.revokeObjectURL(url);
            };

            return (
              <div className="flex items-center justify-end gap-2 mb-4">
                <button
                  onClick={() => download(toCsv(results.passed), 'passed_candidates.csv')}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-md border text-sm hover:bg-slate-50"
                  title="Download passed candidates"
                >
                  <Download size={16} /> Download Passed
                </button>
                <button
                  onClick={() => download(toCsv(results.failed), 'failed_candidates.csv')}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-md border text-sm hover:bg-slate-50"
                  title="Download failed candidates"
                >
                  <Download size={16} /> Download Failed
                </button>
              </div>
            );
          })()}

          <Accordion type="multiple" defaultValue={['passed', 'failed', 'not_attended']} className="w-full">
            <AccordionItem value="passed">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                    Passed <Badge>{results.passed.length}</Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <CandidateResultTable candidates={results.passed} />
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="failed">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                    Failed <Badge variant="destructive">{results.failed.length}</Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <CandidateResultTable candidates={results.failed} />
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="not_attended">
              <AccordionTrigger>
                 <div className="flex items-center gap-2">
                    Not Attended <Badge variant="secondary">{results.not_attended.length}</Badge>
                 </div>
              </AccordionTrigger>
              <AccordionContent>
                <CandidateResultTable candidates={results.not_attended} />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
};

export default ExamResultsPage; 