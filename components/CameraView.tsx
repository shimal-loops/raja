import React, { useRef, useEffect, useState } from 'react';
import { JewelryCategory } from '../types';

interface CameraViewProps {
    onCapture: (imageData: string) => void;
    onClose: () => void;
    category?: JewelryCategory | string;
}

const CameraView: React.FC<CameraViewProps> = ({ onCapture, onClose, category }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [isStreaming, setIsStreaming] = useState(false);

    useEffect(() => {
        let stream: MediaStream | null = null;

        const startCamera = async () => {
            try {
                // Use standard 720p for maximum compatibility across mobile devices
                stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: 'user',
                        width: { ideal: 1280 },
                        height: { ideal: 720 }
                    },
                    audio: false
                });

                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    // Force play in case autoPlay doesn't trigger
                    videoRef.current.play().catch(e => console.warn("Auto-play failed", e));
                }
            } catch (err: any) {
                console.error("Camera access error:", err);
                setError(err.message || "Failed to access camera. Please check permissions.");
            }
        };

        startCamera();

        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const handleVideoReady = () => {
        console.log("Video is ready to stream");
        setIsStreaming(true);
    };

    const handleCapture = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            const context = canvas.getContext('2d');

            const w = video.videoWidth;
            const h = video.videoHeight;

            if (context && w > 0 && h > 0) {
                const targetRatio = 3 / 4;
                let captureWidth = w;
                let captureHeight = w / targetRatio;

                if (captureHeight > h) {
                    captureHeight = h;
                    captureWidth = h * targetRatio;
                }

                const offsetX = (w - captureWidth) / 2;
                const offsetY = (h - captureHeight) / 2;

                canvas.width = captureWidth;
                canvas.height = captureHeight;

                context.translate(canvas.width, 0);
                context.scale(-1, 1);
                context.drawImage(
                    video,
                    offsetX, offsetY, captureWidth, captureHeight,
                    0, 0, captureWidth, captureHeight
                );

                const imageData = canvas.toDataURL('image/png');
                onCapture(imageData);
            }
        }
    };

    const renderGuideline = () => {
        const isHand = category === JewelryCategory.RINGS;
        const isEar = category === JewelryCategory.EARRINGS;
        
        if (isHand) {
            return (
                <svg viewBox="0 0 400 600" className="w-full h-full text-white/40 fill-none stroke-current stroke-[2px] opacity-60 drop-shadow-2xl">
                    <path d="M200,550 C200,550 150,500 150,400 C150,300 100,280 100,200 C100,120 130,50 160,50 C180,50 190,100 190,150 L190,250 M210,250 L210,150 C210,100 220,50 240,50 C270,50 300,120 300,200 C300,280 250,300 250,400 C250,500 200,550 200,550" />
                    <circle cx="200" cy="300" r="40" strokeDasharray="10 5" />
                    <text x="200" y="580" textAnchor="middle" fill="currentColor" className="text-[12px] font-bold uppercase tracking-widest">Place hand here</text>
                </svg>
            );
        }

        if (isEar) {
            return (
                <svg viewBox="0 0 400 600" className="w-full h-full text-white/40 fill-none stroke-current stroke-[2px] opacity-60 drop-shadow-2xl">
                    <path d="M200,100 C100,100 50,200 50,300 C50,450 150,550 200,550 C250,550 350,450 350,300 C350,200 300,100 200,100 Z" />
                    <circle cx="200" cy="350" r="30" strokeDasharray="10 5" />
                    <text x="200" y="580" textAnchor="middle" fill="currentColor" className="text-[12px] font-bold uppercase tracking-widest">Center your ear</text>
                </svg>
            );
        }

        return (
            <svg viewBox="0 0 400 600" className="w-full h-full text-white/40 fill-none stroke-current stroke-[2px] opacity-60 drop-shadow-2xl">
                <ellipse cx="200" cy="220" rx="90" ry="120" strokeDasharray="15 10" />
                <path d="M140,320 C140,320 140,400 120,450 C100,500 50,520 50,520 L350,520 C350,520 300,500 280,450 C260,400 260,320 260,320" strokeDasharray="10 5" />
                <text x="200" y="570" textAnchor="middle" fill="currentColor" className="text-[14px] font-black uppercase tracking-[0.4em]">Align face & neck</text>
            </svg>
        );
    };

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={onClose}
            >
                {/* Modal card — stop clicks from closing */}
                <div
                    className="relative w-full max-w-sm rounded-[2rem] overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.5)] border border-white/10 flex flex-col"
                    style={{ aspectRatio: '3/4', maxHeight: '85vh' }}
                    onClick={e => e.stopPropagation()}
                >
                    {/* Live video feed */}
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        onLoadedData={handleVideoReady}
                        onCanPlay={handleVideoReady}
                        onPlaying={handleVideoReady}
                        className="absolute inset-0 w-full h-full object-cover"
                        style={{ transform: 'scaleX(-1)' }}
                    />

                    {/* Guideline overlay */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-6 py-16">
                        <div className="w-full h-full flex items-center justify-center">
                            {renderGuideline()}
                        </div>
                    </div>

                    {/* Header bar */}
                    <div className="relative z-10 w-full px-5 pt-5 pb-3 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent">
                        <div>
                            <h3 className="text-[10px] font-black text-white uppercase tracking-[0.3em]">Studio Lens</h3>
                            <p className="text-[9px] text-white/60 font-bold uppercase tracking-widest">{category || 'Portrait Asset'}</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="text-white bg-white/15 hover:bg-white/25 p-2.5 rounded-full backdrop-blur-md transition-all border border-white/20 shadow-lg"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Shutter bar */}
                    <div className="relative z-10 mt-auto w-full px-6 pb-7 pt-4 flex flex-col items-center bg-gradient-to-t from-black/75 to-transparent">
                        <button
                            onClick={handleCapture}
                            disabled={!isStreaming}
                            className={`group relative w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.35)] transition-all active:scale-95 ${!isStreaming ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                            <div className="absolute inset-[-4px] border-2 border-white/30 rounded-full animate-ping opacity-40 group-active:animate-none" />
                            <div className="w-12 h-12 rounded-full bg-[#8b5cf6] flex items-center justify-center shadow-inner border-2 border-white/10">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                </svg>
                            </div>
                        </button>
                        <p className="mt-3 text-[8px] font-black text-white/70 uppercase tracking-[0.4em]">Tap to capture</p>
                    </div>

                    {/* Loading state */}
                    {!isStreaming && !error && (
                        <div className="absolute inset-0 z-20 bg-black/90 flex flex-col items-center justify-center rounded-[2rem]">
                            <div className="w-10 h-10 border-4 border-white/10 border-t-[#8b5cf6] rounded-full animate-spin mb-3" />
                            <p className="text-[9px] text-white font-black uppercase tracking-[0.3em] animate-pulse">Initializing</p>
                        </div>
                    )}

                    {/* Error state */}
                    {error && (
                        <div className="absolute inset-0 z-20 bg-black/95 flex flex-col items-center justify-center p-8 text-center rounded-[2rem]">
                            <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
                                <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                                </svg>
                            </div>
                            <p className="text-red-400 font-bold text-xs mb-6 max-w-[200px] leading-relaxed">{error}</p>
                            <button onClick={onClose} className="px-6 py-2.5 bg-white text-black rounded-xl font-black text-[9px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">
                                Close
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <canvas ref={canvasRef} className="hidden" />
        </>
    );

};

export default CameraView;
