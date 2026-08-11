import React from 'react';
import { ClipboardList, UserCheck, RefreshCw, Sparkles, Layers, LogOut } from 'lucide-react';
import { AuthUser } from '../lib/auth';

interface HeaderProps {
  currentView: 'panel' | 'participant';
  onViewChange: (view: 'panel' | 'participant') => void;
  onResetDemo: () => void;
  isResetting?: boolean;
  currentUser?: AuthUser | null;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onViewChange,
  onResetDemo,
  isResetting = false,
  currentUser,
  onLogout
}) => {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-lg text-white uppercase tracking-tight leading-tight">
                  Sistema de Evaluación Científica
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Sparkles className="w-3 h-3 mr-1" /> Google Forms
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Sistema de Evaluación e Investigación | Pre-Test vs Post-Test
              </p>
            </div>
          </div>

          {/* Mode Switcher & Actions */}
          <div className="flex items-center space-x-3">
            
            {/* View Switcher */}
            <div className="bg-slate-800 p-1 rounded-lg border border-slate-700/80 flex items-center space-x-1">
              <button
                onClick={() => onViewChange('panel')}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider transition-all ${
                  currentView === 'panel'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Panel Admin</span>
              </button>

              <button
                onClick={() => onViewChange('participant')}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider transition-all ${
                  currentView === 'participant'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Vista Participante</span>
              </button>
            </div>

            {/* Reset Data Button */}
            <button
              onClick={onResetDemo}
              disabled={isResetting}
              title="Restablecer base de datos inicial con los 30 participantes, Pre-Test y Post-Test de 20 preguntas"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Restablecer Datos</span>
            </button>

            {/* User Info & Logout */}
            {currentUser && (
              <div className="flex items-center gap-2 pl-3 border-l border-slate-700">
                <div className="hidden md:flex flex-col items-end">
                  <span className="text-xs font-semibold text-white leading-tight">{currentUser.name}</span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                    {currentUser.organization?.name || currentUser.role}
                  </span>
                </div>
                <button
                  onClick={onLogout}
                  title="Cerrar sesión"
                  className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:text-red-400 hover:bg-slate-700 border border-slate-700 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </header>
  );
};
