import React from 'react';
import { Outlet } from 'react-router-dom';
import TopBar from './TopBar';
import { useTheme } from '../../contexts/ThemeContext';

const DashboardLayout: React.FC = () => {
  const { theme, setTheme } = useTheme();

  const isDark = theme === 'dark';
  const toggleTheme = () => {
    const newTheme = isDark ? 'light' : 'dark';
    setTheme(newTheme);
  };
  
  return (
    <div className="flex flex-col h-screen">
      <TopBar isDark={isDark} toggleTheme={toggleTheme} />
      <main className="flex-1 overflow-y-auto p-6 bg-slate-50 dark:bg-slate-900">
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardLayout;
