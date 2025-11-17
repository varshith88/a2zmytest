import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

interface HrUser {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
}

const HrTable: React.FC = () => {
  const { data: hrUsers, isLoading, error } = useQuery<HrUser[]>({
    queryKey: ['companyHrs'],
    queryFn: async () => {
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No access token found');
      
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL; // Corrected line
      const response = await fetch(`${API_BASE_URL}/company/hrs`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch HR users');
      }
      return response.json();
    },
  });

  if (error) {
    return <div className="text-red-500">Error fetching HR users: {error.message}</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manage HR Users</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hrUsers && hrUsers.length > 0 ? (
                hrUsers.map((hr) => (
                  <TableRow key={hr.id}>
                    <TableCell>{hr.name}</TableCell>
                    <TableCell>{hr.email}</TableCell>
                    <TableCell>{hr.is_active ? 'Active' : 'Inactive'}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center">No HR users found.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default HrTable;