import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useQueryClient } from '@tanstack/react-query';

interface CompanySchema {
  id: string;
  name: string;
  contact_email?: string;
  address?: string;
  phone_number?: string;
}

import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface CompanyTableProps {
  companies: CompanySchema[];
}

const CompanyTable: React.FC<CompanyTableProps> = ({ companies }) => {
  const [openForId, setOpenForId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const handleDelete = async (id: string) => {
    const token = localStorage.getItem('access_token');
    if (!token) return;
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
    const resp = await fetch(`${API_BASE_URL}/companies/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    if (resp.ok) {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
    }
  };
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
      <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-4">
        Registered Companies
      </h2>
      {companies.length === 0 ? (
        <p className="text-slate-600 dark:text-slate-400">No companies registered yet.</p>
      ) : (
        <Table>
          <TableCaption>A list of all registered companies.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Address</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {companies.map((company) => (
              <TableRow key={company.id}>
                <TableCell className="font-medium">{company.id}</TableCell>
                <TableCell>{company.name}</TableCell>
                <TableCell>{company.contact_email || 'N/A'}</TableCell>
                <TableCell>{company.address || 'N/A'}</TableCell>
                <TableCell>{company.phone_number || 'N/A'}</TableCell>
                <TableCell className="text-right">
                  <AlertDialog open={openForId === company.id} onOpenChange={(o) => setOpenForId(o ? company.id : null)}>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm">Delete</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Company</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete "{company.name}"? This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(company.id)}>Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default CompanyTable; 