import React from 'react';
import { User } from '../types';

interface GamificationProps {
  user: User;
}

// Helper to determine tier and styles
const getTierInfo = (count: number) => {
    if (count >= 100) return { 
        name: 'Diamond', 
        gradient: ['#E0F7FA', '#00BCD4', '#006064', '#B2EBF2'], 
        textColor: '#006064',
        ribbonColor: '#B71C1C' 
    };
    if (count >= 50) return { 
        name: 'Platinum', 
        gradient: ['#FAFAFA', '#CFD8DC', '#455A64', '#ECEFF1'], 
        textColor: '#37474F',
        ribbonColor: '#B71C1C' 
    };
    if (count >= 10) return { 
        name: 'Gold', 
        gradient: ['#FFF8E1', '#FFD54F', '#FF6F00', '#FFECB3'], 
        textColor: '#BF360C',
        ribbonColor: '#B71C1C' 
    };
    if (count >= 5) return { 
        name: 'Silver', 
        gradient: ['#F5F5F5', '#E0E0E0', '#616161', '#FAFAFA'], 
        textColor: '#424242',
        ribbonColor: '#B71C1C' 
    };
    return { 
        name: 'Member', 
        gradient: ['#FFF3E0', '#FFB74D', '#E65100', '#FFE0B2'], // Bronze tone
        textColor: '#BF360C',
        ribbonColor: '#B71C1C' 
    };
};

const Medal = ({ tier }: { tier: ReturnType<typeof getTierInfo> }) => {
    const idSuffix = React.useId();
    const gradId = `medalGrad-${idSuffix}`;
    const rimGradId = `rimGrad-${idSuffix}`;
    
    return (
        // SIZE REDUCED: w-10 h-12 (Previously w-20 h-24)
        <div className="w-10 h-12 flex-shrink-0 relative drop-shadow-md transform hover:scale-110 transition-transform duration-500">
             <svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                <defs>
                    {/* Main Metallic Surface Gradient */}
                    <radialGradient id={gradId} cx="0.3" cy="0.3" r="0.8">
                        <stop offset="0%" stopColor={tier.gradient[0]} /> {/* Highlight */}
                        <stop offset="40%" stopColor={tier.gradient[1]} /> {/* Midtone */}
                        <stop offset="90%" stopColor={tier.gradient[2]} /> {/* Shadow */}
                        <stop offset="100%" stopColor={tier.gradient[2]} />
                    </radialGradient>
                    
                     {/* Rim/Gear Gradient - darker variant */}
                    <linearGradient id={rimGradId} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor={tier.gradient[0]} />
                        <stop offset="50%" stopColor={tier.gradient[2]} />
                        <stop offset="100%" stopColor={tier.gradient[1]} />
                    </linearGradient>

                    {/* Filter for Embossed Text - Adjusted for smaller text */}
                    <filter id={`emboss-${idSuffix}`}>
                        <feGaussianBlur in="SourceAlpha" stdDeviation="0.3" result="blur"/>
                        <feOffset in="blur" dx="0.3" dy="0.3" result="shadow"/>
                        <feSpecularLighting in="blur" surfaceScale="1" specularConstant="0.8" specularExponent="15" lightingColor="#white" result="spec">
                            <fePointLight x="-500" y="-1000" z="200"/>
                        </feSpecularLighting>
                        <feComposite in="spec" in2="SourceAlpha" operator="in" result="specOut"/>
                        <feComposite in="SourceGraphic" in2="shadow" operator="over" result="final"/>
                    </filter>
                </defs>

                {/* 1. Ribbon (Back Layer) */}
                <g transform="translate(50, 50)">
                    {/* Left Ribbon Tail */}
                    <path d="M -15 25 L -25 55 L -15 50 L -5 55 L 0 25 Z" fill={tier.ribbonColor} stroke="#5c0000" strokeWidth="0.5" />
                    {/* Right Ribbon Tail */}
                    <path d="M 15 25 L 25 55 L 15 50 L 5 55 L 0 25 Z" fill={tier.ribbonColor} stroke="#5c0000" strokeWidth="0.5" />
                     {/* Triangle Connector */}
                    <path d="M -15 25 L 15 25 L 0 45 Z" fill={tier.ribbonColor} opacity="0.8" />
                </g>

                {/* 2. Medal Body (Gear/Sawtooth Edge) */}
                <g transform="translate(50, 45)">
                    {/* Outer Gear Ring */}
                    <circle cx="0" cy="0" r="32" fill={tier.gradient[1]} stroke={`url(#${rimGradId})`} strokeWidth="4" strokeDasharray="3 1" />
                    
                    {/* Main Face */}
                    <circle cx="0" cy="0" r="28" fill={`url(#${gradId})`} stroke={tier.gradient[3]} strokeWidth="1" />
                    
                    {/* 3. Laurel Wreath (Closed loop of leaves) */}
                    <circle cx="0" cy="0" r="23" fill="none" stroke="#FFF9C4" strokeWidth="2" strokeDasharray="1 3" strokeOpacity="0.6" />
                    
                    {/* 4. Embossed Text - Thinner stroke, Title Case, No Letter Spacing */}
                    <text 
                        x="0" 
                        y="5" 
                        textAnchor="middle" 
                        fontFamily="Arial, sans-serif" 
                        fontWeight="600" 
                        fontSize="9" 
                        fill={tier.textColor}
                        filter={`url(#emboss-${idSuffix})`}
                    >
                        {tier.name}
                    </text>
                    
                     {/* Shine/Gloss Effect */}
                     <path d="M -20 -20 Q 0 -10 20 -20 Q 10 0 15 20 Q 0 10 -20 20 Q -10 0 -20 -20" fill="white" opacity="0.15" />
                </g>
             </svg>
        </div>
    )
}

const Gamification: React.FC<GamificationProps> = ({ user }) => {
  const tier = getTierInfo(user.loginCount || 1);

  return (
    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden mb-6 transition-all hover:shadow-2xl">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
      <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-24 h-24 bg-white opacity-10 rounded-full blur-2xl"></div>

      {/* Header Section */}
      <div className="flex items-center relative z-10 gap-4">
          
        {/* USER AVATAR */}
        <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-3xl border border-white/30 shadow-inner flex-shrink-0">
            🧑‍🎓
        </div>

        {/* USER INFO & MEDAL */}
        <div className="flex items-center gap-3">
            <div>
                <h2 className="text-xl font-bold truncate max-w-[150px]">{user.fullName}</h2>
                <div className="flex items-center space-x-2 text-indigo-100 text-xs mt-1">
                    <span className="bg-white/20 px-2 py-0.5 rounded font-semibold border border-white/10">
                    {user.className}
                    </span>
                </div>
            </div>

            {/* THE MEDAL - Placed next to name */}
            <Medal tier={tier} />
        </div>
      </div>
    </div>
  );
};

export default Gamification;