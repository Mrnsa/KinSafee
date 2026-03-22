import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  doc, 
  updateDoc,
  getDoc,
  setDoc,
  where,
  getDocs
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Send, ArrowLeft, User, Shield } from 'lucide-react';

interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: any;
}

interface ChatWindowProps {
  currentUser: any;
  otherUser: any;
  onBack: () => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ currentUser, otherUser, onBack }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatId, setChatId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const findOrCreateChat = async () => {
      // Create a deterministic chatId based on sorted UIDs
      const sortedIds = [currentUser.uid, otherUser.uid].sort();
      const id = sortedIds.join('_');
      setChatId(id);

      const chatRef = doc(db, 'chats', id);
      const chatSnap = await getDoc(chatRef);

      if (!chatSnap.exists()) {
        const path = `chats/${id}`;
        try {
          await setDoc(chatRef, {
            participants: sortedIds,
            lastUpdatedAt: serverTimestamp(),
            lastMessage: '',
            unreadCount: {
              [currentUser.uid]: 0,
              [otherUser.uid]: 0
            }
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    };

    findOrCreateChat();
  }, [currentUser.uid, otherUser.uid]);

  useEffect(() => {
    if (!chatId) return;

    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `chats/${chatId}/messages`);
    });

    return unsubscribe;
  }, [chatId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !chatId) return;

    const content = newMessage.trim();
    setNewMessage('');

    const path = `chats/${chatId}/messages`;
    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        senderId: currentUser.uid,
        content,
        timestamp: serverTimestamp()
      });

      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: content,
        lastUpdatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  return (
    <div className="flex flex-col h-[80vh] bg-brand-black border border-white/10 rounded-3xl overflow-hidden animate-in fade-in slide-in-from-bottom-4">
      {/* Header */}
      <div className="p-4 bg-white/5 border-b border-white/10 flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-yellow rounded-xl flex items-center justify-center text-black">
            {otherUser.role === 'security' ? <Shield size={20} /> : <User size={20} />}
          </div>
          <div>
            <h3 className="font-bold text-sm">{otherUser.companyName || otherUser.displayName || otherUser.email}</h3>
            <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest">{otherUser.role}</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar"
      >
        {messages.map((msg) => (
          <div 
            key={msg.id}
            className={`flex ${msg.senderId === currentUser.uid ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
              msg.senderId === currentUser.uid 
                ? 'bg-brand-yellow text-black rounded-tr-none' 
                : 'bg-white/10 text-white rounded-tl-none'
            }`}>
              {msg.content}
              {msg.timestamp && (
                <div className={`text-[8px] mt-1 font-bold uppercase ${
                  msg.senderId === currentUser.uid ? 'text-black/40' : 'text-white/40'
                }`}>
                  {new Date(msg.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="p-4 bg-white/5 border-t border-white/10 flex gap-2">
        <input 
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Écrivez un message..."
          className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-brand-yellow"
        />
        <button 
          type="submit"
          disabled={!newMessage.trim()}
          className="bg-brand-yellow text-black p-3 rounded-xl hover:bg-brand-yellow/90 transition-all disabled:opacity-50"
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
};
