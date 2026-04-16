import { ReactNode } from 'react';
import { LayoutDashboard, Users, Pill, PlusCircle, CalendarDays, BarChart2, Activity, LogOut, CircleUser as UserCircle } from 'lucide-react';
import type { Page } from '../lib/types';

interface LayoutProps {
  children: ReactNode;
  currentPage: Page;
  onNavigate: (page: Page) => void;
  displayName: string;
  onLogout: () => void;
}

const navItems = [
  { id: 'dashboard' as Page, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'doctors' as Page, label: 'Doctors', icon: Users },
  { id: 'medicines' as Page, label: 'Medicines', icon: Pill },
  { id: 'add-order' as Page, label: 'New Order', icon: PlusCircle },
  { id: 'daily-entry' as Page, label: 'Daily', icon: CalendarDays },
  { id: 'reports' as Page, label: 'Reports', icon: BarChart2 },
];

export default function Layout({ children, currentPage, onNavigate, displayName, onLogout }: LayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-blue-600 text-white px-4 py-3 flex items-center justify-between shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <Activity size={20} className="text-blue-200" />
          <span className="text-base font-bold tracking-wide">MediTrack MR</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-blue-100 text-sm font-medium">
            <UserCircle size={17} className="text-blue-200" />
            <span>{displayName}</span>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-700 hover:bg-blue-800 rounded-lg text-xs font-medium transition-colors"
            title="Sign out"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="hidden md:flex flex-col w-56 bg-white border-r border-gray-200 shadow-sm pt-4 sticky top-14 h-[calc(100vh-3.5rem)]">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors text-left ${
                currentPage === id
                  ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-blue-600'
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
          <div className="mt-auto px-4 py-4 border-t border-gray-100">
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
              <UserCircle size={16} className="text-blue-500" />
              <span className="font-medium">{displayName}</span>
            </div>
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg transition-colors font-medium"
            >
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </aside>

        <main className="flex-1 p-4 pb-24 md:pb-6 max-w-5xl mx-auto w-full">
          {children}
        </main>
      </div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-30 shadow-lg">
        <div className="grid grid-cols-6">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex flex-col items-center py-2 text-xs font-medium transition-colors ${
                currentPage === id
                  ? 'text-blue-600'
                  : 'text-gray-500 hover:text-blue-500'
              }`}
            >
              <Icon size={20} />
              <span className="mt-0.5 truncate max-w-[52px]">{label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
