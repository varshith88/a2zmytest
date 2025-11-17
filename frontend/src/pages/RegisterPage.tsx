import React from 'react';
import RegisterForm from '../components/Auth/RegisterForm';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { Sun, Moon } from 'lucide-react';
import AtomAnimation from '../components/ui/AtomAnimation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';

const RegisterPage: React.FC = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="relative min-h-screen bg-white text-slate-900 dark:bg-gray-900 dark:text-white overflow-hidden">
        <AtomAnimation />
        <div className="absolute top-6 right-6 z-10">
            <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-full text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
                {theme === 'dark' ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
            </button>
        </div>
        <div className="flex items-center justify-center min-h-screen p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <Link to="/" className="flex items-center justify-center space-x-2">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                            <span className="text-xl font-bold text-white">H</span>
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            a2zmytest
                        </h1>
                    </Link>
                    <h2 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Create your account
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Already have an account?{' '}
                        <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
                            Sign in
                        </Link>
                    </p>
                </div>
                <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle>Get Started</CardTitle>
                        <CardDescription>Create a new account to start your journey with a2zmytest.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <RegisterForm />
                    </CardContent>
                </Card>
            </div>
        </div>
    </div>
  );
};

export default RegisterPage; 