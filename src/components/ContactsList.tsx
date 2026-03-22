import React, { useState, useMemo } from 'react';
import { UserPlus, Trash2, Phone, ShieldCheck, Search, User, ShieldAlert, MessageSquare } from 'lucide-react';
import { Contact } from '../types';
import { cn } from '../lib/utils';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

interface ContactsListProps {
  contacts: Contact[];
  setContacts: React.Dispatch<React.SetStateAction<Contact[]>>;
  onStartChat?: (user: any) => void;
}

export const ContactsList: React.FC<ContactsListProps> = ({ contacts, setContacts, onStartChat }) => {
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [isSecurity, setIsSecurity] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [checkingPhone, setCheckingPhone] = useState<string | null>(null);

  const handleChatClick = async (contact: Contact) => {
    if (!onStartChat) return;
    
    setCheckingPhone(contact.id);
    try {
      // Try to find a KinSafe user with this phone number
      const q = query(collection(db, 'users'), where('phone', '==', contact.phone));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const userData = querySnapshot.docs[0].data();
        onStartChat({ uid: querySnapshot.docs[0].id, ...userData });
      } else {
        alert("Ce contact n'utilise pas encore KinSafe ou n'a pas renseigné son numéro de téléphone dans son profil.");
      }
    } catch (error) {
      console.error("Error finding user:", error);
    } finally {
      setCheckingPhone(null);
    }
  };

  const addContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName && newPhone) {
      setContacts([...contacts, { 
        id: Date.now().toString(), 
        name: newName, 
        phone: newPhone,
        isSecurity: isSecurity
      }]);
      setNewName('');
      setNewPhone('');
      setIsSecurity(false);
    }
  };

  const removeContact = (id: string) => {
    setContacts(contacts.filter(c => c.id !== id));
  };

  const filteredContacts = useMemo(() => {
    return contacts.filter(contact =>
      contact.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [contacts, searchTerm]);

  return (
    <div className="space-y-6">
      <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
          <UserPlus size={20} className="text-brand-yellow" />
          Ajouter un contact
        </h3>
        <form onSubmit={addContact} className="space-y-4">
          <input
            type="text"
            placeholder="Nom"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 focus:border-brand-yellow outline-none transition-colors"
          />
          <input
            type="tel"
            placeholder="Numéro de téléphone"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 focus:border-brand-yellow outline-none transition-colors"
          />
          
          <div className="flex items-center gap-3 px-1">
            <button
              type="button"
              onClick={() => setIsSecurity(!isSecurity)}
              className={cn(
                "w-10 h-5 rounded-full relative transition-colors duration-300",
                isSecurity ? "bg-brand-red" : "bg-white/10"
              )}
            >
              <div className={cn(
                "absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300",
                isSecurity ? "left-6" : "left-1"
              )} />
            </button>
            <span className="text-sm text-white/60">Contact de sécurité / Garde</span>
          </div>

          <button
            type="submit"
            className="w-full bg-brand-yellow text-black font-bold py-3 rounded-xl hover:bg-yellow-400 transition-colors"
          >
            Ajouter
          </button>
        </form>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={18} />
          <input
            type="text"
            placeholder="Rechercher un contact..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 focus:border-brand-yellow outline-none transition-colors"
          />
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white/40 uppercase tracking-widest px-2">
            Vos contacts de confiance
          </h3>
          {filteredContacts.length > 0 ? (
            filteredContacts.map((contact, index) => (
              <div
                key={contact.id}
                className="bg-white/5 p-4 rounded-2xl border border-white/10 flex items-center justify-between group hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-transform group-hover:scale-110",
                    contact.isSecurity 
                      ? "bg-brand-red/20 text-brand-red border border-brand-red/30" 
                      : "bg-brand-yellow/20 text-brand-yellow border border-brand-yellow/30"
                  )}>
                    {contact.isSecurity ? <ShieldAlert size={24} /> : <User size={24} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold">{contact.name}</h4>
                      {index === 0 && (
                        <span className="text-[8px] bg-brand-yellow text-black px-1.5 py-0.5 rounded font-black uppercase">Principal</span>
                      )}
                      {contact.isSecurity && (
                        <span className="text-[8px] bg-brand-red text-white px-1.5 py-0.5 rounded font-black uppercase">Sécurité</span>
                      )}
                    </div>
                    <p className="text-sm text-white/40">{contact.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {onStartChat && (
                    <button
                      onClick={() => handleChatClick(contact)}
                      disabled={checkingPhone === contact.id}
                      className="p-2 text-white/40 hover:text-brand-yellow transition-colors disabled:opacity-50"
                    >
                      {checkingPhone === contact.id ? (
                        <div className="w-5 h-5 border-2 border-brand-yellow border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <MessageSquare size={20} />
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => removeContact(contact.id)}
                    className="p-2 text-white/20 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-white/40 py-8 text-sm italic">
              Aucun contact trouvé pour "{searchTerm}"
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
