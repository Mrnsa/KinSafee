import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  doc, 
  getDoc 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { MessageSquare, User, Shield, Search } from 'lucide-react';

interface Chat {
  id: string;
  participants: string[];
  lastMessage: string;
  lastUpdatedAt: any;
  otherUser?: any;
}

interface ChatListProps {
  currentUser: any;
  onSelectChat: (otherUser: any) => void;
}

export const ChatList: React.FC<ChatListProps> = ({ currentUser, onSelectChat }) => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUser.uid),
      orderBy('lastUpdatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const chatData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
      
      // Fetch other user profiles for each chat
      const chatsWithUsers = await Promise.all(chatData.map(async (chat) => {
        const otherUserId = chat.participants.find(id => id !== currentUser.uid);
        if (otherUserId) {
          const userSnap = await getDoc(doc(db, 'users', otherUserId));
          if (userSnap.exists()) {
            return { ...chat, otherUser: { uid: otherUserId, ...userSnap.data() } };
          }
        }
        return chat;
      }));

      setChats(chatsWithUsers);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'chats');
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser.uid]);

  const filteredChats = chats.filter(chat => {
    const name = chat.otherUser?.companyName || chat.otherUser?.displayName || chat.otherUser?.email || '';
    return name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="w-12 h-12 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-white/40 uppercase font-bold tracking-widest">Chargement des messages...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <div className="space-y-2">
        <h2 className="text-2xl font-black uppercase tracking-tighter">Messages</h2>
        <p className="text-white/60 text-sm">Communiquez avec vos contacts et sociétés de sécurité.</p>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
        <input 
          type="text"
          placeholder="Rechercher une conversation..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm outline-none focus:border-brand-yellow"
        />
      </div>

      <div className="space-y-3">
        {filteredChats.length === 0 && (
          <div className="p-12 text-center space-y-4 bg-white/5 rounded-3xl border border-dashed border-white/10">
            <MessageSquare size={48} className="mx-auto text-white/10" />
            <p className="text-xs text-white/40 uppercase font-bold tracking-widest">Aucune conversation active.</p>
          </div>
        )}
        {filteredChats.map((chat) => (
          <button 
            key={chat.id}
            onClick={() => onSelectChat(chat.otherUser)}
            className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center gap-4 hover:bg-white/10 transition-all text-left"
          >
            <div className="w-12 h-12 bg-brand-yellow rounded-xl flex items-center justify-center text-black">
              {chat.otherUser?.role === 'security' ? <Shield size={24} /> : <User size={24} />}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="flex justify-between items-center mb-1">
                <h4 className="font-bold text-sm truncate">
                  {chat.otherUser?.companyName || chat.otherUser?.displayName || chat.otherUser?.email}
                </h4>
                {chat.lastUpdatedAt && (
                  <span className="text-[8px] text-white/20 font-bold uppercase">
                    {new Date(chat.lastUpdatedAt.seconds * 1000).toLocaleDateString()}
                  </span>
                )}
              </div>
              <p className="text-xs text-white/40 truncate">
                {chat.lastMessage || 'Commencez une conversation...'}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
