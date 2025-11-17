import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState, useEffect } from "react";
import { Eye, EyeOff } from 'lucide-react';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const formSchema = z.object({
  name: z.string().min(2, { message: "Company name must be at least 2 characters." }),
  address: z.string().optional(),
  contact_email: z.string().email({ message: "Invalid contact email address." }),
  phone_number: z.string().optional(),
  logo: z
    .any()
    .refine((files) => files?.length == 1, "Company logo is required.")
    .refine((files) => files?.[0]?.size <= MAX_FILE_SIZE, `Max file size is 5MB.`)
    .refine(
      (files) => ACCEPTED_IMAGE_TYPES.includes(files?.[0]?.type),
      ".jpg, .jpeg, .png and .webp files are accepted."
    ).optional(),
  initial_user_password: z.string().min(6, { message: "Initial password must be at least 6 characters." }),
  confirm_initial_user_password: z.string(),
}).refine((data) => data.initial_user_password === data.confirm_initial_user_password, {
  message: "Passwords do not match.",
  path: ["confirm_initial_user_password"], 
});

type AddCompanyFormValues = z.infer<typeof formSchema>;

interface AddCompanyFormProps {
  onCompanyAdded: () => void;
  onClose: () => void;
}

const AddCompanyForm: React.FC<AddCompanyFormProps> = ({ onCompanyAdded, onClose }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<AddCompanyFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      address: "",
      contact_email: "",
      phone_number: "",
      initial_user_password: "",
      confirm_initial_user_password: "",
    },
  });

  const emailValue = form.watch("contact_email");

  useEffect(() => {
    const handler = setTimeout(async () => {
      // Check if the email is a valid format before hitting the backend
      if (emailValue && z.string().email().safeParse(emailValue).success) {
        try {
          const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
          const response = await fetch(`${API_BASE_URL}/check-email/?email=${emailValue}`);
          if (response.ok) {
            const data = await response.json();
            if (data.exists) {
              form.setError("contact_email", {
                type: "manual",
                message: "This email is already registered.",
              });
            } else {
              // This is important to clear the error if the user corrects the email
              form.clearErrors("contact_email");
            }
          }
        } catch (error) {
          console.error("Email check failed:", error);
          // Don't show an error to the user for this, as it's a background check
        }
      }
    }, 500); // 500ms debounce delay

    return () => {
      clearTimeout(handler);
    };
  }, [emailValue, form]);

  const onSubmit = async (values: AddCompanyFormValues) => {
    if (!user || user.role !== "admin") {
      toast({
        title: "Authorization Error",
        description: "Only administrators can add companies.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append('name', values.name);
    if (values.address) formData.append('address', values.address);
    formData.append('contact_email', values.contact_email);
    if (values.phone_number) formData.append('phone_number', values.phone_number);
    formData.append('initial_user_password', values.initial_user_password);
    if (values.logo && values.logo[0]) {
        formData.append('logo', values.logo[0]);
    }

    try {
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error("No access token found.");

      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
      const response = await fetch(`${API_BASE_URL}/companies/`, {
        method: 'POST',
        headers: {
          // 'Content-Type': 'application/json', // Let the browser set the Content-Type for multipart/form-data
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      const newCompany = await response.json();

      toast({
        title: "Company Added Successfully",
        description: `Company '${newCompany.name}' has been successfully added with HR user email: ${newCompany.contact_email}.`, 
        duration: 5000,
      });

      onCompanyAdded();
      onClose();
      form.reset();
    } catch (error) {
      console.error("Failed to add company:", error);
      toast({
        title: "Error",
        description: `Failed to add company: ${error instanceof Error ? error.message : String(error)}`, 
        variant: "destructive",
      });
    }
  };
  
  const fileRef = form.register("logo");

  return (
    <Form {...form}>
      <ScrollArea className="h-[400px] pr-4">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="name">Company Name</Label>
                <FormControl>
                  <Input id="name" placeholder="e.g., Tech Solutions Inc." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="address">Address</Label>
                <FormControl>
                  <Input id="address" placeholder="e.g., 123 Main St, Anytown" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="contact_email"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="contact_email">Contact Email</Label>
                <FormControl>
                  <Input id="contact_email" type="email" placeholder="email@company.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone_number"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="phone_number">Phone Number</Label>
                <FormControl>
                  <Input id="phone_number" placeholder="e.g., +1234567890" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
           <FormField
            control={form.control}
            name="logo"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="logo">Company Logo</Label>
                <FormControl>
                  <Input id="logo" type="file" {...fileRef} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="initial_user_password"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="initial_user_password">Password</Label>
                <FormControl>
                  <div className="relative">
                    <Input 
                      id="initial_user_password" 
                      type={showPassword ? "text" : "password"} 
                      placeholder="Enter company password" 
                      {...field} 
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirm_initial_user_password"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="confirm_initial_user_password">Confirm Password</Label>
                <FormControl>
                  <div className="relative">
                    <Input 
                      id="confirm_initial_user_password" 
                      type={showPassword ? "text" : "password"} 
                      placeholder="Confirm company password" 
                      {...field} 
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Adding..." : "Add Company"}
          </Button>
          <Button type="button" onClick={onClose} className="w-full mt-2" variant="outline">
            Close
          </Button>
        </form>
      </ScrollArea>
    </Form>
  );
};

export default AddCompanyForm; 