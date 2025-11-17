import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useApi } from '@/hooks/use-api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { CircleCheck, CircleX, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import DashboardCard from "../components/ui/DashboardCard.tsx";

interface CandidateResult {
  name: string;
  email: string;
  phone_number?: string;
  score?: number;
  status: string; // e.g., 'completed', 'pending', 'failed', 'passed'
  submitted_at?: string;
  candidate_answers?: any[]; // Added for the new View Answers button
}

interface ExamResultsBreakdown {
  passed: CandidateResult[];
  failed: CandidateResult[];
  not_attended: CandidateResult[];
}

const ResultsPage: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const api = useApi();

  const fetchExamResults = async (): Promise<ExamResultsBreakdown> => {
    if (!examId) {
      throw new Error("Exam ID is missing.");
    }
    const data = await api.request<ExamResultsBreakdown>(`/exam/${examId}/results`);
    if (api.error) {
      throw new Error(api.error.message || "Failed to fetch exam results.");
    }
    return data as ExamResultsBreakdown;
  };

  const { data: results, isLoading, error } = useQuery<ExamResultsBreakdown>({
    queryKey: ['examResults', examId],
    queryFn: fetchExamResults,
    enabled: !!examId, // Only run query if examId is available
  });

  if (isLoading) {
    return <div className="text-center p-6">Loading exam results...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500 p-6">Error: {error.message}</div>;
  }

  if (!results) {
    return <div className="text-center p-6">No results found for this exam.</div>;
  }

  const renderCandidateTable = (candidates: CandidateResult[], statusType: 'passed' | 'failed' | 'not_attended') => {
    let headerText = "";
    let icon = null;
    let badgeVariant: "default" | "secondary" | "destructive" | "outline" | null = null;

    switch (statusType) {
      case 'passed':
        headerText = "Passed Candidates";
        icon = <CircleCheck className="h-5 w-5 text-green-600 mr-2" />;
        badgeVariant = "default";
        break;
      case 'failed':
        headerText = "Failed Candidates";
        icon = <CircleX className="h-5 w-5 text-red-600 mr-2" />;
        badgeVariant = "destructive";
        break;
      case 'not_attended':
        headerText = "Candidates Not Attended";
        icon = <UserX className="h-5 w-5 text-yellow-600 mr-2" />;
        badgeVariant = "secondary";
        break;
    }

    return (
      <Card className="mb-6 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xl font-bold flex items-center">
            {icon} {headerText}
          </CardTitle>
          <Badge variant={badgeVariant}>{candidates.length}</Badge>
        </CardHeader>
        <CardContent>
          {candidates.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone Number</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Submitted At</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {candidates.map((candidate) => (
                    <TableRow key={candidate.email}>
                      <TableCell className="font-medium">{candidate.name}</TableCell>
                      <TableCell>{candidate.email}</TableCell>
                      <TableCell>{candidate.phone_number || 'N/A'}</TableCell>
                      <TableCell>{candidate.score !== undefined ? `${candidate.score.toFixed(1)}%` : 'N/A'}</TableCell>
                      <TableCell>
                        {candidate.submitted_at
                          ? format(new Date(candidate.submitted_at), 'MMM dd, yyyy h:mm a')
                          : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {candidate.status === 'completed' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => console.log("Candidate Answers:", candidate.candidate_answers)}
                          >
                            View Answers
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            null
          )}
        </CardContent>
        {candidates.length === 0 && (
          <p className="p-4 text-muted-foreground">No {headerText.toLowerCase()} for this exam.</p>
        )}
      </Card>
    );
  };

  return (
    <div className="container mx-auto p-6 bg-background">
      <h1 className="text-3xl font-bold mb-6">Exam Results</h1>
      <p className="text-muted-foreground mb-8">Detailed results and candidate performance for the exam ID: {examId}</p>

      <div className="space-y-8">
        {renderCandidateTable(results.passed, 'passed')}
        {renderCandidateTable(results.failed, 'failed')}
        {renderCandidateTable(results.not_attended, 'not_attended')}
      </div>
    </div>
  );
};

export default ResultsPage; 