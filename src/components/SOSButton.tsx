import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface SOSButtonProps {
  onTrigger: () => void;
  onCancel: () => void;
  isEmergency: boolean;
  discreet?: boolean;
}

export const SOSButton: React.FC<SOSButtonProps> = ({ onTrigger, onCancel, isEmergency, discreet }) => {
  const [isHolding, setIsHolding] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (progress >= 100 && !isEmergency) {
      onTrigger();
      setProgress(0);
      setIsHolding(false);
    }
  }, [progress, isEmergency, onTrigger]);

  useEffect(() => {
    let interval: any;
    if (isHolding && !isEmergency) {
      interval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 2, 100));
      }, 20);
    } else {
      setProgress(0);
    }
    return () => clearInterval(interval);
  }, [isHolding, isEmergency]);

  return (
    <div className="flex flex-col items-center justify-center gap-8">
      <div className="relative group">
        <AnimatePresence>
          {isEmergency && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1.5, opacity: 0.3 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="absolute inset-0 bg-red-600 rounded-full blur-3xl"
            />
          )}
        </AnimatePresence>

        <motion.button
          onMouseDown={() => setIsHolding(true)}
          onMouseUp={() => setIsHolding(false)}
          onMouseLeave={() => setIsHolding(false)}
          onTouchStart={() => setIsHolding(true)}
          onTouchEnd={() => setIsHolding(false)}
          onClick={() => {
            if (isEmergency) onCancel();
          }}
          whileTap={{ scale: 0.9 }}
          className={cn(
            "relative w-64 h-64 rounded-full flex flex-col items-center justify-center gap-4 transition-all duration-500",
            "border-8 shadow-[0_0_50px_rgba(255,0,0,0.3)]",
            isEmergency 
              ? "bg-black border-red-600 text-red-600" 
              : discreet
                ? "bg-white/5 border-white/10 text-white/20 hover:bg-white/10"
                : "bg-red-600 border-red-700 text-white hover:bg-red-700"
          )}
        >
          {isEmergency ? (
            <>
              <ShieldAlert size={80} className="animate-pulse" />
              <span className="text-2xl font-black uppercase tracking-widest">ANNULER</span>
            </>
          ) : discreet ? (
            <>
              <div className="w-20 h-20 rounded-full border-2 border-dashed border-white/20 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-white/5" />
              </div>
              <span className="text-[10px] font-mono opacity-40">SYSTEM SCAN</span>
            </>
          ) : (
            <>
              <AlertTriangle size={80} />
              <span className="text-4xl font-black uppercase tracking-widest">SOS</span>
              <span className="text-xs font-medium opacity-80">Maintenir 2s</span>
            </>
          )}

          {/* Progress ring */}
          {!isEmergency && isHolding && (
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
              <circle
                cx="128"
                cy="128"
                r="120"
                fill="none"
                stroke="white"
                strokeWidth="8"
                strokeDasharray="754"
                strokeDashoffset={754 - (754 * progress) / 100}
                className="transition-all duration-75"
              />
            </svg>
          )}
        </motion.button>
      </div>

      <div className="text-center max-w-xs">
        <h2 className={cn(
          "text-xl font-bold mb-2",
          isEmergency ? "text-red-500" : "text-white"
        )}>
          {isEmergency ? "ALERTE ACTIVÉE" : "Besoin d'aide ?"}
        </h2>
        <p className="text-sm text-white/60">
          {isEmergency 
            ? "Vos contacts et les services de sécurité ont été alertés avec votre position."
            : "Maintenez le bouton SOS pour alerter instantanément vos contacts et la police."}
        </p>
      </div>
    </div>
  );
};
