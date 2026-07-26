import React from 'react';
import { Link, useLocation } from 'wouter';
import { Activity, LayoutDashboard, BrainCircuit } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: '/', label: 'LABORATORY', icon: Activity },
    { href: '/presets', label: 'DATABANKS', icon: LayoutDashboard },
    { href: '/agent', label: 'AI_ASSISTANT', icon: BrainCircuit },
  ];

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar Nav */}
      <div className="w-16 border-r border-border bg-card/80 flex flex-col items-center py-6 gap-6 z-20 shrink-0">
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-[0_0_15px_hsl(var(--primary))] text-primary-foreground font-bold font-mono text-xs cursor-pointer">
          M
        </div>
        
        <div className="flex flex-col gap-4 mt-8">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className="group relative">
                <div className={cn(
                  "w-10 h-10 rounded-md flex items-center justify-center transition-all",
                  isActive ? "bg-primary/20 text-primary border border-primary/50" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}>
                  <item.icon size={20} strokeWidth={isActive ? 2.5 : 1.5} />
                </div>
                {/* Tooltip */}
                <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2 py-1 bg-popover border border-border text-popover-foreground text-[10px] font-mono whitespace-nowrap rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                  {item.label}
                </div>
              </Link>
            );
          })}
        </div>
        
        <div className="mt-auto rotate-[-90deg] whitespace-nowrap font-mono text-[10px] tracking-widest text-muted-foreground/50 pointer-events-none pb-8">
          METRICLAB // O.S.
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative overflow-hidden">
        {children}
      </div>
    </div>
  );
}
