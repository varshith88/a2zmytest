import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Users, Award, Clock, Shield, Sun, Moon, FilePlus, Send, BarChart2, Menu, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import AtomAnimation from '../components/ui/AtomAnimation';
import { useTheme } from '../contexts/ThemeContext';

const Home: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-white text-gray-900 dark:bg-black dark:text-white overflow-hidden">
      <AtomAnimation />
      
      {/* Navigation */}
      <nav className="relative z-10 p-6 bg-white dark:bg-black">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-xl font-bold text-white">H</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              a2zmytest
            </h1>
          </Link>
          
          <div className="hidden md:flex items-center space-x-6">
            <Link to="/" className="text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors">Home</Link>
            <Link to="/about" className="text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors">About</Link>
            <Link to="/pricing" className="text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors">Pricing</Link>
            <Link to="/contact" className="text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors">Contact</Link>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-full text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
            </button>
            <Link to="/login">
              <Button className="bg-blue-600 hover:bg-blue-700">Login</Button>
            </Link>
          </div>

          <div className="md:hidden">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-gray-900 dark:text-white">
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="md:hidden mt-4 bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
            <Link to="/" className="block py-2 text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">Home</Link>
            <Link to="/about" className="block py-2 text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">About</Link>
            <Link to="/pricing" className="block py-2 text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">Pricing</Link>
            <Link to="/contact" className="block py-2 text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">Contact</Link>
            <div className="flex justify-between items-center mt-4">
              <Link to="/login">
                <Button className="bg-blue-600 hover:bg-blue-700">Login</Button>
              </Link>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-full text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
              >
                {theme === 'dark' ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 text-gray-900 dark:text-white">
            Transform Your Hiring Process
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto">
            Streamline recruitment with AI-powered assessments, automated scheduling, and comprehensive candidate management.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/login">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none transition-all duration-300 ease-in-out transform hover:scale-105">
                Get Started <ArrowRight className="ml-2" size={20} />
              </Button>
            </Link>
            <Link to="/about">
              <Button size="lg" variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-blue-900 focus:ring-4 focus:ring-blue-300 focus:outline-none transition-all duration-300 ease-in-out transform hover:scale-105">
                Learn More
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-20">
          <Card className="bg-white dark:bg-gray-800/50 dark:border-blue-700 dark:backdrop-blur-sm hover:shadow-lg transition-all duration-300 dark:hover:bg-gray-800/70">
            <CardHeader className="text-center">
              <Users className="w-12 h-12 text-blue-600 dark:text-blue-400 mx-auto mb-4" />
              <CardTitle className="text-gray-900 dark:text-white">Multi-Role Management</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Separate dashboards for admins, HR teams, and candidates with role-based permissions.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800/50 dark:border-blue-700 dark:backdrop-blur-sm hover:shadow-lg transition-all duration-300 dark:hover:bg-gray-800/70">
            <CardHeader className="text-center">
              <Award className="w-12 h-12 text-blue-600 dark:text-blue-400 mx-auto mb-4" />
              <CardTitle className="text-gray-900 dark:text-white">Smart Assessments</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Create and manage MCQ exams with automated grading and detailed analytics.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800/50 dark:border-blue-700 dark:backdrop-blur-sm hover:shadow-lg transition-all duration-300 dark:hover:bg-gray-800/70">
            <CardHeader className="text-center">
              <Clock className="w-12 h-12 text-blue-600 dark:text-blue-400 mx-auto mb-4" />
              <CardTitle className="text-gray-900 dark:text-white">Automated Scheduling</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Time-bound exams with automatic notifications and reminder systems.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800/50 dark:border-blue-700 dark:backdrop-blur-sm hover:shadow-lg transition-all duration-300 dark:hover:bg-gray-800/70">
            <CardHeader className="text-center">
              <Shield className="w-12 h-12 text-blue-600 dark:text-blue-400 mx-auto mb-4" />
              <CardTitle className="text-gray-900 dark:text-white">Security First</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Secure authentication, anti-cheating measures, and data protection compliance.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* How It Works Section */}
        <div className="py-20 bg-gray-50 dark:bg-gray-900">
          <h2 className="text-4xl font-bold text-center mb-12 text-gray-900 dark:text-white">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8 text-center max-w-4xl mx-auto">
            <div className="flex flex-col items-center">
              <div className="bg-blue-100 dark:bg-blue-900/30 p-6 rounded-full mb-4">
                <FilePlus className="w-12 h-12 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">1. Create Assessments</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Easily build custom MCQ tests from our extensive question bank or upload your own.
              </p>
            </div>
            <div className="flex flex-col items-center">
              <div className="bg-blue-100 dark:bg-blue-900/30 p-6 rounded-full mb-4">
                <Send className="w-12 h-12 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">2. Invite Candidates</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Send unique test links to candidates via email and track their progress in real-time.
              </p>
            </div>
            <div className="flex flex-col items-center">
              <div className="bg-blue-100 dark:bg-blue-900/30 p-6 rounded-full mb-4">
                <BarChart2 className="w-12 h-12 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">3. Analyze Results</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Get instant, detailed reports and analytics to make informed hiring decisions faster.
              </p>
            </div>
          </div>
        </div>

        {/* Testimonials Section */}
        <div className="py-20">
          <h2 className="text-4xl font-bold text-center mb-12 text-gray-900 dark:text-white">
            What Our Customers Say
          </h2>
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <Card className="bg-white dark:bg-gray-800/50 dark:border-blue-700 dark:backdrop-blur-sm">
              <CardContent className="pt-6">
                <p className="text-gray-600 dark:text-gray-300 mb-4 italic">
                  "a2zmytest has completely transformed our technical recruiting. We've reduced our time-to-hire by 50% and the quality of candidates has improved dramatically. A must-have tool for any HR department."
                </p>
                <div className="flex items-center">
                  <img src="https://i.pravatar.cc/150?u=sarah-day" alt="Sarah Day" className="w-12 h-12 rounded-full mr-4" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">Sarah Day</p>
                    <p className="text-gray-500 dark:text-gray-400">HR Manager, Tech Innovators Inc.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white dark:bg-gray-800/50 dark:border-blue-700 dark:backdrop-blur-sm">
              <CardContent className="pt-6">
                <p className="text-gray-600 dark:text-gray-300 mb-4 italic">
                  "The automated assessment and scheduling features are a game-changer. Our team can now focus on engaging with top talent instead of getting bogged down by administrative tasks. Highly recommended!"
                </p>
                <div className="flex items-center">
                  <img src="https://i.pravatar.cc/150?u=mark-chen" alt="Mark Chen" className="w-12 h-12 rounded-full mr-4" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">Mark Chen</p>
                    <p className="text-gray-500 dark:text-gray-400">Director of Talent, Future Solutions</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center bg-blue-600 text-white rounded-2xl p-12">
          <h2 className="text-3xl font-bold mb-4">Ready to revolutionize your hiring process?</h2>
          <p className="text-blue-100 mb-8 text-lg">Join thousands of companies using a2zmytest to find the best talent.</p>
          <Link to="/login">
            <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-100 focus:ring-4 focus:ring-blue-300 focus:outline-none transition-all duration-300 ease-in-out transform hover:scale-105">
              Start Free Trial
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Home;
