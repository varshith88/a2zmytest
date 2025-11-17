import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Sun, Moon, Menu } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../components/ui/card';
import AtomAnimation from '../components/ui/AtomAnimation';
import { useTheme } from '../contexts/ThemeContext';
import { Badge } from '../components/ui/badge';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../components/ui/accordion';

const Pricing: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const plans = [
    {
      name: 'Starter',
      price: 'Free',
      period: 'Forever',
      description: 'Perfect for small teams and startups',
      features: [
        'Up to 10 candidates per month',
        'Basic MCQ assessments',
        'Email notifications',
        'Standard support',
        '1 company account'
      ],
      limitations: [
        'Limited customization',
        'No advanced analytics',
        'No API access'
      ],
      buttonText: 'Get Started',
      popular: false
    },
    {
      name: 'Professional',
      price: '$49',
      period: 'per month',
      description: 'Ideal for growing companies',
      features: [
        'Up to 500 candidates per month',
        'Advanced MCQ assessments',
        'Custom branding',
        'Detailed analytics',
        'Priority support',
        'Multiple company accounts',
        'Automated scheduling',
        'Custom email templates'
      ],
      limitations: [
        'No API access',
        'Limited integrations'
      ],
      buttonText: 'Start Free Trial',
      popular: true
    },
    {
      name: 'Enterprise',
      price: '$199',
      period: 'per month',
      description: 'For large organizations',
      features: [
        'Unlimited candidates',
        'Advanced MCQ & coding assessments',
        'White-label solution',
        'Advanced analytics & reporting',
        '24/7 premium support',
        'Unlimited company accounts',
        'API access',
        'Custom integrations',
        'Single sign-on (SSO)',
        'Dedicated account manager'
      ],
      limitations: [],
      buttonText: 'Contact Sales',
      popular: false
    }
  ];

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
            <Link to="/pricing" className="text-blue-600 font-semibold dark:text-blue-300">Pricing</Link>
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
            <Link to="/about" className="block py-2 text-slate-700 hover:text-blue-600 dark:text-white dark:hover:text-blue-300">About</Link>
            <Link to="/pricing" className="block py-2 text-blue-600 font-semibold dark:text-blue-300">Pricing</Link>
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
            Find the Perfect Plan
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
            Simple, transparent pricing that scales with your company's needs.
            No hidden fees.
          </p>
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-1 inline-flex">
            <button className="px-6 py-2 bg-blue-600 text-white rounded-md">Monthly</button>
            <button className="px-6 py-2 text-slate-300 hover:text-white transition-colors">
              Annual <span className="text-blue-400 text-sm">(Save 20%)</span>
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          {plans.map((plan, index) => (
            <Card 
              key={index} 
              className={`bg-slate-50 dark:bg-gray-800/50 dark:border-gray-700 dark:backdrop-blur-sm flex flex-col hover:shadow-lg transition-all duration-300 ${
                plan.popular ? 'border-blue-500 shadow-lg shadow-blue-500/20' : ''
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-600 text-white px-6 py-2 rounded-full text-sm font-semibold">
                    Most Popular
                  </span>
                </div>
              )}
              
              <CardHeader className="text-center pb-8">
                <CardTitle className="text-2xl text-slate-900 dark:text-white mb-2">{plan.name}</CardTitle>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-slate-900 dark:text-white">{plan.price}</span>
                  {plan.price !== 'Free' && <span className="text-slate-600 dark:text-slate-400 text-lg">/{plan.period}</span>}
                </div>
                <CardDescription className="text-slate-600 dark:text-slate-400 text-lg">
                  {plan.description}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-6">
                <div>
                  <h4 className="text-slate-900 dark:text-white font-semibold mb-4">What's included:</h4>
                  <ul className="space-y-3 text-slate-600 dark:text-slate-300">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-center">
                        <Check className="text-green-500 mr-2" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                
                {plan.limitations.length > 0 && (
                  <div>
                    <h4 className="text-slate-900 dark:text-white font-semibold mb-4">Limitations:</h4>
                    <ul className="space-y-3 text-slate-600 dark:text-slate-300">
                      {plan.limitations.map((limitation, i) => (
                        <li key={i} className="flex items-center">
                          <X className="text-red-500 mr-2" />
                          {limitation}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                <div className="pt-6">
                  <Link to="/login" className="w-full block">
                    <Button 
                      size="lg" 
                      className={`w-full ${
                        plan.popular 
                          ? 'bg-blue-600 hover:bg-blue-700' 
                          : 'bg-gray-700 hover:bg-gray-600 text-white'
                      }`}
                    >
                      {plan.buttonText}
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="mb-20">
          <h2 className="text-4xl font-bold text-center mb-12 text-slate-900 dark:text-white">Frequently Asked Questions</h2>
          <Accordion type="single" collapsible className="w-full max-w-3xl mx-auto">
            <AccordionItem value="item-1">
              <AccordionTrigger className="text-slate-900 dark:text-white">Can I change my plan later?</AccordionTrigger>
              <AccordionContent className="text-slate-600 dark:text-slate-300">
                Yes, you can upgrade, downgrade, or cancel your plan at any time from your account settings.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger className="text-slate-900 dark:text-white">Is there a free trial available?</AccordionTrigger>
              <AccordionContent className="text-slate-600 dark:text-slate-300">
                We offer a 14-day free trial for our Business plan. No credit card required to get started.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger className="text-slate-900 dark:text-white">What payment methods do you accept?</AccordionTrigger>
              <AccordionContent className="text-slate-600 dark:text-slate-300">
                We accept all major credit cards, including Visa, Mastercard, and American Express. For Enterprise plans, we also support wire transfers.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4">
              <AccordionTrigger className="text-slate-900 dark:text-white">How is a "candidate" defined?</AccordionTrigger>
              <AccordionContent className="text-slate-600 dark:text-slate-300">
                A candidate is defined as any individual who is invited to take an assessment or scheduled for an interview through the a2zmytest platform within a given billing period.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* CTA */}
        <div className="text-center bg-blue-900/30 rounded-2xl p-12 backdrop-blur-sm">
          <h2 className="text-3xl font-bold mb-4 text-white">Ready to get started?</h2>
          <p className="text-slate-300 mb-8 text-lg">Join thousands of companies already using a2zmytest to hire better, faster.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/login">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white px-12 py-4">
                Start Free Trial
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="outline" className="border-slate-400 text-slate-300 hover:bg-slate-800 px-12 py-4">
                Contact Sales
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
