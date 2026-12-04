import { Home, Users, Receipt } from 'lucide-react';

export type TabKey = 'inicio' | 'clientes' | 'historial';

interface BottomNavProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
}

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const items: { key: TabKey; label: string; icon: typeof Home }[] = [
    { key: 'inicio', label: 'Inicio', icon: Home },
    { key: 'clientes', label: 'Clientes', icon: Users },
    { key: 'historial', label: 'Historial', icon: Receipt },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t-2 border-slate-200 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] pb-safe">
      <div className="mx-auto max-w-lg grid grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onChangeTab(item.key)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 min-h-[64px] transition-colors ${
                isActive
                  ? 'text-[#0284C7] bg-sky-50/70'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon
                className={`h-6 w-6 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`}
              />
              <span
                className={`text-xs ${
                  isActive ? 'font-extrabold' : 'font-semibold'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
