
import React, { useState, useMemo } from 'react';
import Header from '../components/layouts/Header';
import Footer from '../components/layouts/Footer';
import ImageUploadCard from '../components/ImageUploadCard';
import { ImageData, ProcessingStatus, JewelryItem, JewelryCategory } from '../types';
import { processJewelryFitting } from '../services/geminiService';
import { useEffect } from 'react';

interface LandingPageProps {
    jewelryItems: JewelryItem[];
}

const LandingPage: React.FC<LandingPageProps> = ({ jewelryItems }) => {
    const [personImage, setPersonImage] = useState<ImageData | null>(null);
    const [selectedJewelry, setSelectedJewelry] = useState<JewelryItem | null>(null);
    const [customJewelry, setCustomJewelry] = useState<ImageData | null>(null);
    const [activeCategory, setActiveCategory] = useState<JewelryCategory | null>(null);
    const [enabledCategories, setEnabledCategories] = useState<Set<JewelryCategory>>(new Set(Object.values(JewelryCategory)));
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showDisclaimer, setShowDisclaimer] = useState(true);
    const [userPhone, setUserPhone] = useState('');
    const [isPrivateUploadEnabled, setIsPrivateUploadEnabled] = useState(true);

    const isValidPhone = (phone: string) => /^\+?[\d\s\-()]{8,20}$/.test(phone);
    const isPhoneValid = useMemo(() => !userPhone || isValidPhone(userPhone), [userPhone]);

    const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
    const [resultImage, setResultImage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [resultKey, setResultKey] = useState(0);

    // Fetch enabled categories from admin settings
    useEffect(() => {
        fetch('/rajaJewellers/api/get_category_settings.php')
            .then(r => r.json())
            .then((data: Record<string, boolean>) => {
                const enabled = new Set(
                    Object.entries(data)
                        .filter(([k, v]) => v && k !== 'PRIVATE_UPLOAD')
                        .map(([k]) => k as JewelryCategory)
                );
                setEnabledCategories(enabled);
                setIsPrivateUploadEnabled(!!data['PRIVATE_UPLOAD']);
                
                // Set initial active category to first enabled one
                const first = Object.values(JewelryCategory).find(c => enabled.has(c));
                setActiveCategory(first ?? null);
            })
            .catch(() => {
                // Fallback: all categories enabled
                setEnabledCategories(new Set(Object.values(JewelryCategory)));
                setActiveCategory(JewelryCategory.NECKLACE);
            });
    }, []);

    // Default selection effect
    useEffect(() => {
        if (jewelryItems.length > 0) {
            if (!selectedJewelry && activeCategory) {
                const firstInCat = jewelryItems.find(item => item.category === activeCategory);
                if (firstInCat) setSelectedJewelry(firstInCat);
            }
        }
    }, [jewelryItems, activeCategory, selectedJewelry]);

    const fetchImageAsBase64 = async (url: string): Promise<string> => {
        // Prepare the URL - handle both absolute and relative paths
        const finalUrl = url.startsWith('http') ? url : `/rajaJewellers/${url}`;
        
        const response = await fetch(finalUrl);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    };

    const handleTryOn = async () => {
        let targetJewelryBase64 = customJewelry?.base64;

        if (!targetJewelryBase64 && selectedJewelry) {
            setStatus(ProcessingStatus.PROCESSING);
            try {
                if (selectedJewelry.referenceImage) {
                    if (selectedJewelry.referenceImage.base64) {
                        targetJewelryBase64 = selectedJewelry.referenceImage.base64;
                    } else {
                        targetJewelryBase64 = await fetchImageAsBase64(selectedJewelry.referenceImage.previewUrl);
                    }
                } else if (selectedJewelry.image.base64) {
                    targetJewelryBase64 = selectedJewelry.image.base64;
                } else {
                    targetJewelryBase64 = await fetchImageAsBase64(selectedJewelry.image.previewUrl);
                }
            } catch (err) {
                console.error("Failed to fetch jewelry image for processing", err);
                setError("Asset load failed.");
                setStatus(ProcessingStatus.ERROR);
                return;
            }
        }

        if (!personImage || !targetJewelryBase64) return;

        setStatus(ProcessingStatus.PROCESSING);
        setError(null);

        try {


            const result = await processJewelryFitting(
                personImage.base64,
                targetJewelryBase64,
                activeCategory || selectedJewelry?.category
            );
            setResultImage(result);
            setResultKey(prev => prev + 1);
            setStatus(ProcessingStatus.SUCCESS);

        } catch (err: any) {
            console.error(err);
            setError(err.message || "Fitting sync error.");
            setResultImage(null);
            setStatus(ProcessingStatus.ERROR);
        }
    };

    const filteredJewelry = useMemo(() => {
        if (!activeCategory) return [];
        return jewelryItems.filter(item =>
            item.category.trim().toUpperCase() === activeCategory.trim().toUpperCase()
        );
    }, [jewelryItems, activeCategory]);

    const handleReset = () => {
        setStatus(ProcessingStatus.IDLE);
        setResultImage(null);
        setError(null);
    };

    return (
        <>
        <div className="w-full min-h-screen lg:h-screen flex flex-col relative bg-transparent overflow-y-auto lg:overflow-hidden font-sans text-slate-900">
            {/* Ambient Background Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-100/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-amber-50/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50%] h-[50%] bg-white rounded-full blur-[150px] pointer-events-none" />
            {isFullscreen && resultImage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10 animate-in fade-in zoom-in duration-300">
                    <div className="absolute inset-0 bg-black/95 backdrop-blur-2xl" onClick={() => setIsFullscreen(false)}></div>
                    <div className="relative max-w-full max-h-full flex flex-col items-center gap-6">
                        <button
                            type="button"
                            onClick={() => setIsFullscreen(false)}
                            className="absolute -top-12 right-0 text-white/50 hover:text-white transition-colors bg-white/10 p-2 rounded-full hover:bg-white/20"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        <img
                            src={resultImage}
                            alt="Fullscreen Render"
                            className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-[0_0_100px_rgba(168,85,247,0.3)] ring-1 ring-white/20"
                        />
                        <div className="flex gap-4">
                            <a
                                href={resultImage}
                                download={`jeweltry-render-${Date.now()}.png`}
                                className="bg-purple-600 hover:bg-purple-500 text-white px-8 py-3 rounded-full font-black text-[10px] md:text-sm uppercase tracking-widest transition-all shadow-xl active:scale-95"
                            >
                                Download Master
                            </a>
                            <button
                                type="button"
                                onClick={() => setIsFullscreen(false)}
                                className="bg-slate-800 hover:bg-slate-700 text-white px-8 py-3 rounded-full font-black text-[10px] md:text-sm uppercase tracking-widest transition-all"
                            >
                                Close View
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Header showAdminLink={false} />

            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-1 gap-4 animate-in fade-in duration-1000 items-stretch px-2.5 md:px-4 pb-4 mt-1">
                {/* Step 1: Identity */}
                <div className="bg-[#fdfaff] backdrop-blur-xl rounded-[1.5rem] md:rounded-[2rem] border-2 border-purple-200/80 shadow-[0_20px_50px_rgba(86,31,122,0.08)] flex flex-col min-h-[500px] lg:min-h-0 lg:h-full overflow-hidden relative transition-all duration-500">

                    <div className="p-4 flex-1 flex flex-col gap-4">
                        <div className="space-y-3 mb-2 px-1">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                    Enter your phone number
                                </label>
                                <div className="relative group">
                                    <input
                                        type="tel"
                                        value={userPhone}
                                        onChange={(e) => setUserPhone(e.target.value)}
                                        placeholder="07X XXX XXXX"
                                        className={`w-full bg-slate-50/50 border rounded-xl px-4 py-3 text-xs text-slate-900 focus:outline-none focus:ring-4 transition-all placeholder:text-slate-400 font-bold ${!isPhoneValid && userPhone ? 'border-red-200 focus:ring-red-100 bg-red-50/30' : 'border-slate-100 focus:ring-[var(--brand-primary)]/10 focus:border-[var(--brand-primary)]/30'}`}
                                    />
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20 group-focus-within:opacity-100 transition-opacity">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-[var(--brand-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h2.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                        </svg>
                                    </div>
                                </div>
                                {!isPhoneValid && userPhone && (
                                    <p className="text-[9px] text-red-500 font-bold uppercase tracking-wider ml-1 animate-in fade-in slide-in-from-left-1">
                                        Invalid Format
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="shrink-0">
                                <ImageUploadCard
                                    label="Portrait Asset"
                                    description="Frontal face & neck capture"
                                    image={personImage}
                                    onImageChange={(img) => { setPersonImage(img); handleReset(); }}
                                    className="h-[320px]"
                                    showCamera={true}
                                    disabled={false}
                                    icon={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
                                />
                        </div>
                    </div>
                </div>

                {/* Step 2: Selection */}
                <div className="bg-[#fdfaff] backdrop-blur-xl rounded-[1.5rem] md:rounded-[2rem] border-2 border-purple-200/80 shadow-[0_20px_50px_rgba(86,31,122,0.08)] flex flex-col min-h-[600px] lg:min-h-0 lg:h-full overflow-hidden relative transition-all duration-500">

                    <div className="p-4 bg-slate-50/40 flex flex-col gap-3 shrink-0">
                        <div className="grid grid-cols-3 gap-2">
                            {Object.values(JewelryCategory).filter(cat => enabledCategories.has(cat)).map(cat => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => { setActiveCategory(cat); if (selectedJewelry?.category !== cat) setSelectedJewelry(null); }}
                                    className={`py-2 text-[8px] md:text-[10px] font-black tracking-widest uppercase transition-all rounded-lg border text-center truncate px-1 ${activeCategory === cat
                                        ? 'bg-purple-600 text-white border-purple-600 shadow-md'
                                        : 'bg-white text-slate-500 border-slate-200 hover:border-purple-300 hover:text-purple-600 transition-all'}`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                        {isPrivateUploadEnabled && (
                            <button
                                type="button"
                                onClick={() => { if (!customJewelry) setCustomJewelry({ base64: '', previewUrl: '', name: 'Custom' }); setSelectedJewelry(null); }}
                                disabled={!activeCategory}
                                className={`w-full py-2.5 text-[10px] md:text-xs font-black tracking-[0.2em] uppercase transition-all rounded-xl border flex items-center justify-center gap-2 ${!activeCategory ? 'bg-slate-50 text-slate-500 border-slate-100 cursor-not-allowed opacity-60' : customJewelry ? 'bg-[#8b5cf6] text-white border-[#8b5cf6] shadow-lg' : 'bg-slate-200 text-slate-600 border-transparent hover:bg-slate-300'}`}
                            >
                                {!activeCategory ? 'Select Category First' : 'Upload Private Asset'}
                            </button>
                        )}
                    </div>
                    <div className="p-3 md:p-4 flex-1 flex flex-col overflow-y-auto min-h-0">
                        {customJewelry ? (
                            <div className="animate-in fade-in zoom-in-95 h-full">
                                <ImageUploadCard
                                    label="Custom Asset"
                                    description="Private asset"
                                    image={customJewelry.base64 ? customJewelry : null}
                                    onImageChange={(img) => setCustomJewelry(img)}
                                    className="md:h-full bg-slate-50"
                                    showCamera={true}
                                    icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>}
                                />
                            </div>
                        ) : activeCategory ? (
                            <div className="grid grid-cols-3 gap-2 animate-in fade-in slide-in-from-bottom-4 duration-700">
                                {filteredJewelry.map(item => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => { setSelectedJewelry(item); setCustomJewelry(null); }}
                                        className={`group p-1 rounded-xl border-2 transition-all duration-300 relative flex flex-col ${selectedJewelry?.id === item.id ? 'border-purple-600 bg-purple-50 shadow-sm' : 'border-slate-100 bg-white hover:bg-slate-50'}`}
                                    >
                                        <div className="aspect-square rounded-lg overflow-hidden mb-1 bg-slate-100 border border-slate-200">
                                            <img src={item.image.previewUrl} className="w-full h-full object-contain p-0.5 group-hover:scale-110 transition-transform duration-500" alt={item.name} />
                                        </div>
                                        <p className="text-[8px] md:text-[9px] font-bold text-slate-800 truncate px-0.5">{item.name}</p>
                                    </button>
                                ))}
                                {filteredJewelry.length === 0 && (
                                    <div className="col-span-2 flex flex-col items-center justify-center opacity-20 py-10">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No {activeCategory?.toLowerCase()}s available</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center animate-pulse">
                                <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-4 border border-slate-200">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                    </svg>
                                </div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Category Above</p>
                            </div>
                        )}
                    </div>
                    <div className="p-4 bg-white border-t border-slate-100 shrink-0 sticky bottom-0 z-10 shadow-[0_-10px_20px_rgba(0,0,0,0.02)] flex flex-col gap-3">
                        {activeCategory && (() => {
                            const tips: Record<string, any> = {
                                [JewelryCategory.NECKLACE]: {
                                    emoji: '📿', photoType: 'Front-facing portrait, neck & chest visible',
                                    dos: ['Face camera directly', 'Neck & collarbone clear', 'Hair tied back', 'Bright even lighting'],
                                    donts: [`Don't wear turtlenecks`, `Don't wear other chains`],
                                },
                                [JewelryCategory.EARRINGS]: {
                                    emoji: '👂', photoType: 'Side profile or front face with ears visible',
                                    dos: ['Ears clearly visible', 'Hair tucked behind ears', 'Good side lighting'],
                                    donts: [`Don't wear existing earrings`, 'Avoid blurry close-ups'],
                                },
                                [JewelryCategory.BRACELET]: {
                                    emoji: '⌚', photoType: 'Hand & wrist photo, palm facing down',
                                    dos: ['Wrist straight & relaxed', 'Plain surface', 'Even lighting'],
                                    donts: [`Don't wear other bracelets`, 'Avoid blurry shots'],
                                },
                                [JewelryCategory.BANGLE]: {
                                    emoji: '🔮', photoType: 'Hand & wrist photo, top-down view',
                                    dos: ['Full wrist area visible', 'Plain surface', 'Bright lighting'],
                                    donts: [`Don't wear existing bangles`, 'Avoid dark backgrounds'],
                                },
                                [JewelryCategory.RINGS]: {
                                    emoji: '💍', photoType: 'Hand flat on plain surface, fingers spread',
                                    dos: ['Fingers spread naturally', 'Palm facing down', 'Remove other rings'],
                                    donts: [`Don't curl fingers`, 'Avoid dark nail polish in shadows'],
                                },
                            };
                            const guide = tips[activeCategory];
                            return (
                                <div className="bg-[#fdfaff] border border-purple-100 rounded-xl p-3 space-y-2 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm">{guide.emoji}</span>
                                        <div>
                                            <p className="text-[8px] font-black text-slate-900 uppercase tracking-tight">
                                                {activeCategory} PHOTO GUIDE
                                            </p>
                                            <p className="text-[7px] text-[var(--brand-primary)] font-bold uppercase tracking-widest">{guide.photoType}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-3 pt-1.5 border-t border-slate-50">
                                        <div>
                                            <p className="text-[6px] font-black text-emerald-600 uppercase tracking-widest mb-0.5">Do</p>
                                            <p className="text-[7px] text-slate-500 font-medium leading-tight">
                                                {guide.dos.map((d: string, i: number) => (
                                                    <span key={i}>{i > 0 && ' • '}{d}</span>
                                                ))}
                                            </p>
                                        </div>
                                        <div className="border-l border-slate-50 pl-3">
                                            <p className="text-[6px] font-black text-red-500 uppercase tracking-widest mb-0.5">Avoid</p>
                                            <p className="text-[7px] text-slate-500 font-medium leading-tight">
                                                {guide.donts.map((d: string, i: number) => (
                                                    <span key={i}>{i > 0 && ' • '}{d}</span>
                                                ))}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                        <button
                            type="button"
                            onClick={handleTryOn}
                            disabled={!personImage || (!selectedJewelry && (!customJewelry || !customJewelry.base64)) || status === ProcessingStatus.PROCESSING}
                            className={`w-full py-2.5 md:py-3 rounded-lg md:rounded-xl font-black text-[10px] md:text-sm uppercase tracking-[0.2em] transition-all duration-500 flex items-center justify-center gap-2 active:scale-[0.98] ${!personImage || (!selectedJewelry && (!customJewelry || !customJewelry.base64)) || status === ProcessingStatus.PROCESSING
                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed opacity-50'
                                : 'bg-gradient-to-r from-[var(--brand-primary)] to-[#7a2cb1] text-white shadow-md'
                                }`}
                        >
                            {status === ProcessingStatus.PROCESSING ? (
                                <div className="animate-spin h-3.5 w-3.5 border-2 border-slate-200/50 border-t-white rounded-full"></div>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                                </svg>
                            )}
                            <span className="text-[9px] md:text-xs">Process Fitting</span>
                        </button>
                    </div>
                </div>

                {/* Step 3: Result Preview */}
                <div className="bg-[#fdfaff] backdrop-blur-xl rounded-[1.5rem] md:rounded-[2rem] border-2 border-purple-200/80 shadow-[0_20px_50px_rgba(86,31,122,0.08)] flex flex-col min-h-[500px] lg:min-h-0 lg:h-full overflow-hidden relative transition-all duration-500 result-stage">
                    {status === ProcessingStatus.IDLE && (
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-1000">
                            <div className="w-24 h-24 bg-white/5 shadow-2xl rounded-[2rem] flex items-center justify-center mb-6 rotate-6 border border-white/10">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <h3 className="text-xl md:text-2xl font-black text-slate-900 mb-2 tracking-tighter">Studio Stage</h3>
                            <p className="text-slate-400 text-[11px] md:text-sm max-w-[200px] leading-relaxed">High-fidelity render results will be projected here.</p>
                        </div>
                    )}

                    {/* Processing State with persistent image fallback */}
                    {status === ProcessingStatus.PROCESSING && (
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center relative overflow-hidden h-full">
                            {resultImage && (
                                <img src={resultImage} alt="Current Result" className="absolute inset-0 w-full h-full object-contain opacity-20 blur-sm scale-95" />
                            )}
                            <div className="relative z-10 flex flex-col items-center">
                                <div className="w-20 h-20 border-[6px] border-slate-100 border-t-[#8b5cf6] rounded-full animate-spin shadow-[0_0_30px_rgba(139,92,246,0.15)] mb-6"></div>
                                <p className="text-slate-900 font-black text-lg md:text-2xl tracking-tight">Syncing Realism</p>
                                <p className="text-[#8b5cf6] text-[10px] md:text-xs font-black uppercase tracking-[0.4em] animate-pulse">Neural Interface Active</p>
                            </div>
                        </div>
                    )}

                    {status === ProcessingStatus.ERROR && (
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-red-50/5">
                            <h3 className="font-black text-slate-900 text-xl md:text-2xl mb-2">Sync Error</h3>
                            <p className="text-red-500 font-bold text-[10px] md:text-sm mb-6 max-w-[200px] bg-red-500/10 px-4 py-3 rounded-xl border border-red-500/20">{error}</p>
                            <button type="button" onClick={() => setStatus(ProcessingStatus.IDLE)} className="px-6 py-3 bg-slate-900 text-white rounded-xl font-black text-[10px] md:text-sm uppercase tracking-widest shadow-xl">Reinitialize</button>
                        </div>
                    )}

                    {status === ProcessingStatus.SUCCESS && resultImage && (
                        <div key={resultKey} className="flex-1 flex flex-col animate-in fade-in zoom-in-105 duration-1000 ease-out h-full overflow-hidden">
                            <div className="flex-1 flex items-center justify-center p-2 overflow-hidden min-h-0 relative group/result">
                                <img src={resultImage} alt="Fitting Result" className="w-full h-full object-contain rounded-3xl shadow-xl border-2 border-slate-100 shadow-slate-200" />
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/result:opacity-100 transition-opacity bg-black/5 rounded-3xl m-2">
                                    <button type="button" onClick={() => setIsFullscreen(true)} className="bg-white hover:bg-slate-50 text-slate-900 p-4 rounded-full border border-slate-200 shadow-2xl transition-all flex items-center gap-2">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>
                                        <span className="text-[10px] md:text-sm font-black uppercase tracking-widest">Maximize</span>
                                    </button>
                                </div>
                            </div>
                            <div className="p-6 bg-white border-t border-slate-100 flex gap-3 shrink-0">
                                <a href={resultImage} download={`jeweltry-fitting-${Date.now()}.png`} className="flex-1 bg-gradient-to-r from-[var(--brand-primary)] to-[#7a2cb1] text-white py-4 rounded-2xl flex items-center justify-center gap-2 font-black text-[10px] md:text-sm tracking-[0.2em] uppercase transition-all shadow-lg group">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                    Download
                                </a>
                                <button type="button" onClick={handleReset} className="aspect-square w-12 bg-white hover:bg-slate-50 text-slate-900 rounded-2xl border border-slate-200 flex items-center justify-center transition-all shadow-xl">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" /></svg>
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Disclaimer popup — shown on first open */}
        {showDisclaimer && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
                <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 animate-in fade-in zoom-in-95 duration-300">
                    <div className="flex items-center gap-3 mb-5">
                        <div className="w-10 h-10 rounded-2xl bg-purple-100 flex items-center justify-center shrink-0">
                            <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-base font-black text-slate-900 uppercase tracking-widest">Disclaimer</h2>
                            <p className="text-[10px] text-slate-400 font-medium">Please read before continuing</p>
                        </div>
                    </div>
                    <ul className="space-y-3 mb-7">
                        {[
                            'AI results are for visual reference only — not exact.',
                            'Color & fit may differ in person.',
                            'Photos are processed temporarily and never stored.',
                            'Visit our store for an accurate fitting.',
                        ].map((pt, i) => (
                            <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0" />
                                {pt}
                            </li>
                        ))}
                    </ul>
                    <button
                        onClick={() => setShowDisclaimer(false)}
                        className="w-full bg-gradient-to-r from-[var(--brand-primary)] to-[#7a2cb1] text-white font-black py-3.5 rounded-2xl text-sm uppercase tracking-widest hover:opacity-90 transition-all"
                    >
                        I Understand
                    </button>
                </div>
            </div>
        )}
        </>
    );
};

export default LandingPage;
