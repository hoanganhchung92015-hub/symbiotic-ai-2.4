import React, { useState, useEffect } from 'react';
import Auth from './components/Auth';
import Solver from './components/Solver';
import History from './components/History';
import { User, HistoryItem, AppView, Subject } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<AppView>(AppView.AUTH);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // Subject state
  const [selectedSubject, setSelectedSubject] = useState<Subject>('MATH');

  // 1. Load User on Mount
  useEffect(() => {
    const savedUser = localStorage.getItem('math12_user');
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setCurrentView(AppView.DASHBOARD);
      loadHistoryForUser(parsedUser.fullName);
    }
  }, []);

  const loadHistoryForUser = (username: string) => {
    const key = `math12_history_${username}`;
    const savedHistory = localStorage.getItem(key);
    if (savedHistory) {
        try {
            setHistory(JSON.parse(savedHistory));
        } catch (e) {
            console.error("Error parsing history", e);
            setHistory([]);
        }
    } else {
        setHistory([]);
    }
  };

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    localStorage.setItem('math12_user', JSON.stringify(loggedInUser));
    setCurrentView(AppView.DASHBOARD);
    loadHistoryForUser(loggedInUser.fullName);
  };

  const updatePoints = (points: number, historyItem: HistoryItem) => {
    if (!user) return;
    
    // 1. Update User Points (Logic kept for data consistency, but not displayed)
    const updatedUser = { ...user, points: user.points + points };
    if (updatedUser.points >= 50 && !updatedUser.badges.includes('Chăm Chỉ')) {
        updatedUser.badges.push('Chăm Chỉ');
    }
    setUser(updatedUser);
    localStorage.setItem('math12_user', JSON.stringify(updatedUser));
    
    // 2. Update and Persist History
    const newHistory = [...history, historyItem];
    setHistory(newHistory);
    localStorage.setItem(`math12_history_${user.fullName}`, JSON.stringify(newHistory));
  };

  const startSolver = (subject: Subject) => {
    setSelectedSubject(subject);
    setCurrentView(AppView.SOLVER);
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return "Chào buổi sáng ☀️";
    if (hours < 18) return "Chào buổi chiều 🌤️";
    return "Chào buổi tối 🌙";
  };

  if (currentView === AppView.AUTH) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md shadow-sm border-b border-gray-100 transition-all">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚡</span>
            <h1 className="text-lg font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                AI Cộng Sinh
            </h1>
          </div>
          <button 
             type="button"
             onClick={() => {
                // Immediate logout logic without reload to prevent UI glitch
                localStorage.removeItem('math12_user');
                setUser(null);
                setHistory([]);
                setCurrentView(AppView.AUTH);
             }}
             className="group flex items-center justify-center w-10 h-10 rounded-xl bg-white hover:bg-red-50 text-gray-400 hover:text-red-600 border border-gray-100 hover:border-red-200 transition-all shadow-sm hover:shadow-md active:scale-95"
             title="Đăng xuất"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto px-4 py-6">
        
        {/* DASHBOARD VIEW */}
        {user && currentView === AppView.DASHBOARD && (
             <div className="animate-fade-in-up">
                {/* Greeting Section */}
                <div className="mb-6">
                    <p className="text-gray-500 text-xs font-bold uppercase tracking-widest opacity-80">
                        {new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </p>
                    <h1 className="text-3xl font-black text-gray-800 mt-1 leading-tight">
                        {getGreeting()}, <br/>
                        <span className="text-indigo-600">{user.fullName.split(' ').pop()}</span>
                    </h1>
                </div>

                {/* Gamification Card Removed as requested */}

                {/* Quick Actions Title */}
                <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <span>🚀</span> Bắt đầu học tập
                </h3>

                {/* Subject Cards Grid */}
                <div className="grid grid-cols-2 gap-4 mb-8">
                    <button 
                        onClick={() => startSolver('MATH')}
                        className="bg-white p-5 rounded-2xl shadow-sm border border-indigo-50 hover:shadow-lg hover:border-indigo-200 transition-all group text-left relative overflow-hidden active:scale-95"
                    >
                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-bl-full -mr-6 -mt-6 z-0 transition-transform group-hover:scale-110"></div>
                        <span className="text-4xl mb-3 block relative z-10 filter drop-shadow-sm">📐</span>
                        <h3 className="font-bold text-gray-800 relative z-10 group-hover:text-indigo-600 transition-colors text-lg">Toán</h3>
                        <p className="text-[10px] font-semibold text-gray-400 mt-1 relative z-10 uppercase tracking-wide">Giải tích & Hình học</p>
                    </button>

                    <button 
                        onClick={() => startSolver('CIVIC')}
                        className="bg-white p-5 rounded-2xl shadow-sm border border-orange-50 hover:shadow-lg hover:border-orange-200 transition-all group text-left relative overflow-hidden active:scale-95"
                    >
                         <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-orange-50 to-red-50 rounded-bl-full -mr-6 -mt-6 z-0 transition-transform group-hover:scale-110"></div>
                        <span className="text-4xl mb-3 block relative z-10 filter drop-shadow-sm">⚖️</span>
                        <h3 className="font-bold text-gray-800 relative z-10 group-hover:text-orange-600 transition-colors text-lg">GDKTPL</h3>
                        <p className="text-[10px] font-semibold text-gray-400 mt-1 relative z-10 uppercase tracking-wide">Pháp luật & Đời sống</p>
                    </button>
                </div>

                {/* Recent Activity Section */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2">
                            <span>🕒</span> Hoạt động gần đây
                        </h3>
                        <button onClick={() => setCurrentView(AppView.HISTORY)} className="text-xs text-indigo-600 font-bold hover:underline bg-indigo-50 px-2 py-1 rounded-lg">
                            Xem tất cả
                        </button>
                    </div>
                    
                    {history.length === 0 ? (
                        <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                            <span className="text-3xl block mb-2 opacity-50">🌱</span>
                            <p className="text-sm text-gray-500 font-medium">Chưa có hoạt động nào.</p>
                            <p className="text-xs text-gray-400 mt-1">Hãy chụp bài tập đầu tiên để tích điểm!</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {history.slice(-2).reverse().map((item) => (
                                <div 
                                    key={item.id} 
                                    className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-gray-100 group"
                                    onClick={() => setCurrentView(AppView.HISTORY)} // Could navigate to detail
                                > 
                                    <div className="w-12 h-12 rounded-xl bg-gray-100 overflow-hidden flex-shrink-0 border border-gray-200 shadow-sm group-hover:shadow-md transition-shadow">
                                        <img src={item.imageUri} className="w-full h-full object-cover" alt="thumbnail" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-center">
                                            <p className="text-sm font-bold text-gray-800 truncate">
                                                {item.subject === 'MATH' ? 'Bài tập Toán' : 'Tình huống GDKTPL'}
                                            </p>
                                            <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                                                {new Date(item.timestamp).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}
                                            </span>
                                        </div>
                                        <p className="text-xs text-gray-500 truncate mt-0.5">
                                            {item.questionSnippet}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer Quote */}
                <div className="mt-8 text-center opacity-60">
                     <p className="text-xs text-gray-500 italic">"Học tập là hạt giống của kiến thức, kiến thức là hạt giống của hạnh phúc."</p>
                </div>
             </div>
        )}

        {/* SOLVER VIEW */}
        {currentView === AppView.SOLVER && (
            <Solver 
                subject={selectedSubject} 
                onAnalysisComplete={updatePoints}
                onBack={() => setCurrentView(AppView.DASHBOARD)}
            />
        )}

        {/* HISTORY VIEW */}
        {currentView === AppView.HISTORY && (
            <div>
                 <button onClick={() => setCurrentView(AppView.DASHBOARD)} className="mb-4 flex items-center text-gray-500 hover:text-indigo-600 font-medium text-sm transition-colors">
                    <span className="mr-1">⬅</span> Quay lại Dashboard
                </button>
                <History history={history} />
            </div>
        )}
      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-gray-200 px-6 py-3 flex justify-around items-center max-w-md mx-auto z-40 shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)]">
        <button 
            onClick={() => {
                setCurrentView(AppView.DASHBOARD);
            }}
            className={`flex flex-col items-center space-y-1 transition-all duration-300 ${currentView === AppView.DASHBOARD ? 'text-indigo-600 scale-110' : 'text-gray-400 hover:text-gray-600'}`}
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill={currentView === AppView.DASHBOARD ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span className="text-[10px] font-bold">Trang chủ</span>
        </button>
         
         <div className="relative -top-6">
             <button 
                onClick={() => {
                    setCurrentView(AppView.DASHBOARD);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="bg-indigo-600 text-white rounded-full p-4 shadow-xl border-4 border-white transform transition active:scale-95 hover:bg-indigo-700 hover:shadow-2xl"
            >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
            </button>
         </div>

         <button 
            onClick={() => setCurrentView(AppView.HISTORY)}
            className={`flex flex-col items-center space-y-1 transition-all duration-300 ${currentView === AppView.HISTORY ? 'text-indigo-600 scale-110' : 'text-gray-400 hover:text-gray-600'}`}
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill={currentView === AppView.HISTORY ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-[10px] font-bold">Lịch sử</span>
        </button>
      </nav>
    </div>
  );
};

export default App;