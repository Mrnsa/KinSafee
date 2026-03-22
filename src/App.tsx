import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapView } from './components/MapView';
import { SOSButton } from './components/SOSButton';
import { ContactsList } from './components/ContactsList';
import { SecurityCalls } from './components/SecurityCalls';
import { Navbar } from './components/Navbar';
import { Auth } from './components/Auth';
import { AdminPanel } from './components/AdminPanel';
import { ChatList } from './components/ChatList';
import { ChatWindow } from './components/ChatWindow';
import { ErrorBoundary } from './components/ErrorBoundary';
import { auth } from './firebase';
import { signOut } from 'firebase/auth';
import { LogOut, Shield, Bell, Map as MapIcon, Users, Settings, AlertCircle, Phone, Battery, Wifi, WifiOff, Zap, CheckCircle2 } from 'lucide-react';
import { Contact, KINSHASA_CENTER } from './types';
import { cn } from './lib/utils';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isEmergency, setIsEmergency] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState<boolean | null>(null);
  const [isDiscreet, setIsDiscreet] = useState(() => {
    return localStorage.getItem('kinsafe_discreet') === 'true';
  });
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeChatUser, setActiveChatUser] = useState<any>(null);
  const [contacts, setContacts] = useState<Contact[]>(() => {
    const saved = localStorage.getItem('kinsafe_contacts');
    if (saved) return JSON.parse(saved);
    return [
      { id: '1', name: 'Maman', phone: '+243 81 000 0000' },
      { id: '2', name: 'Papa', phone: '+243 82 000 0000' },
      { id: '3', name: 'Sécurité Gombe', phone: '+243 89 000 0000', isSecurity: true },
    ];
  });

  // Save contacts to localStorage
  useEffect(() => {
    localStorage.setItem('kinsafe_contacts', JSON.stringify(contacts));
  }, [contacts]);

  // Save discreet mode to localStorage
  useEffect(() => {
    localStorage.setItem('kinsafe_discreet', String(isDiscreet));
  }, [isDiscreet]);

  // Battery tracking
  useEffect(() => {
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        const updateBattery = () => {
          setBatteryLevel(Math.round(battery.level * 100));
          setIsCharging(battery.charging);
        };
        updateBattery();
        battery.addEventListener('levelchange', updateBattery);
        battery.addEventListener('chargingchange', updateBattery);
        return () => {
          battery.removeEventListener('levelchange', updateBattery);
          battery.removeEventListener('chargingchange', updateBattery);
        };
      });
    }
  }, []);

  // Geolocation tracking
  useEffect(() => {
    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.error("Error getting location:", error);
          // Fallback to Kinshasa center if denied
          if (!userLocation) setUserLocation([KINSHASA_CENTER.lat, KINSHASA_CENTER.lng]);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  // Shake detection
  useEffect(() => {
    let lastShake = 0;
    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;

      const threshold = 15;
      const delta = Math.sqrt(acc.x! ** 2 + acc.y! ** 2 + acc.z! ** 2);

      if (delta > threshold) {
        const now = Date.now();
        if (now - lastShake > 2000) {
          lastShake = now;
          handleSOS();
        }
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, []);

  // Offline detection
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleSOS = useCallback(() => {
    setIsEmergency(true);
    
    // Generate message
    const lat = userLocation?.[0] || KINSHASA_CENTER.lat;
    const lng = userLocation?.[1] || KINSHASA_CENTER.lng;
    const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
    const message = encodeURIComponent(`🚨 URGENCE KINSAFE! J'ai besoin d'aide immédiatement. Ma position: ${mapsUrl}`);

    // Try to open the primary contact (first in list)
    if (contacts.length > 0) {
      const primaryContact = contacts[0];
      const cleanPhone = primaryContact.phone.replace(/\s+/g, '');
      
      if (isOffline) {
        // SMS fallback
        window.location.href = `sms:${cleanPhone}?body=${message}`;
      } else {
        // WhatsApp primary
        window.open(`https://wa.me/${cleanPhone.replace('+', '')}?text=${message}`, '_blank');
      }
    }

    console.log("🚨 SOS ACTIVATED!");
    console.log(`Location: ${lat}, ${lng}`);
  }, [userLocation, isOffline, contacts]);

  const cancelSOS = () => {
    setIsEmergency(false);
  };

  if (!userProfile) {
    return (
      <ErrorBoundary>
        <Auth onAuthSuccess={setUserProfile} />
      </ErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen bg-brand-black text-white pb-32 overflow-x-hidden">
      {/* Header */}
      {!isDiscreet && (
        <header 
          onDoubleClick={() => setIsDiscreet(!isDiscreet)}
          className="p-6 flex justify-between items-center border-b border-white/10 sticky top-0 bg-brand-black/80 backdrop-blur-xl z-[1000]"
        >
        <div className="flex items-center gap-3">
          <div className="bg-brand-yellow p-2 rounded-xl">
            <Shield className="text-black" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter">KINSAFE</h1>
            <p className="text-[10px] text-brand-yellow font-bold uppercase tracking-widest">Kinshasa Protect</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {isOffline && (
            <div className="flex items-center gap-1 text-brand-red text-[10px] font-bold uppercase animate-pulse">
              <AlertCircle size={14} />
              Hors ligne
            </div>
          )}
          <button className="p-2 bg-white/5 rounded-full border border-white/10 relative">
            <Bell size={20} />
            <span className="absolute top-0 right-0 w-2 h-2 bg-brand-red rounded-full"></span>
          </button>
        </div>
      </header>
      )}

      <main className="p-6 max-w-lg mx-auto">
        {!isDiscreet && (
          <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div className="h-64 mb-8">
                <MapView userLocation={userLocation} isEmergency={isEmergency} />
              </div>
              
              <SOSButton 
                onTrigger={handleSOS} 
                onCancel={cancelSOS} 
                isEmergency={isEmergency} 
                discreet={isDiscreet}
              />

              <SecurityCalls onStartChat={(company) => {
                setActiveChatUser(company);
                setActiveTab('messages');
              }} />
            </motion.div>
          )}

          {activeTab === 'admin' && userProfile.role === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <AdminPanel />
            </motion.div>
          )}

          {activeTab === 'map' && (
            <motion.div
              key="map"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="h-[70vh] flex flex-col gap-4"
            >
              <div className="flex-1">
                <MapView userLocation={userLocation} isEmergency={isEmergency} />
              </div>
              <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                <h3 className="font-bold mb-2 flex items-center gap-2">
                  <MapIcon size={18} className="text-brand-yellow" />
                  Zones de sécurité à Kinshasa
                </h3>
                <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                  <div className="flex items-center gap-2 whitespace-nowrap bg-green-500/20 text-green-500 px-3 py-1 rounded-full text-xs font-bold">
                    <div className="w-2 h-2 bg-green-500 rounded-full" /> Gombe
                  </div>
                  <div className="flex items-center gap-2 whitespace-nowrap bg-blue-500/20 text-blue-500 px-3 py-1 rounded-full text-xs font-bold">
                    <div className="w-2 h-2 bg-blue-500 rounded-full" /> Police
                  </div>
                  <div className="flex items-center gap-2 whitespace-nowrap bg-red-500/20 text-red-500 px-3 py-1 rounded-full text-xs font-bold">
                    <div className="w-2 h-2 bg-red-500 rounded-full" /> Hôpitaux
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'contacts' && (
            <motion.div
              key="contacts"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <ContactsList 
                contacts={contacts} 
                setContacts={setContacts} 
                onStartChat={(user) => {
                  setActiveChatUser(user);
                  setActiveTab('messages');
                }}
              />
            </motion.div>
          )}

          {activeTab === 'messages' && (
            <motion.div
              key="messages"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              {activeChatUser ? (
                <ChatWindow 
                  currentUser={userProfile} 
                  otherUser={activeChatUser} 
                  onBack={() => setActiveChatUser(null)} 
                />
              ) : (
                <ChatList 
                  currentUser={userProfile} 
                  onSelectChat={setActiveChatUser} 
                />
              )}
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <h2 className="text-2xl font-black uppercase tracking-tighter">Réglages</h2>
              
              {/* User Profile Info */}
              <div className="bg-white/5 p-6 rounded-2xl border border-white/10 flex items-center gap-4">
                <div className="w-16 h-16 bg-brand-yellow rounded-full flex items-center justify-center text-black font-black text-2xl">
                  {userProfile.displayName?.[0] || userProfile.email?.[0] || 'U'}
                </div>
                <div>
                  <h3 className="font-bold">{userProfile.companyName || userProfile.displayName || 'Utilisateur'}</h3>
                  <p className="text-xs text-white/40">{userProfile.email}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="text-[8px] font-bold uppercase bg-white/10 px-2 py-0.5 rounded-full">
                      {userProfile.role}
                    </span>
                    <span className={cn(
                      "text-[8px] font-bold uppercase px-2 py-0.5 rounded-full",
                      userProfile.status === 'approved' ? "bg-green-500/20 text-green-500" : "bg-yellow-500/20 text-yellow-500"
                    )}>
                      {userProfile.status}
                    </span>
                    {userProfile.securityNumber && (
                      <span className="text-[8px] font-bold uppercase bg-brand-yellow/20 text-brand-yellow px-2 py-0.5 rounded-full">
                        ID: {userProfile.securityNumber}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Phone Status Check */}
              <div className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-4">
                <h3 className="text-sm font-bold text-white/40 uppercase tracking-widest">État du téléphone</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/40 p-4 rounded-xl border border-white/5 flex flex-col items-center gap-2">
                    <div className={cn(
                      "p-2 rounded-full",
                      isOffline ? "bg-red-500/20 text-red-500" : "bg-green-500/20 text-green-500"
                    )}>
                      {isOffline ? <WifiOff size={20} /> : <Wifi size={20} />}
                    </div>
                    <span className="text-[10px] font-bold uppercase">Connexion</span>
                    <span className="text-sm font-black">{isOffline ? "HORS LIGNE" : "EN LIGNE"}</span>
                  </div>

                  <div className="bg-black/40 p-4 rounded-xl border border-white/5 flex flex-col items-center gap-2">
                    <div className={cn(
                      "p-2 rounded-full",
                      (batteryLevel !== null && batteryLevel < 20) ? "bg-red-500/20 text-red-500" : "bg-green-500/20 text-green-500"
                    )}>
                      {isCharging ? <Zap size={20} /> : <Battery size={20} />}
                    </div>
                    <span className="text-[10px] font-bold uppercase">Batterie</span>
                    <span className="text-sm font-black">{batteryLevel !== null ? `${batteryLevel}%` : "---"}</span>
                  </div>
                </div>

                <div className={cn(
                  "p-3 rounded-xl text-[10px] font-bold uppercase flex items-center gap-2 justify-center",
                  (!isOffline && (batteryLevel === null || batteryLevel > 15)) 
                    ? "bg-green-500/10 text-green-500 border border-green-500/20" 
                    : "bg-red-500/10 text-red-500 border border-red-500/20"
                )}>
                  {(!isOffline && (batteryLevel === null || batteryLevel > 15)) ? (
                    <>
                      <CheckCircle2 size={14} />
                      Prêt pour SOS
                    </>
                  ) : (
                    <>
                      <AlertCircle size={14} />
                      Risque d'échec SOS
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-white/5 p-4 rounded-2xl border border-white/10 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold">Mode Camouflage</h4>
                    <p className="text-xs text-white/40">Masque l'interface sous un moniteur système</p>
                  </div>
                  <button 
                    onClick={() => setIsDiscreet(!isDiscreet)}
                    className={cn(
                      "w-12 h-6 rounded-full transition-colors relative",
                      isDiscreet ? "bg-brand-yellow" : "bg-white/10"
                    )}
                  >
                    <div className={cn(
                      "absolute top-1 w-4 h-4 rounded-full bg-black transition-all",
                      isDiscreet ? "left-7" : "left-1"
                    )} />
                  </button>
                </div>

                <div className="bg-white/5 p-4 rounded-2xl border border-white/10 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold">Détection de Secousse</h4>
                    <p className="text-xs text-white/40">Secouez le téléphone pour SOS</p>
                  </div>
                  <div className="w-12 h-6 bg-brand-yellow rounded-full relative">
                    <div className="absolute right-1 top-1 w-4 h-4 bg-black rounded-full"></div>
                  </div>
                </div>

                <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                  <h4 className="font-bold mb-2">Code Secret d'Urgence</h4>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="w-10 h-10 bg-black border border-white/20 rounded-lg flex items-center justify-center font-bold">*</div>
                    ))}
                  </div>
                  <p className="text-[10px] text-white/40 mt-2">Entrez ce code pour déclencher l'alerte silencieusement.</p>
                </div>

                <button 
                  onClick={() => signOut(auth).then(() => setUserProfile(null))}
                  className="w-full bg-red-500/10 text-red-500 border border-red-500/20 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-500/20 transition-all"
                >
                  <LogOut size={18} /> Se déconnecter
                </button>
              </div>

              <div className="pt-8 border-t border-white/10">
                <p className="text-[10px] text-white/20 text-center uppercase tracking-widest">
                  KinSafe v1.0.0 • Kinshasa, RDC
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        )}
      </main>

      {!isDiscreet && (
        <Navbar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          isAdmin={userProfile.role === 'admin'}
        />
      )}

      {/* Discreet Mode Overlay */}
      <AnimatePresence>
        {isDiscreet && !isEmergency && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-[2000] flex flex-col p-6 font-mono"
          >
            <div className="flex items-center justify-between mb-8 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-[10px] uppercase tracking-widest text-white/40">System Monitor v2.4.0</span>
              </div>
              <button 
                onDoubleClick={() => setIsDiscreet(false)}
                className="text-[10px] text-white/20 uppercase"
              >
                Exit
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                <span className="text-[10px] text-white/40 block mb-1 uppercase">CPU Load</span>
                <span className="text-xl font-bold">24.5%</span>
              </div>
              <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                <span className="text-[10px] text-white/40 block mb-1 uppercase">Memory</span>
                <span className="text-xl font-bold">1.2 GB</span>
              </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center gap-12">
              <div className="relative">
                <div className="absolute inset-0 bg-blue-500/5 blur-3xl rounded-full" />
                <SOSButton 
                  onTrigger={handleSOS} 
                  onCancel={cancelSOS} 
                  isEmergency={isEmergency} 
                  discreet={isDiscreet}
                />
              </div>
              <p className="text-[10px] text-white/20 text-center uppercase tracking-[0.2em]">
                Long press circle to run diagnostics
              </p>
            </div>

            <div className="mt-auto pt-8 border-t border-white/10">
              <div className="flex justify-between text-[10px] text-white/40 uppercase">
                <span>Uptime: 142:12:05</span>
                <span>Temp: 34°C</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Emergency Overlay */}
      <AnimatePresence>
        {isEmergency && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={cn(
              "fixed inset-0 z-[1500] flex flex-col items-center justify-center p-6 text-center",
              isDiscreet 
                ? "bg-black font-mono" 
                : "bg-red-600/40 backdrop-blur-md"
            )}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className={cn(
                "p-8 rounded-3xl max-w-sm w-full space-y-6",
                isDiscreet 
                  ? "bg-white/5 border border-white/10" 
                  : "bg-black border-2 border-brand-red shadow-2xl shadow-red-500/20"
              )}
            >
              {isDiscreet ? (
                <>
                  <div className="w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-widest text-blue-500">Syncing Data...</h2>
                    <p className="text-[10px] text-white/40 mt-2">
                      Uploading system logs to secure cloud storage. Please do not close the app.
                    </p>
                  </div>
                  <button 
                    onDoubleClick={cancelSOS}
                    className="w-full py-2 text-[10px] text-white/10 uppercase tracking-widest"
                  >
                    Abort Sync
                  </button>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 bg-brand-red rounded-full flex items-center justify-center mx-auto animate-pulse">
                    <AlertCircle size={40} className="text-white" />
                  </div>
                  
                  <div>
                    <h2 className="text-2xl font-black uppercase tracking-tighter text-brand-red">SOS ACTIVÉ</h2>
                    <p className="text-sm text-white/60 mt-2">
                      Votre position a été envoyée à votre contact principal.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <button 
                      onClick={handleSOS}
                      className="w-full bg-white text-black font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-white/90 transition-colors"
                    >
                      <Phone size={20} />
                      RENVOYER L'ALERTE
                    </button>
                    
                    <button 
                      onClick={cancelSOS}
                      className="w-full bg-brand-red/10 text-brand-red border border-brand-red/20 font-bold py-4 rounded-2xl hover:bg-brand-red/20 transition-colors"
                    >
                      ANNULER L'ALERTE
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
