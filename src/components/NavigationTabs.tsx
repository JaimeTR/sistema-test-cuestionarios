import React from 'react';
import { FileText, Send, Users, BarChart3, GitCompare, Download } from 'lucide-react';

export type AdminTab = 'cuestionarios' | 'aplicaciones' | 'participantes' | 'resultados' | 'comparativas' | 'exportacion';

interface NavigationTabsProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'cuestionarios' as AdminTab, label: 'Cuestionarios', icon: FileText, badge: 'Editor' },
    { id: 'aplicaciones' as AdminTab, label: 'Aplicaciones', icon: Send, badge: 'Pre/Post' },
    { id: 'participantes' as AdminTab, label: 'Participantes', icon: Users, badge: '30' },
    { id: 'resultados' as AdminTab, label: 'Resultados', icon: BarChart3, badge: 'Analytics' },
    { id: 'comparativas' as AdminTab, label: 'Comparativas', icon: GitCompare, badge: 'Pre vs Post' },
    { id: 'exportacion' as AdminTab, label: 'Exportación', icon: Download, badge: 'CSV / Excel' }
  ];

  return (
    <div className="bg-white border-b border-slate-200 shadow-xs sticky top-16 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex space-x-2 sm:space-x-8 overflow-x-auto py-2 no-scrollbar">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center space-x-2 py-2 px-3 rounded text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`ml-1 px-1.5 py-0.5 text-[9px] font-bold rounded uppercase tracking-widest ${
                      isActive
                        ? 'bg-blue-700 text-blue-100'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
