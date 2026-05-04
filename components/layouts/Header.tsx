import React from 'react';
import { Link } from 'react-router-dom';

interface HeaderProps {
    showAdminLink?: boolean;
}

const Header: React.FC<HeaderProps> = ({ showAdminLink = true }) => {
    return (
        <header className="w-full py-4 px-6 mb-2 animate-in fade-in slide-in-from-top-4 duration-1000 shrink-0">
            <div className="max-w-[1600px] mx-auto flex justify-center items-center gap-4">
    {/* Brand Logo Section */}
    <div className="flex items-center">
        <div className="p-2 transition-all duration-500">
            <img
                src="https://ai.loopsintegrated.co/logo/rajalogo.png"
                alt="Raja Jewellers"
                className="h-16 md:h-20 w-auto object-contain"
            />
        </div>
    </div>

                {/* Status / Link Section */}
                <div className="flex items-center gap-4">
                    {showAdminLink && (
                        <Link
                            to="/admin"
                            className="text-[10px] font-black uppercase tracking-widest text-slate-900 hover:text-white transition-all bg-white border border-slate-200 hover:bg-[#561f7a] hover:border-[#561f7a] px-5 py-2.5 rounded-xl shadow-sm active:scale-95"
                        >
                            Log Portal
                        </Link>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;
