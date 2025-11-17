import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const formSchema = z.object({
  old_password: z.string().min(1, { message: "Current password cannot be empty." }),
  new_password: z.string().min(6, { message: "New password must be at least 6 characters." }),
  confirm_password: z.string(),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "New passwords do not match.",
  path: ["confirm_password"], // set the path of the error
});

type ChangePasswordFormValues = z.infer<typeof formSchema>;

const ChangePasswordForm = () => {
  const { toast } = useToast();
  const { user } = useAuth();

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      old_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to change your password.",
        variant: "destructive",
      });
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error("No access token found.");
      }

      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
      const response = await fetch(`${API_BASE_URL}/me/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          old_password: values.old_password,
          new_password: values.new_password,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      toast({
        title: "Password Changed",
        description: "Your password has been updated successfully.",
      });
      form.reset(); // Clear the form
    } catch (error) {
      console.error("Failed to change password:", error);
      toast({
        title: "Error",
        description: `Failed to change password: ${error instanceof Error ? error.message : String(error)}`, 
        variant: "destructive",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="old_password"
          render={({ field }) => (
            <FormItem>
              <Label htmlFor="old_password">Current Password</Label>
              <FormControl>
                <Input id="old_password" type="password" placeholder="Enter current password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="new_password"
          render={({ field }) => (
            <FormItem>
              <Label htmlFor="new_password">New Password</Label>
              <FormControl>
                <Input id="new_password" type="password" placeholder="Enter new password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirm_password"
          render={({ field }) => (
            <FormItem>
              <Label htmlFor="confirm_password">Confirm New Password</Label>
              <FormControl>
                <Input id="confirm_password" type="password" placeholder="Confirm new password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Changing..." : "Change Password"}
        </Button>
      </form>
    </Form>
  );
};

export default ChangePasswordForm; 