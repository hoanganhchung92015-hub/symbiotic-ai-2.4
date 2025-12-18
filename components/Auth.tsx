import React, { useState } from 'react';
import { User } from '../types';

interface AuthProps {
  onLogin: (user: User) => void;
}

// Logo Component: True 3D Atomic Symbiosis Design
const SymbioticLogo = () => (
  <div className="relative w-64 h-64 mx-auto mb-2 group cursor-pointer perspective-1000 flex items-center justify-center">
    {/* Ambient Light/Glow Background */}
    <div className="absolute w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl animate-pulse"></div>
    
    {/* SVG Layer */}
    <svg 
      className="w-full h-full drop-shadow-2xl transform transition-transform duration-700 group-hover:scale-105" 
      viewBox="0 0 200 200" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* 3D Core Gradient - Enhanced for Spherical Look */}
        <radialGradient id="grad_core_3d" cx="0.3" cy="0.3" r="0.65">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" /> {/* Specular Highlight */}
          <stop offset="25%" stopColor="#818CF8" />
          <stop offset="85%" stopColor="#312E81" /> {/* Deep Shadow */}
          <stop offset="100%" stopColor="#1E1B4B" />
        </radialGradient>

        {/* Satellite Gradients */}
        <radialGradient id="grad_sat_1" cx="0.3" cy="0.3" r="0.8"><stop offset="0%" stopColor="#FFF" /><stop offset="100%" stopColor="#4F46E5" /></radialGradient>
        <radialGradient id="grad_sat_2" cx="0.3" cy="0.3" r="0.8"><stop offset="0%" stopColor="#FFF" /><stop offset="100%" stopColor="#EA580C" /></radialGradient>
        <radialGradient id="grad_sat_3" cx="0.3" cy="0.3" r="0.8"><stop offset="0%" stopColor="#FFF" /><stop offset="100%" stopColor="#0891B2" /></radialGradient>

        {/* Path Definitions */}
        
        {/* 1. Orbit Paths for Satellites */}
        <path id="orbitPathFull" d="M -85 0 A 85 26 0 1 1 85 0 A 85 26 0 1 1 -85 0" />
        <path id="orbitArcBack" d="M -85 0 A 85 26 0 0 1 85 0" /> 
        <path id="orbitArcFront" d="M 85 0 A 85 26 0 0 1 -85 0" />

        <filter id="glow-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* --- LAYER 1: BACK ORBITS (Behind the core) --- */}
      <g transform="translate(100, 100)" opacity="0.6">
         <use href="#orbitArcBack" stroke="#4F46E5" strokeWidth="3" transform="rotate(0)" />
         <use href="#orbitArcBack" stroke="#EA580C" strokeWidth="3" transform="rotate(60)" />
         <use href="#orbitArcBack" stroke="#0891B2" strokeWidth="3" transform="rotate(120)" />
      </g>

      {/* --- LAYER 2: CENTRAL CORE (The Sphere) --- */}
      <g>
        {/* Main Sphere Body - Smooth 3D Surface */}
        <circle cx="100" cy="100" r="32" fill="url(#grad_core_3d)" filter="url(#glow-soft)">
            {/* Subtle Breathing effect to keep it alive */}
            <animate attributeName="r" values="32;33;32" dur="4s" repeatCount="indefinite" />
        </circle>
      </g>

      {/* --- LAYER 3: FRONT ORBITS (Hugging the core) --- */}
      <g transform="translate(100, 100)" opacity="0.9">
         <use href="#orbitArcFront" stroke="#6366F1" strokeWidth="3" transform="rotate(0)" />
         <use href="#orbitArcFront" stroke="#FB923C" strokeWidth="3" transform="rotate(60)" />
         <use href="#orbitArcFront" stroke="#22D3EE" strokeWidth="3" transform="rotate(120)" />
      </g>

      {/* --- LAYER 4: SATELLITES (Moving on full paths) --- */}
      <g transform="translate(100, 100)">
        {/* Sat 1 */}
        <g transform="rotate(0)">
            <circle r="6" fill="url(#grad_sat_1)" filter="url(#glow-soft)">
                <animateMotion dur="6s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="linear">
                    <mpath href="#orbitPathFull" />
                </animateMotion>
            </circle>
        </g>
        {/* Sat 2 */}
        <g transform="rotate(60)">
            <circle r="6" fill="url(#grad_sat_2)" filter="url(#glow-soft)">
                <animateMotion dur="7s" repeatCount="indefinite" rotate="auto" begin="1s">
                    <mpath href="#orbitPathFull" />
                </animateMotion>
            </circle>
        </g>
        {/* Sat 3 */}
        <g transform="rotate(120)">
            <circle r="6" fill="url(#grad_sat_3)" filter="url(#glow-soft)">
                <animateMotion dur="8s" repeatCount="indefinite" rotate="auto" begin="2s">
                    <mpath href="#orbitPathFull" />
                </animateMotion>
            </circle>
        </g>
      </g>
    </svg>
    
    {/* --- LAYER 5: TEXT (Outermost) --- */}
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-50">
        <span className="text-[11px] font-black text-indigo-950 tracking-[0.2em] mt-24 drop-shadow-md bg-white/30 backdrop-blur-[2px] px-2 py-0.5 rounded-full border border-white/40 animate-pulse">
            SYMBIOSIS
        </span>
    </div>
  </div>
);

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim() || !className.trim()) return;

    // Simulate persistent user stats for counting logins
    const statsKey = `math12_stats_${username}`;
    let userStats = { loginCount: 0 };
    
    try {
        const savedStats = localStorage.getItem(statsKey);
        if (savedStats) {
            userStats = JSON.parse(savedStats);
        }
    } catch (e) {
        console.error("Error reading stats", e);
    }

    // Increment login count
    userStats.loginCount += 1;
    localStorage.setItem(statsKey, JSON.stringify(userStats));

    const newUser: User = {
      fullName: name,
      className: className,
      points: 0,
      badges: [],
      loginCount: userStats.loginCount
    };
    
    localStorage.setItem('math12_user', JSON.stringify(newUser));
    onLogin(newUser);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-900 via-indigo-600 to-blue-500 p-4 relative overflow-hidden">
      {/* Abstract Background Shapes */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500 opacity-10 rounded-full blur-3xl translate-x-1/3 translate-y-1/3"></div>

      <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 w-full max-w-md relative z-10 border border-white/20">
        <div className="text-center mb-8">
          <SymbioticLogo />
          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 to-purple-600 mb-2 tracking-tight">Symbiotic AI</h1>
          <p className="text-gray-500 font-medium text-xs tracking-wide whitespace-nowrap">HỆ THỐNG CỘNG SINH HỖ TRỢ ÔN THI THPT</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 ml-1">Tên đăng nhập</label>
            <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 text-xs">👤</span>
                <input
                  type="text"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all font-normal text-[11px] text-gray-700 placeholder:text-gray-400"
                  placeholder="SĐT hoặc Email (không dấu, không cách)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
            </div>
          </div>

          <div>
             <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 ml-1">Họ và Tên</label>
             <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 text-xs">📝</span>
                <input
                  type="text"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all font-normal text-[11px] text-gray-700 placeholder:text-gray-400"
                  placeholder="Nguyễn Văn A"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
            </div>
          </div>

          <div>
             <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 ml-1">Lớp</label>
             <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 text-xs">🎓</span>
                <input
                  type="text"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all font-normal text-[11px] text-gray-700 placeholder:text-gray-400"
                  placeholder="Nhập lớp (VD: 12A1)"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                />
             </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-3.5 rounded-xl transition-all transform active:scale-95 shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 mt-4"
          >
            <span>Bắt Đầu Học Ngay</span>
            <span className="text-lg">🚀</span>
          </button>
        </form>
        
        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
             <p className="text-[11px] text-gray-400 font-semibold mb-1">Dự án nghiên cứu KHKT 2025</p>
             <p className="text-[11px] text-indigo-400 font-bold tracking-widest uppercase">Phát triển bởi Nhóm AI THPT Mai Sơn</p>
        </div>
      </div>
    </div>
  );
};

export default Auth;