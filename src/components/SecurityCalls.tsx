import React, { useState, useEffect } from 'react';
import { Phone, Shield, Siren, Building2, MessageSquare } from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

interface SecurityCallsProps {
  onStartChat?: (company: any) => void;
}

export const SecurityCalls: React.FC<SecurityCallsProps> = ({ onStartChat }) => {
  const [securityCompanies, setSecurityCompanies] = useState<any[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, 'users'), 
      where('role', '==', 'security'), 
      where('status', '==', 'approved')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSecurityCompanies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'users (approved security)');
    });

    return unsubscribe;
  }, []);

  const defaultServices = [
    { name: 'Police Nationale', number: '112', icon: Siren, color: 'bg-blue-600' },
    { name: 'Ambulance', number: '118', icon: Shield, color: 'bg-red-600' },
  ];

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-white/40 uppercase tracking-widest px-2">
        Appel d'urgence rapide
      </h3>
      <div className="grid grid-cols-1 gap-3">
        {defaultServices.map((service) => (
          <a
            key={service.name}
            href={`tel:${service.number}`}
            className="bg-white/5 p-4 rounded-2xl border border-white/10 flex items-center justify-between hover:bg-white/10 transition-colors group"
          >
            <div className="flex items-center gap-4">
              <div className={`${service.color} w-12 h-12 rounded-full flex items-center justify-center text-white`}>
                <service.icon size={24} />
              </div>
              <div>
                <h4 className="font-bold">{service.name}</h4>
                <p className="text-sm text-white/40">{service.number}</p>
              </div>
            </div>
            <div className="bg-brand-yellow text-black p-2 rounded-full group-hover:scale-110 transition-transform">
              <Phone size={20} />
            </div>
          </a>
        ))}

        {securityCompanies.map((company) => (
          <a
            key={company.id}
            href={`tel:${company.phone}`}
            className="bg-white/5 p-4 rounded-2xl border border-white/10 flex items-center justify-between hover:bg-white/10 transition-colors group"
          >
            <div className="flex items-center gap-4">
              <div className="bg-zinc-800 w-12 h-12 rounded-full flex items-center justify-center text-white">
                <Building2 size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold">{company.companyName}</h4>
                  {company.securityNumber && (
                    <span className="text-[8px] font-bold uppercase bg-brand-yellow/20 text-brand-yellow px-1.5 py-0.5 rounded-full">
                      {company.securityNumber}
                    </span>
                  )}
                </div>
                <p className="text-sm text-white/40">{company.phone || 'Pas de numéro'}</p>
              </div>
            </div>
            <div className="flex gap-2">
              {onStartChat && (
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    onStartChat(company);
                  }}
                  className="bg-white/10 text-white p-2 rounded-full hover:bg-white/20 transition-transform"
                >
                  <MessageSquare size={20} />
                </button>
              )}
              <div className="bg-brand-yellow text-black p-2 rounded-full group-hover:scale-110 transition-transform">
                <Phone size={20} />
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};
