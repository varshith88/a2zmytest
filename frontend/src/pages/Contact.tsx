import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, Sun, Moon, Menu, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import AtomAnimation from '../components/ui/AtomAnimation';
import { useTheme } from '../contexts/ThemeContext';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';

const Contact: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-white text-slate-900 dark:bg-gradient-to-br dark:from-black dark:via-blue-900 dark:to-black dark:text-white overflow-hidden">
      <AtomAnimation />
      
      {/* Navigation */}
      <nav className="relative z-10 p-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-xl font-bold text-white">H</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              a2zmytest
            </h1>
          </Link>
          
          <div className="hidden md:flex items-center space-x-6">
            <Link to="/" className="text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300 transition-colors">Home</Link>
            <Link to="/about" className="text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300 transition-colors">About</Link>
            <Link to="/pricing" className="text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300 transition-colors">Pricing</Link>
            <Link to="/contact" className="text-blue-600 font-semibold dark:text-blue-300">Contact</Link>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-full text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
            </button>
            <Link to="/login">
              <Button>Login</Button>
            </Link>
          </div>

          <div className="md:hidden">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-slate-900 dark:text-white">
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
        
        {isMenuOpen && (
          <div className="md:hidden mt-4 bg-white dark:bg-gray-800 rounded-lg p-4">
            <Link to="/" className="block py-2 text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300">Home</Link>
            <Link to="/about" className="block py-2 text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300">About</Link>
            <Link to="/pricing" className="block py-2 text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300">Pricing</Link>
            <Link to="/contact" className="block py-2 text-blue-600 font-semibold dark:text-blue-300">Contact</Link>
            <div className="flex justify-between items-center mt-4">
              <Link to="/login">
                <Button>Login</Button>
              </Link>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-full text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                {theme === 'dark' ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
              </button>
            </div>
          </div>
        )}
      </nav>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-16">
        {/* Header */}
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 text-slate-900 dark:text-white">
            Get in Touch
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
            We'd love to hear from you. Whether you have a question about features, trials, or anything else, our team is ready to answer all your questions.
          </p>
        </div>

        {/* Contact Grid */}
        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact Info & Map */}
          <div className="space-y-6">
            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center space-x-4">
                <Mail className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                <div>
                  <CardTitle className="text-xl text-slate-900 dark:text-white">Email</CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    <a href="mailto:support@a2ztest.com" className="hover:underline">support@a2zmytest.com</a>
                  </CardDescription>
                </div>
            </CardHeader>
          </Card>

            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center space-x-4">
                <Phone className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                <div>
                  <CardTitle className="text-xl text-slate-900 dark:text-white">Phone</CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                +1 (555) 123-4567
              </CardDescription>
                </div>
              </CardHeader>
          </Card>

            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center space-x-4">
                <MapPin className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                <div>
                  <CardTitle className="text-xl text-slate-900 dark:text-white">Office</CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    123 Innovation Drive, Tech City, 12345
              </CardDescription>
                </div>
            </CardHeader>
          </Card>

            {/* Google Map */}
            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm overflow-hidden">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3153.019182346745!2d-122.4206796846816!3d37.78825197975661!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x80858097b37936a7%3A0x534abf4370337ad2!2sSan%20Francisco%2C%20CA!5e0!3m2!1sen!2sus!4v1626998671026!5m2!1sen!2sus"
                width="100%"
                height="300"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
                className="rounded-b-lg"
              ></iframe>
            </Card>
          </div>

          {/* Feedback Form */}
          <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-2xl text-slate-900 dark:text-white">Send Feedback</CardTitle>
              <CardDescription className="text-slate-600 dark:text-slate-400">
                Have feedback or a suggestion? Let us know!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <Input type="text" placeholder="First Name" />
                  <Input type="text" placeholder="Last Name" />
                </div>
                <Input type="email" placeholder="Your Email" />
                <Input type="text" placeholder="Subject" />
                <Textarea placeholder="Your feedback..." rows={5} />
                <Button type="submit" className="w-full">Send Feedback</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Contact;