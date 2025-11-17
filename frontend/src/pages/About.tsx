import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, Users2, Lightbulb, Globe, Sun, Moon, Menu, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import AtomAnimation from '../components/ui/AtomAnimation';
import { useTheme } from '../contexts/ThemeContext';

const About: React.FC = () => {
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
            <Link to="/about" className="text-blue-600 font-semibold dark:text-blue-300">About</Link>
            <Link to="/pricing" className="text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300 transition-colors">Pricing</Link>
            <Link to="/contact" className="text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300 transition-colors">Contact</Link>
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
            <Link to="/about" className="block py-2 text-blue-600 font-semibold dark:text-blue-300">About</Link>
            <Link to="/pricing" className="block py-2 text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300">Pricing</Link>
            <Link to="/contact" className="block py-2 text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300">Contact</Link>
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
        {/* Hero Section */}
        <div className="text-center mb-20 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 text-slate-900 dark:text-white">
            About a2zmytest
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto">
            We're revolutionizing the way companies discover, assess, and hire top talent through innovative technology and seamless user experiences.
          </p>
        </div>

        {/* Mission & Vision */}
        <div className="grid md:grid-cols-2 gap-12 mb-20">
          <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm">
            <CardHeader>
              <Target className="w-12 h-12 text-blue-600 dark:text-blue-400 mb-4" />
              <CardTitle className="text-2xl text-slate-900 dark:text-white">Our Mission</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-slate-600 dark:text-slate-300 text-lg leading-relaxed">
                To democratize talent acquisition by providing cutting-edge interview management tools that eliminate bias, reduce time-to-hire, and ensure the best candidates are matched with the right opportunities.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm">
            <CardHeader>
              <Lightbulb className="w-12 h-12 text-blue-600 dark:text-blue-400 mb-4" />
              <CardTitle className="text-2xl text-slate-900 dark:text-white">Our Vision</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-slate-600 dark:text-slate-300 text-lg leading-relaxed">
                To become the global standard for interview management systems, empowering organizations of all sizes to build diverse, skilled teams through intelligent automation and data-driven insights.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Our Story */}
        <div className="mb-20">
          <h2 className="text-4xl font-bold text-center mb-12 text-slate-900 dark:text-white">Our Story</h2>
          <div className="bg-blue-50 dark:bg-blue-900/30 rounded-2xl p-12 dark:backdrop-blur-sm">
            <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              Founded in 2024, a2zmytest emerged from the frustration of traditional hiring processes that were slow, biased, and inefficient. Our founding team, comprised of HR professionals and software engineers, experienced first
            </p>
            <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              We saw companies struggling with paper-based assessments, manual scheduling, and inconsistent evaluation processes. Candidates were left in the dark about their application status, and HR teams were overwhelmed with administrative tasks.
            </p>
            <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              a2zmytest was born to solve these problems. We built a comprehensive platform that automates the entire interview lifecycle while maintaining the human touch that makes great hiring decisions possible.
            </p>
          </div>
        </div>

        {/* Meet the Team */}
        <div className="mb-20">
          <h2 className="text-4xl font-bold text-center mb-12 text-slate-900 dark:text-white">Meet the Team</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Team Member 1: CEO */}
            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm text-center hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <img src="/team_images/mallikarjun.png" alt="CEO" className="w-24 h-24 rounded-full mx-auto mb-4" />
                <CardTitle className="text-xl text-slate-900 dark:text-white">Malikarjun G D</CardTitle>
                <CardDescription className="text-blue-600 dark:text-blue-400">CEO & Founder</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 dark:text-slate-300">
                  Malikarjun G D is the visionary behind A2ZMytest, passionate about building tools that empower people.
                </p>
              </CardContent>
            </Card>

            {/* Team Member 2 */}
            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm text-center hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <img src="/team_images/yogesh_m.png" alt="Team Member" className="w-24 h-24 rounded-full mx-auto mb-4" />
                <CardTitle className="text-xl text-slate-900 dark:text-white">Yogesh M</CardTitle>
                <CardDescription className="text-blue-600 dark:text-blue-400">Software Developer</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 dark:text-slate-300">
                  Team Leader at A2ZMytest, specializing in Frontend and Backend development, and contributing significantly to UI/UX design.
                </p>
              </CardContent>
            </Card>

            {/* Team Member 3 */}
            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm text-center hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <img src="/team_images/mamatha_r.jpg" alt="Team Member" className="w-24 h-24 rounded-full mx-auto mb-4" />
                <CardTitle className="text-xl text-slate-900 dark:text-white">Mamatha R</CardTitle>
                <CardDescription className="text-blue-600 dark:text-blue-400">Head of Product</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 dark:text-slate-300">
                  Marketing at A2ZMytest, focused on ensuring our products meet evolving user needs and market demands.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Values */}
        <div className="mb-20">
          <h2 className="text-4xl font-bold text-center mb-12 text-slate-900 dark:text-white">Our Values</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm text-center hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <Users2 className="w-16 h-16 text-blue-600 dark:text-blue-400 mx-auto mb-4" />
                <CardTitle className="text-xl text-slate-900 dark:text-white">People First</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-slate-600 dark:text-slate-300">
                  Every feature we build prioritizes the human experience, whether you're a recruiter or a candidate.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm text-center hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <Globe className="w-16 h-16 text-blue-600 dark:text-blue-400 mx-auto mb-4" />
                <CardTitle className="text-xl text-slate-900 dark:text-white">Accessibility</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-slate-600 dark:text-slate-300">
                  We believe great hiring tools should be accessible to companies of all sizes, from startups to enterprises.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm text-center hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <Target className="w-16 h-16 text-blue-600 dark:text-blue-400 mx-auto mb-4" />
                <CardTitle className="text-xl text-slate-900 dark:text-white">Innovation</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-slate-600 dark:text-slate-300">
                  We continuously evolve our platform with the latest technology to stay ahead of hiring trends.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Team Stats */}
        <div className="text-center mb-20">
          <h2 className="text-4xl font-bold mb-12 text-slate-900 dark:text-white">By the Numbers</h2>
          <div className="grid md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 dark:text-blue-400 mb-2">50K+</div>
              <div className="text-slate-600 dark:text-slate-300">Candidates Assessed</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 dark:text-blue-400 mb-2">1,200+</div>
              <div className="text-slate-600 dark:text-slate-300">Companies Trust Us</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 dark:text-blue-400 mb-2">95%</div>
              <div className="text-slate-600 dark:text-slate-300">Customer Satisfaction</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 dark:text-blue-400 mb-2">24/7</div>
              <div className="text-slate-600 dark:text-slate-300">Support Available</div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center bg-blue-50 dark:bg-blue-900/30 rounded-2xl p-12 dark:backdrop-blur-sm">
          <h2 className="text-3xl font-bold mb-4 text-slate-900 dark:text-white">Join Our Mission</h2>
          <p className="text-slate-600 dark:text-slate-300 mb-8 text-lg">Ready to transform your hiring process with a2zmytest?</p>
          <Link to="/login">
            <Button size="lg">
              Get Started Today
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default About;
