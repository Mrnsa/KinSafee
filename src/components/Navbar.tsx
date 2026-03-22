import React from 'react';
import { Phone, Shield, User, Map as MapIcon, Settings, Home, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';

interface NavItemProps {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ icon: Icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={cn(
      "flex flex-col items-center gap-1 transition-all duration-300",
      active ? "text-brand-yellow scale-110" : "text-white/40 hover:text-white/60"
    )}
  >
    <Icon size={24} />
    <span className="text-[10px] font-bold uppercase tracking-tighter">{label}</span>
  </button>
);

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isAdmin?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, isAdmin }) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-xl border-t border-white/10 px-8 py-4 pb-8 flex justify-between items-center z-[2000]">
      <NavItem 
        icon={Home} 
        label="Accueil" 
        active={activeTab === 'home'} 
        onClick={() => setActiveTab('home')} 
      />
      <NavItem 
        icon={MapIcon} 
        label="Carte" 
        active={activeTab === 'map'} 
        onClick={() => setActiveTab('map')} 
      />
      <NavItem 
        icon={MessageSquare} 
        label="Messages" 
        active={activeTab === 'messages'} 
        onClick={() => setActiveTab('messages')} 
      />
      {isAdmin && (
        <NavItem 
          icon={Shield} 
          label="Admin" 
          active={activeTab === 'admin'} 
          onClick={() => setActiveTab('admin')} 
        />
      )}
      {!isAdmin && <div className="w-12" />} {/* Spacer for center button if needed */}
      <NavItem 
        icon={User} 
        label="Contacts" 
        active={activeTab === 'contacts'} 
        onClick={() => setActiveTab('contacts')} 
      />
      <NavItem 
        icon={Settings} 
        label="Réglages" 
        active={activeTab === 'settings'} 
        onClick={() => setActiveTab('settings')} 
      />
    </nav>
  );
};
