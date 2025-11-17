import React from 'react';

const AtomAnimation: React.FC = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 opacity-50 dark:opacity-100">
      {/* Generate multiple atoms with different positions and animation delays */}
      {Array.from({ length: 24 }).map((_, i) => (
        <div
          key={i}
          className="absolute animate-pulse"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${3 + Math.random() * 4}s`,
          }}
        >
          {/* Atom structure */}
          <div className="relative w-16 h-16">
            {/* Nucleus */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-blue-500 rounded-full opacity-30 dark:opacity-60"></div>
            
            {/* Electron orbits */}
            <div 
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border border-blue-500/10 dark:border-blue-400/20 rounded-full animate-spin"
              style={{
                width: '60px',
                height: '60px',
                animationDuration: '3s',
                animationTimingFunction: 'linear',
                animationIterationCount: 'infinite'
              }}
            >
              <div 
                className="absolute w-1 h-1 bg-blue-500 dark:bg-blue-400 rounded-full -top-0.5 left-1/2 -translate-x-1/2"
              ></div>
            </div>
            
            <div 
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border border-slate-500/10 dark:border-slate-400/20 rounded-full"
              style={{
                width: '45px',
                height: '45px',
                animation: 'spin 2.5s linear infinite reverse'
              }}
            >
              <div 
                className="absolute w-1 h-1 bg-slate-500 dark:bg-slate-400 rounded-full -top-0.5 left-1/2 -translate-x-1/2"
              ></div>
            </div>
            
            <div 
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border border-blue-500/10 dark:border-blue-400/20 rounded-full animate-spin"
              style={{
                width: '30px',
                height: '30px',
                animationDuration: '2s',
                animationTimingFunction: 'linear',
                animationIterationCount: 'infinite'
              }}
            >
              <div 
                className="absolute w-1 h-1 bg-blue-500 dark:bg-blue-400 rounded-full -top-0.5 left-1/2 -translate-x-1/2"
              ></div>
            </div>
          </div>
        </div>
      ))}
      
      {/* Additional floating particles */}
      {Array.from({ length: 40 }).map((_, i) => (
        <div
          key={`particle-${i}`}
          className="absolute w-0.5 h-0.5 bg-slate-400 rounded-full animate-ping opacity-20 dark:opacity-30"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${2 + Math.random() * 3}s`,
          }}
        ></div>
      ))}
    </div>
  );
};

export default AtomAnimation;
