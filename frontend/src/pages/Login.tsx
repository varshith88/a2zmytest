import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff } from 'lucide-react';

const formSchema = z.object({
  username: z.string().min(1, { message: 'Username is required.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

type FormValues = z.infer<typeof formSchema>;

const Login: React.FC = () => {
    const { theme, setTheme } = useTheme();
    const { login } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            username: '',
            password: '',
        },
    });

    const onSubmit = async (data: FormValues) => {
        console.log('Login attempt with:', data.username);
        setIsLoading(true);

        try {
            const success = await login(data.username, data.password);
            console.log('Login result:', success ? 'Success' : 'Failed');

            if (success) {
                toast({
                    title: 'Login Successful',
                    description: 'Welcome back!',
                });
                navigate('/dashboard');
            } else {
                console.error('Login failed');
                toast({
                    title: 'Login Failed',
                    description: 'Invalid credentials. Please try again.',
                    variant: 'destructive',
                });
            }
        } catch (error) {
            console.error('Login error:', error);
            toast({
                title: 'Login Error',
                description: 'An unexpected error occurred. Please try again.',
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4" style={{
            background: 'linear-gradient(135deg, #e3f2fd, #bbdefb)',
        }}>
            {/* Top-left rounded element */}
            <div className="absolute top-0 left-0 w-32 h-32 bg-purple-600 rounded-br-full" style={{
                borderRadius: '0 0 100% 0',
                background: 'linear-gradient(135deg, #64b5f6, #42a5f5)',
                transform: 'translate(-50%, -50%)',
            }}></div>

            {/* Theme toggle */}
            <div className="absolute top-6 right-6 z-10">
                <button
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="p-2 rounded-full text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                    {theme === 'dark' ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
                </button>
            </div>

            <div className="relative flex w-full max-w-4xl bg-white rounded-lg shadow-xl overflow-hidden min-h-[500px]">
                {/* Left section: Login Form */}
                <div className="w-1/2 p-8 flex flex-col justify-center">
                    <h1 className="text-4xl font-bold text-center mb-6 text-gray-800">LOGIN</h1>
                    <p className="text-center text-sm text-gray-500 mb-8">How to I get started a2zmytest</p>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <FormField
                                control={form.control}
                                name="username"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormControl>
                                            <Input placeholder="Username" {...field} className="py-6 px-4 rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormControl>
                                            <div className="relative">
                                                <Input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="Password"
                                                    {...field}
                                                    className="py-6 px-4 rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                                                />
                                                <button
                                                    type="button"
                                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                >
                                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                </button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit" className="w-full py-3 rounded-lg text-white font-semibold" style={{ background: 'linear-gradient(to right, #2196f3, #42a5f5)' }} disabled={isLoading}>
                                {isLoading ? 'Logging in...' : 'Login Now'}
                            </Button>
                        </form>
                    </Form>

                    <div className="text-center mt-6 text-gray-500">
                        Login with Others
                    </div>

                    <div className="flex flex-col space-y-3 mt-4">
                        <Button className="w-full py-3 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50">
                            <img src="/google.svg" alt="Google" className="h-5 w-5 mr-2" />
                            Login with Google
                        </Button>
                        <Button className="w-full py-3 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50">
                            <img src="/facebook.svg" alt="Facebook" className="h-5 w-5 mr-2" />
                            Login with Facebook
                        </Button>
                    </div>
                </div>

                {/* Right section: Image and graphic */}
                <div className="w-1/2 flex items-center justify-center p-8" style={{
                    background: 'linear-gradient(135deg, #64b5f6, #42a5f5)',
                    borderRadius: '0 12px 12px 0',
                }}>
                    <div className="relative w-full h-full flex items-center justify-center">
                        {/* Abstract background elements */}
                        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-white opacity-10 rounded-full blur-xl"></div>
                        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-white opacity-10 rounded-full blur-xl"></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-white opacity-10 rounded-full blur-xl"></div>


                        <div className="relative bg-white bg-opacity-20 backdrop-filter backdrop-blur-lg rounded-2xl p-6" style={{
                            boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
                            border: '1px solid rgba(255, 255, 255, 0.18)',
                            maxWidth: '350px',
                            width: '100%',
                            height: 'auto',
                            paddingBottom: '60%', /* Aspect ratio 1:1 */
                        }}>
                            <img
                                src="/login.jpg"
                                alt="Illustration"
                                className="absolute inset-0 w-full h-full object-cover rounded-2xl"
                            />
                             <div className="absolute bottom-4 left-4 bg-yellow-400 p-2 rounded-full" style={{
                                boxShadow: '0 0 15px rgba(255, 255, 0, 0.7)',
                             }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path></svg>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
