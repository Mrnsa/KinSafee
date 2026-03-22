import React, { useState, useEffect } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User as FirebaseUser,
  signOut
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { Shield, User, FileText, LogOut, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface AuthProps {
  onAuthSuccess: (user: any) => void;
}

export const Auth: React.FC<AuthProps> = ({ onAuthSuccess }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [roleSelection, setRoleSelection] = useState<'citizen' | 'security' | null>(null);
  const [documentation, setDocumentation] = useState<string>('');
  const [displayName, setDisplayName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchProfile(firebaseUser.uid);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const fetchProfile = async (uid: string) => {
    const path = `users/${uid}`;
    try {
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProfile(data);
        if (data.status === 'approved' || data.role === 'admin') {
          onAuthSuccess(data);
        }
      } else {
        setProfile(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await fetchProfile(result.user.uid);
    } catch (err) {
      console.error("Login error:", err);
      setError("Échec de la connexion Google.");
    }
  };

  const handleSignUp = async () => {
    if (!user || !roleSelection) return;
    
    if (!documentation) {
      setError("Veuillez fournir les documents requis.");
      return;
    }

    if (roleSelection === 'security' && !companyName) {
      setError("Veuillez fournir le nom de votre société.");
      return;
    }

    setLoading(true);
    const path = `users/${user.uid}`;
    try {
      const newProfile = {
        uid: user.uid,
        email: user.email,
        role: roleSelection,
        status: 'pending',
        displayName: displayName || user.displayName,
        phone: phone,
        documentation: documentation,
        companyName: roleSelection === 'security' ? companyName : null,
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', user.uid), newProfile);
      setProfile(newProfile);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDocumentation(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-black flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-black flex flex-col items-center justify-center p-6 text-center space-y-8">
        <div className="bg-brand-yellow p-4 rounded-3xl">
          <Shield size={64} className="text-black" />
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-black uppercase tracking-tighter">KinSafe</h1>
          <p className="text-white/60">Sécurité communautaire pour Kinshasa</p>
        </div>
        <button 
          onClick={handleGoogleLogin}
          className="w-full max-w-xs bg-white text-black font-black py-4 rounded-2xl flex items-center justify-center gap-3 hover:bg-white/90 transition-all"
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
          Se connecter avec Google
        </button>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-brand-black p-6 flex flex-col space-y-8">
        <div className="space-y-2">
          <h2 className="text-3xl font-black uppercase tracking-tighter">Finalisez votre profil</h2>
          <p className="text-white/60">Choisissez votre type de compte</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <button 
            onClick={() => setRoleSelection('citizen')}
            className={cn(
              "p-6 rounded-2xl border-2 transition-all text-left flex items-center gap-4",
              roleSelection === 'citizen' ? "bg-brand-yellow/10 border-brand-yellow" : "bg-white/5 border-white/10"
            )}
          >
            <div className={cn("p-3 rounded-xl", roleSelection === 'citizen' ? "bg-brand-yellow text-black" : "bg-white/10")}>
              <User size={24} />
            </div>
            <div>
              <h3 className="font-bold">Citoyen</h3>
              <p className="text-xs text-white/40">Utilisez KinSafe pour votre protection personnelle</p>
            </div>
          </button>

          <button 
            onClick={() => setRoleSelection('security')}
            className={cn(
              "p-6 rounded-2xl border-2 transition-all text-left flex items-center gap-4",
              roleSelection === 'security' ? "bg-brand-yellow/10 border-brand-yellow" : "bg-white/5 border-white/10"
            )}
          >
            <div className={cn("p-3 rounded-xl", roleSelection === 'security' ? "bg-brand-yellow text-black" : "bg-white/10")}>
              <Shield size={24} />
            </div>
            <div>
              <h3 className="font-bold">Société de Sécurité</h3>
              <p className="text-xs text-white/40">Intervenez lors des alertes (Ajout manuel requis)</p>
            </div>
          </button>
        </div>

        {roleSelection && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="space-y-4">
              {roleSelection === 'security' && (
                <div>
                  <label className="text-[10px] font-bold uppercase text-white/40 mb-1 block">Nom de la Société</label>
                  <input 
                    type="text" 
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ex: Kin Security S.A."
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm focus:border-brand-yellow outline-none"
                  />
                </div>
              )}
              <div>
                <label className="text-[10px] font-bold uppercase text-white/40 mb-1 block">
                  {roleSelection === 'citizen' ? 'Nom Complet' : 'Nom du Responsable'}
                </label>
                <input 
                  type="text" 
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Jean Dupont"
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm focus:border-brand-yellow outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-white/40 mb-1 block">Téléphone</label>
                <input 
                  type="tel" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+243 ..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm focus:border-brand-yellow outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-white/40 mb-1 block">
                  {roleSelection === 'citizen' ? "Pièce d'identité (Photo)" : "Documents Légaux (Agrément/RCCM)"}
                </label>
                <div className="relative">
                  <input 
                    type="file" 
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="w-full bg-white/5 border border-dashed border-white/20 rounded-xl p-8 flex flex-col items-center gap-2">
                    <FileText size={32} className="text-white/20" />
                    <span className="text-xs text-white/40 text-center">
                      {roleSelection === 'citizen' ? "Cliquez pour télécharger votre ID" : "Téléchargez vos documents d'agrément"}
                    </span>
                    {documentation && <span className="text-xs text-green-500 font-bold">Fichier sélectionné ✓</span>}
                  </div>
                </div>
              </div>
            </div>
            
            <button 
              onClick={handleSignUp}
              className="w-full bg-brand-yellow text-black font-black py-4 rounded-2xl hover:bg-brand-yellow/90 transition-all"
            >
              Soumettre pour approbation
            </button>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-500 text-sm">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <button 
          onClick={() => signOut(auth)}
          className="text-white/40 text-xs flex items-center gap-2 mx-auto"
        >
          <LogOut size={14} /> Annuler et se déconnecter
        </button>
      </div>
    );
  }

  if (profile.status === 'pending') {
    return (
      <div className="min-h-screen bg-brand-black p-6 flex flex-col items-center justify-center text-center space-y-8">
        <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center relative">
          <Clock size={48} className="text-white/20" />
          <div className="absolute inset-0 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin" />
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl font-black uppercase tracking-tighter">En attente</h2>
          <p className="text-white/60">
            Votre demande est en cours d'examen par notre équipe. 
            Vous recevrez une notification dès que votre compte sera approuvé.
          </p>
        </div>
        <button 
          onClick={() => signOut(auth)}
          className="w-full max-w-xs bg-white/5 border border-white/10 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
        >
          <LogOut size={18} /> Se déconnecter
        </button>
      </div>
    );
  }

  return null;
};
