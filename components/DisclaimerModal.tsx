import React from 'react';
import { JewelryCategory } from '../types';

interface CategoryGuide {
  emoji: string;
  photoType: string;
  dos: string[];
  donts: string[];
  tip: string;
}

const CATEGORY_GUIDES: Record<JewelryCategory, CategoryGuide> = {
  [JewelryCategory.NECKLACE]: {
    emoji: '📿',
    photoType: 'Portrait (Face + Neck)',
    dos: ['Face camera directly', 'Neck/collarbone visible', 'Hair tied back'],
    donts: ['No turtlenecks', 'No other chains', 'Avoid harsh shadows'],
    tip: 'Clear front-facing portraits from shoulders up work best.',
  },
  [JewelryCategory.PENDANT]: {
    emoji: '💎',
    photoType: 'Portrait (Face + Neck)',
    dos: ['Front-facing view', 'Chest area clear', 'Bright lighting'],
    donts: ['No bulky clothing', 'No existing pendants'],
    tip: 'Keep the neckline open for accurate placement.',
  },
  [JewelryCategory.EARRINGS]: {
    emoji: '✨',
    photoType: 'Portrait (Both Ears)',
    dos: ['Ears clearly visible', 'Hair behind ears', 'Level head position'],
    donts: ['No hats/hair over ears', 'Remove existing studs'],
    tip: 'Ensure ears are fully uncovered and free of jewelry.',
  },
  [JewelryCategory.BRACELET]: {
    emoji: '⌚',
    photoType: 'Hand / Wrist',
    dos: ['Wrist straight & flat', 'Palm facing down', 'Plain background'],
    donts: ['No watches/bracelets', 'Avoid blurry movement'],
    tip: 'Lay hand flat on a plain surface in good light.',
  },
  [JewelryCategory.BANGLE]: {
    emoji: '🔮',
    photoType: 'Hand / Wrist',
    dos: ['Show full wrist area', 'Top-down angle', 'Bright lighting'],
    donts: ['No existing bangles', 'No dark backgrounds'],
    tip: 'A clear, well-lit wrist shot gives the best fitting result.',
  },
  [JewelryCategory.RINGS]: {
    emoji: '💍',
    photoType: 'Hand / Fingers',
    dos: ['Fingers spread flat', 'Natural daylight', 'Plain surface'],
    donts: ['No clenched fists', 'No existing rings'],
    tip: 'Spread fingers naturally on a flat, light surface.',
  },
};

const DisclaimerModal: React.FC<DisclaimerModalProps> = ({ isOpen, onAccept, onClose, selectedCategory }) => {
  if (!isOpen) return null;
  const guide = selectedCategory ? CATEGORY_GUIDES[selectedCategory] : null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />

      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl ring-1 ring-black/10">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--brand-primary)]/10 flex items-center justify-center text-[var(--brand-primary)]">
              <span className="text-lg">📸</span>
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 tracking-tight leading-none">Photo Guide</h2>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">For Best AI Accuracy</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-slate-500">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="px-6 pb-6 space-y-4">
          {guide && (
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">{guide.emoji}</span>
                <p className="text-[11px] font-black text-slate-800 uppercase tracking-tight">{guide.photoType}</p>
              </div>

              {/* Compact Do/Don't Section */}
              <div className="grid grid-cols-2 gap-4 border-t border-slate-200/60 pt-3">
                <div>
                  <p className="text-[9px] font-black text-emerald-600 uppercase mb-2">✅ Do</p>
                  <ul className="space-y-1">
                    {guide.dos.map((item, i) => (
                      <li key={i} className="text-[10px] text-slate-600 font-medium leading-tight flex gap-1.5">
                        <span className="text-emerald-400">✓</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[9px] font-black text-red-500 uppercase mb-2">❌ Avoid</p>
                  <ul className="space-y-1">
                    {guide.donts.map((item, i) => (
                      <li key={i} className="text-[10px] text-slate-600 font-medium leading-tight flex gap-1.5">
                        <span className="text-red-300">✕</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              
              <div className="mt-4 pt-3 border-t border-slate-200/60">
                <p className="text-[10px] text-slate-500 italic">💡 {guide.tip}</p>
              </div>
            </div>
          )}

          {/* Collapsed Disclaimer */}
          <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3 text-center">
            <p className="text-[9px] text-amber-700 font-medium leading-relaxed">
              Results are for visual reference only. Photos are processed temporarily and not stored.
            </p>
          </div>

          <button
            onClick={onAccept}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[var(--brand-primary)] to-[#7a2cb1] text-white font-black text-[11px] uppercase tracking-[0.1em] shadow-md active:scale-[0.98] transition-all"
          >
            I Understand — Continue
          </button>
        </div>
      </div>
    </div>
  );
};