import React, { Component, ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: any;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      let message = "Une erreur est survenue.";
      try {
        const errorMsg = this.state.error?.message || "";
        const parsed = JSON.parse(errorMsg);
        if (parsed.error && parsed.error.includes("permissions")) {
          message = "Erreur de permissions Firestore. Veuillez vérifier votre configuration.";
        }
      } catch (e) {
        // Not a JSON error or doesn't have the expected structure
      }

      return (
        <div className="min-h-screen bg-brand-black flex flex-col items-center justify-center p-6 text-center space-y-4">
          <AlertCircle size={48} className="text-red-500" />
          <h2 className="text-xl font-bold">Oups !</h2>
          <p className="text-white/60 text-sm max-w-xs">{message}</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-white text-black px-6 py-2 rounded-xl font-bold text-sm"
          >
            Recharger l'application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
