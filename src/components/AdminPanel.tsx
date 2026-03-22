import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  updateDoc, 
  setDoc,
  deleteDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Check, X, Shield, User, Plus, Trash2, AlertCircle, Clock } from 'lucide-react';

export const AdminPanel: React.FC = () => {
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [securityCompanies, setSecurityCompanies] = useState<any[]>([]);
  const [securityNumbers, setSecurityNumbers] = useState<Record<string, string>>({});
  const [newCompanyEmail, setNewCompanyEmail] = useState('');
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyNumber, setNewCompanyNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Listen for pending users (both citizens and security)
    const qPending = query(collection(db, 'users'), where('status', '==', 'pending'));
    const unsubscribePending = onSnapshot(qPending, (snapshot) => {
      setPendingUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'users (pending)');
    });

    // Listen for approved security companies
    const qSecurity = query(collection(db, 'users'), where('role', '==', 'security'), where('status', '==', 'approved'));
    const unsubscribeSecurity = onSnapshot(qSecurity, (snapshot) => {
      setSecurityCompanies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'users (security)');
    });

    return () => {
      unsubscribePending();
      unsubscribeSecurity();
    };
  }, []);

  const approveUser = async (uid: string) => {
    const path = `users/${uid}`;
    const securityNumber = securityNumbers[uid];
    
    // For security companies, we might want to require a number
    const user = pendingUsers.find(u => u.id === uid);
    if (user?.role === 'security' && !securityNumber) {
      alert("Veuillez entrer un numéro d'agrément pour cette société.");
      return;
    }

    try {
      const updates: any = { status: 'approved' };
      if (securityNumber) {
        updates.securityNumber = securityNumber;
      } else if (user?.role === 'citizen') {
        // Generate a random citizen safety ID if none provided
        updates.securityNumber = `KS-${Math.floor(100000 + Math.random() * 900000)}`;
      }
      
      await updateDoc(doc(db, 'users', uid), updates);
      setSecurityNumbers(prev => {
        const next = { ...prev };
        delete next[uid];
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const rejectUser = async (uid: string) => {
    const path = `users/${uid}`;
    try {
      await deleteDoc(doc(db, 'users', uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addSecurityCompany = async () => {
    if (!newCompanyEmail || !newCompanyName || !newCompanyNumber) {
      alert("Veuillez remplir tous les champs, y compris le numéro d'agrément.");
      return;
    }
    setLoading(true);
    const companyId = `company_${Date.now()}`;
    const path = `users/${companyId}`;
    try {
      await setDoc(doc(db, 'users', companyId), {
        email: newCompanyEmail,
        companyName: newCompanyName,
        securityNumber: newCompanyNumber,
        role: 'security',
        status: 'approved',
        createdAt: serverTimestamp(),
      });
      setNewCompanyEmail('');
      setNewCompanyName('');
      setNewCompanyNumber('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <h2 className="text-2xl font-black uppercase tracking-tighter">Panel Admin</h2>

      {/* Pending Users */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
          <Clock size={16} /> Demandes en attente ({pendingUsers.length})
        </h3>
        <div className="space-y-3">
          {pendingUsers.length === 0 && <p className="text-xs text-white/20 italic">Aucune demande en attente.</p>}
          {pendingUsers.map(user => (
            <div key={user.id} className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {user.documentation ? (
                    <img src={user.documentation} alt="ID" className="w-12 h-12 rounded-lg object-cover border border-white/10" />
                  ) : (
                    <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center">
                      <AlertCircle size={20} className="text-white/20" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm">{user.companyName || user.displayName || user.email}</h4>
                      <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                        user.role === 'security' ? "bg-blue-500/20 text-blue-400" : "bg-brand-yellow/20 text-brand-yellow"
                      }`}>
                        {user.role}
                      </span>
                    </div>
                    <p className="text-[10px] text-white/40">{user.email}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => approveUser(user.id)}
                    className="p-2 bg-green-500/20 text-green-500 rounded-xl hover:bg-green-500/30 transition-all"
                  >
                    <Check size={20} />
                  </button>
                  <button 
                    onClick={() => rejectUser(user.id)}
                    className="p-2 bg-red-500/20 text-red-500 rounded-xl hover:bg-red-500/30 transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              
              <div className="pt-2 border-t border-white/5">
                <label className="text-[9px] font-bold uppercase text-white/30 mb-1 block">
                  {user.role === 'security' ? "Numéro d'Agrément (Requis)" : "ID de Sécurité (Optionnel)"}
                </label>
                <input 
                  type="text"
                  placeholder={user.role === 'security' ? "Ex: KIN-SEC-2024-001" : "Généré automatiquement si vide"}
                  value={securityNumbers[user.id] || ''}
                  onChange={(e) => setSecurityNumbers(prev => ({ ...prev, [user.id]: e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs outline-none focus:border-brand-yellow"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Security Companies */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
          <Shield size={16} /> Sociétés de Sécurité
        </h3>
        
        <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-4">
          <div className="grid grid-cols-1 gap-3">
            <input 
              type="email" 
              placeholder="Email de la société"
              value={newCompanyEmail}
              onChange={(e) => setNewCompanyEmail(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs outline-none focus:border-brand-yellow"
            />
            <input 
              type="text" 
              placeholder="Nom de la société"
              value={newCompanyName}
              onChange={(e) => setNewCompanyName(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs outline-none focus:border-brand-yellow"
            />
            <input 
              type="text" 
              placeholder="Numéro d'agrément"
              value={newCompanyNumber}
              onChange={(e) => setNewCompanyNumber(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs outline-none focus:border-brand-yellow"
            />
          </div>
          <button 
            onClick={addSecurityCompany}
            disabled={loading}
            className="w-full bg-brand-yellow text-black font-black py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
          >
            <Plus size={18} /> Ajouter une société
          </button>
        </div>

        <div className="space-y-3">
          {securityCompanies.map(company => (
            <div key={company.id} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm">{company.companyName}</h4>
                  {company.securityNumber && (
                    <span className="text-[8px] font-bold uppercase bg-brand-yellow/20 text-brand-yellow px-1.5 py-0.5 rounded-full">
                      {company.securityNumber}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-white/40">{company.email}</p>
              </div>
              <button 
                onClick={() => rejectUser(company.id)}
                className="p-2 text-white/20 hover:text-red-500 transition-all"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
