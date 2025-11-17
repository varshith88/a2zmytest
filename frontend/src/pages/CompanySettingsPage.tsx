import React, { useEffect } from 'react';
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
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/lib/utils';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Eye, EyeOff } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const emailSettingsSchema = z.object({
  mail_server: z.string().min(1, 'SMTP server is required.'),
  mail_port: z.string().min(1, { message: "Port is required." })
    .pipe(z.coerce.number().positive({ message: "Port must be a positive number." })),
  mail_username: z.string().min(1, 'Username is required.'),
  mail_from: z.string().email('Please enter a valid email address.'),
  mail_password: z.string().optional(), // Optional: only provide if changing
  mail_starttls: z.boolean().default(true),
  mail_ssl_tls: z.boolean().default(false),
}).superRefine((data, ctx) => {
  const port = Number(data.mail_port);
  
  if (data.mail_starttls && data.mail_ssl_tls) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "STARTTLS and SSL/TLS are mutually exclusive.",
      path: ["mail_starttls"],
    });
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "STARTTLS and SSL/TLS are mutually exclusive.",
      path: ["mail_ssl_tls"],
    });
  }

  if (port === 587) {
    if (!data.mail_starttls) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "For port 587, STARTTLS should be enabled.",
        path: ["mail_starttls"],
      });
    }
    if (data.mail_ssl_tls) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "For port 587, SSL/TLS should be disabled when STARTTLS is used.",
        path: ["mail_ssl_tls"],
      });
    }
  } else if (port === 465) {
    if (!data.mail_ssl_tls) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "For port 465, SSL/TLS should be enabled.",
        path: ["mail_ssl_tls"],
      });
    }
    if (data.mail_starttls) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "For port 465, STARTTLS should be disabled when SSL/TLS is used.",
        path: ["mail_starttls"],
      });
    }
  }
});

type EmailSettingsFormValues = z.infer<typeof emailSettingsSchema>;

const CompanySettingsPage: React.FC = () => {
  const { token, refreshToken } = useAuth();
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = React.useState(false);

  const form = useForm<EmailSettingsFormValues>({
    resolver: zodResolver(emailSettingsSchema),
    defaultValues: {
      mail_server: '',
      mail_port: '587',
      mail_username: '',
      mail_from: '',
      mail_password: '',
      mail_starttls: true,
      mail_ssl_tls: false,
    },
  });

  // Disable fetching company-specific email settings (platform uses default sender)
  const { data: settings, isLoading } = useQuery({
    queryKey: ['companySettings', token],
    queryFn: async () => {
      const response = await apiRequest<EmailSettingsFormValues>(
        `${API_BASE_URL}/company/settings`,
        { headers: { Authorization: `Bearer ${token}` } },
        refreshToken
      );
      return response.data;
    },
    enabled: false,
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        ...settings,
        mail_port: String(settings.mail_port || '587'),
        mail_starttls: settings.mail_starttls === null ? true : settings.mail_starttls,
        mail_ssl_tls: settings.mail_ssl_tls === null ? false : settings.mail_ssl_tls,
        mail_password: '',
      });
    }
  }, [settings, form]);

  // Disable updating settings since platform uses default sender
  const updateSettingsMutation = useMutation({
    mutationFn: async () => ({ success: true }),
    onSuccess: () => {
      toast.success('Platform-managed email is enabled. No per-company settings needed.');
    },
  });

  const onSubmit = (values: EmailSettingsFormValues) => {
    updateSettingsMutation.mutate(values);
  };

  // Hide settings UI; show information about platform-managed sender instead
  return (
    <div className="container mx-auto p-4 md:p-6">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl">Email Settings</CardTitle>
          <CardDescription>
            Outgoing emails are sent via the platform-managed sender. No configuration is required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            All invitations and notifications are delivered from the default address configured by the platform administrator.
            Replies will be directed to your company contact email where applicable.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CompanySettingsPage;
