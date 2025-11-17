import React, { useState } from 'react';
import { Bell, Sun, Moon, Home, Building, FileText, Settings, LogOut, AtomIcon, User, Calendar, Award, BookOpen } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation, Link, useNavigate } from 'react-router-dom';

interface TopBarProps {
  isDark: boolean;
  toggleTheme: () => void;
}

const TopBar: React.FC<TopBarProps> = ({ isDark, toggleTheme }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const companyLogoUrl = (user?.role === 'company' || user?.role === 'hr') && user?.company?.logo_url
    ? `${API_BASE_URL}/${user.company.logo_url}`
    : null;

  const getMenuItems = () => {
    switch (user?.role) {
      case 'admin':
        return [
          { icon: Home, label: 'Dashboard', path: '/dashboard' },
          { icon: Building, label: 'Companies', path: '/admin' },
          { icon: FileText, label: 'Questions', path: '/questions' },
          { icon: Settings, label: 'Settings', path: '/settings' }
        ];
      case 'hr':
        return [
          { icon: Home, label: 'Dashboard', path: '/dashboard' },
          { icon: Calendar, label: 'Create Batch', path: '/batches/create' },
          { icon: FileText, label: 'Conduct Exam', path: '/conduct-exam' },
          { icon: FileText, label: 'Questions', path: '/questions' },
          { icon: Settings, label: 'Settings', path: '/settings' }
        ];
      case 'admin_supervisor':
        return [
          { icon: Home, label: 'Dashboard', path: '/dashboard' },
          { icon: FileText, label: 'Questions', path: '/questions' },
          { icon: Settings, label: 'Settings', path: '/settings' }
        ];
      case 'candidate':
        return [
          { icon: Home, label: 'Dashboard', path: '/dashboard' },
          ...(user?.company_id === null 
            ? [{ icon: Building, label: 'Browse Companies', path: '/browse-companies' }] 
            : [{ icon: Building, label: 'My Applications', path: '/my-applications' }]
          ),
          { icon: BookOpen, label: 'Exams', path: '/dashboard' },
          { icon: Settings, label: 'Settings', path: '/settings' }
        ];
      case 'company':
        return [
          { icon: Home, label: 'Dashboard', path: '/dashboard' },
          { icon: FileText, label: 'Questions', path: '/questions' },
          { icon: Settings, label: 'Settings', path: '/settings' }
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4 md:px-6">
      <div className="flex flex-1 items-center gap-4">
        <Link to="/dashboard" className="flex items-center gap-2 text-lg font-semibold md:text-base">
          {companyLogoUrl ? (
            <>
              <img src={companyLogoUrl} alt={user?.company?.name} className="h-8 w-auto rounded-md" />
              <span className="">{user?.company?.name}</span>
            </>
          ) : (
            <>
              <AtomIcon className="h-6 w-6" />
              <span className="">a2zmytest</span>
            </>
          )}
        </Link>
      </div>

      <nav className="hidden flex-col gap-6 text-lg font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={`${item.label}-${item.path}`}
              to={item.path}
              className={`flex items-center gap-2 text-lg font-semibold md:text-base transition-colors duration-200 ${
                isActive 
                  ? 'text-foreground' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <item.icon size={16} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-1 items-center justify-end space-x-4">
        <div className="hidden md:flex items-center mr-4 space-x-2">
          <User className="h-5 w-5" />
          <p className="text-sm font-medium text-slate-800 dark:text-white uppercase">{user?.role}</p>
        </div>
        
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors duration-200"
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDark ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-slate-600" />}
        </button>

        {/* Removed Notification Bell Icon */}
        {/*
        <button 
          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors duration-200 relative"
          aria-label="Notifications"
        >
          <Bell size={20} className="text-slate-600 dark:text-slate-300" />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
        </button>
        */}
        
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors duration-200"
          aria-label="Logout"
        >
          <LogOut size={20} className="text-slate-600 dark:text-slate-300" />
        </button>
      </div>
    </header>
  );
};

export default TopBar;
