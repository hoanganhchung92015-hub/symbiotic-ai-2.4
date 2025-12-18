
// --- Dán hàm này ở ngoài cùng file Component ---
const getLoadingMessage = (subject: string, seconds: number): string => {
    if (seconds <= 2) return "🔍 Đang quét hình ảnh và nhận diện dữ liệu...";
    
    const messages: any = {
        "Toán học": { 3: "🔢 Đang phân tích phương trình...", 5: "🧠 Đang tìm lời giải...", 7: "📊 Đang vẽ sơ đồ..." },
        "GDKTPL": { 3: "⚖️ Đang tra cứu luật...", 5: "📖 Đang phân tích tình huống...", 7: "💡 Đang tóm tắt quy định..." },
        "Default": { 3: "🧠 Đang phân tích...", 5: "💡 Đang soạn lời giải...", 7: "✨ Đang hoàn thiện..." }
    };

    const sub = messages[subject] || messages["Default"];
    if (seconds <= 4) return sub[3];
    if (seconds <= 6) return sub[5];
    if (seconds <= 8) return sub[7];
    return "🚀 Sắp xong rồi, đợi một chút...";
};

import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import mermaid from 'mermaid';
import { analyzeMathImage, generateFollowUpResponse } from '../services/gemini';
import { fileToBase64, playGoogleTranslateTTS, stopAudio, startSpeechRecognition } from '../services/utils';
import { HistoryItem, AnalysisResult, Subject, ChatMessage } from '../types';

// Initialize Mermaid with Optimized Settings - Moved inside component to ensure consistency or init once
const initMermaid = () => {
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    securityLevel: 'loose',
    fontFamily: 'Inter, sans-serif',
    flowchart: {
      curve: 'monotoneX',
      nodeSpacing: 40,
      rankSpacing: 40,
      padding: 15,
      htmlLabels: true,
      useMaxWidth: true,
    },
    themeVariables: {
      primaryColor: '#e0e7ff',
      primaryTextColor: '#1e1b4b',
      primaryBorderColor: '#6366f1',
      lineColor: '#94a3b8',
      secondaryColor: '#fff7ed',
      tertiaryColor: '#f0fdf4',
      mainBkg: '#ffffff',
      nodeBorder: '#c7d2fe',
      clusterBkg: '#f9fafb',
      edgeLabelBackground: '#ffffff',
      fontSize: '13px',
    },
  });
};

// Call init immediately
initMermaid();

interface SolverProps {
  subject: Subject;
  onAnalysisComplete: (pointsToAdd: number, historyItem: HistoryItem) => void;
  onBack: () => void;
}

// --- MATH HELPER ---
const preprocessMath = (content: string): string => {
    if (!content) return "";
    let processed = content.replace(/\\\[(.*?)\\\]/gs, '$$$1$$');
    processed = processed.replace(/\\\((.*?)\\\)/gs, '$$$1$$');
    processed = processed.replace(/(?<!\$|\\)(\\(frac|sqrt|int|sum|lim|vec|hat)\s*\{.*?\})/g, '$$$1$$');
    return processed;
};

// --- HELPER: SAFE JSON PARSER ---
const safeJsonParse = (str: string) => {
    if (!str) return null;
    try {
        // Loại bỏ các ký tự điều khiển không hợp lệ trước khi parse
        const cleanStr = str.replace(/[\u0000-\u001F\u007F-\u009F]/g, "");
        return JSON.parse(cleanStr);
    } catch (e) {
        // ... giữ lại phần catch cũ của bạn
        return null;
    }
};


// --- MERMAID CHART COMPONENT ---
const MermaidChart = ({ code }: { code: string }) => {
  const [svgContent, setSvgContent] = useState<string>('');
  const [error, setError] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    const renderChart = async () => {
      // Basic validation
      if (!code || code.trim().length < 10) {
           setSvgContent(''); // No valid graph to render
           return;
      }
      
      const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
      setError(false);
      
      try {
        // Do NOT call mermaid.reset() as it clears theme config.
        // Re-init just in case to ensure config is applied
        // initMermaid(); 
        
        let cleanCode = code.trim();
        // Ensure standard direction
        if (!cleanCode.startsWith('graph') && !cleanCode.startsWith('flowchart')) {
             cleanCode = `graph TD\n${cleanCode}`;
        }

        const { svg } = await mermaid.render(id, cleanCode);
        if (isMounted) {
            setSvgContent(svg);
            setError(false);
        }
      } catch (e) {
        console.error("Mermaid Render Failed:", e);
        if (isMounted) {
            setError(true);
            // Fallback: Try to render a simple error node
            try {
                 const errorId = `err-${Math.random().toString(36).substr(2, 9)}`;
                 const { svg: errorSvg } = await mermaid.render(errorId, 
                    `graph TD; Error["⚠️ Sơ đồ lỗi\n(Không thể hiển thị)"]:::err; classDef err fill:#fee,stroke:#f00,color:#f00;`
                 );
                 setSvgContent(errorSvg);
            } catch(err2) {
                 setSvgContent('');
            }
        }
      }
    };

    renderChart();
    return () => { isMounted = false; };
  }, [code]);

  return (
    <div className="mermaid-container w-full flex justify-center bg-white rounded-xl overflow-x-auto min-h-[120px] p-4 transition-all" ref={containerRef}>
       {svgContent ? (
           <div 
             dangerouslySetInnerHTML={{ __html: svgContent }} 
             className="w-full flex justify-center mermaid-svg-wrapper"
             style={{ minWidth: '100%', display: 'flex', justifyContent: 'center' }} 
           />
       ) : (
           <div className="flex flex-col items-center justify-center w-full py-4 text-gray-400">
               {error ? (
                   <span className="text-red-400 text-xs">Lỗi hiển thị sơ đồ.</span>
               ) : (
                   code && code.length > 10 ? (
                       <div className="animate-pulse flex space-x-2">
                            <div className="h-2 w-2 bg-indigo-200 rounded-full"></div>
                            <div className="h-2 w-2 bg-indigo-200 rounded-full"></div>
                            <div className="h-2 w-2 bg-indigo-200 rounded-full"></div>
                       </div>
                   ) : (
                       <span className="text-xs italic">Không có dữ liệu sơ đồ</span>
                   )
               )}
           </div>
       )}
    </div>
  );
};

// --- MATH KEYBOARD COMPONENT ---
const MATH_SYMBOLS = [
  { label: 'x²', value: '^{2}', desc: 'Bình phương' },
  { label: 'xⁿ', value: '^{}', desc: 'Số mũ' },
  { label: '√', value: '\\sqrt{}', desc: 'Căn bậc 2' },
  { label: 'a/b', value: '\\frac{}{}', desc: 'Phân số' },
  { label: '∫', value: '\\int', desc: 'Tích phân' },
  { label: 'Σ', value: '\\sum', desc: 'Tổng' },
  { label: 'lim', value: '\\lim_{x \\to }', desc: 'Giới hạn' },
  { label: 'log', value: '\\log_{}{}', desc: 'Logarit' },
  { label: 'π', value: '\\pi', desc: 'Pi' },
  { label: '∞', value: '\\infty', desc: 'Vô cực' },
  { label: '≠', value: '\\neq', desc: 'Khác' },
  { label: '≤', value: '\\leq', desc: 'Nhỏ hơn bằng' },
  { label: '≥', value: '\\geq', desc: 'Lớn hơn bằng' },
  { label: '∈', value: '\\in', desc: 'Thuộc' },
  { label: '→', value: '\\rightarrow', desc: 'Suy ra' },
  { label: 'System', value: '\\begin{cases} \\end{cases}', desc: 'Hệ PT' },
];

const MathKeyboard = ({ onInsert }: { onInsert: (val: string) => void }) => {
  return (
    <div className="grid grid-cols-4 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200 mt-2 animate-fade-in-up">
      {MATH_SYMBOLS.map((sym, idx) => (
        <button
          key={idx}
          onClick={() => onInsert(sym.value)}
          className="bg-white hover:bg-indigo-50 border border-gray-200 text-indigo-700 font-medium py-2 rounded-lg text-sm shadow-sm active:scale-95 transition-all flex flex-col items-center justify-center h-12"
          title={sym.desc}
        >
          <span className="text-sm font-bold font-mono">{sym.label}</span>
        </button>
      ))}
    </div>
  );
};

type TabType = 'speed' | 'socratic' | 'notebooklm' | 'perplexity' | 'casio';
type AgentType = 'Socratic' | 'NotebookLM' | 'Perplexity';

interface SpeedData {
    answer: string;
    quiz: {
        question: string;
        options: string[];
        correct: string;
        explanation: string;
    }
}

const Solver: React.FC<SolverProps> = ({ subject, onAnalysisComplete, onBack }) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [userRequest, setUserRequest] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [activeTab, setActiveTab] = useState<TabType>('speed');
  
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [selectedAgent, setSelectedAgent] = useState<AgentType>('Socratic');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [rating, setRating] = useState<number>(0);
  const [hasRated, setHasRated] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showMathKeyboard, setShowMathKeyboard] = useState(false);

  const [speedData, setSpeedData] = useState<SpeedData | null>(null);
  const [quizSelected, setQuizSelected] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => { return () => { stopAudio(); }; }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      stopAudio();
      setResult(null);
      setSpeedData(null);
      setIsReviewing(true);
      setUserRequest("");
      setChatHistory([]); 
      setRating(0);
      setHasRated(false);
      try {
        const base64 = await fileToBase64(file);
        setImagePreview(`data:image/jpeg;base64,${base64}`);
      } catch (error) {
        alert("Lỗi đọc file ảnh");
      }
    }
  };

  const handleVoiceInputSelection = () => {
    stopAudio();
    setResult(null);
    setSpeedData(null);
    setIsReviewing(true);
    setImagePreview(null);
    setUserRequest("");
    setChatHistory([]);
    setRating(0);
    setHasRated(false);
    
    setTimeout(() => {
        handleVoiceInput('request');
    }, 500);
  };

  const insertMathSymbol = (symbol: string) => {
    if (textAreaRef.current) {
        const start = textAreaRef.current.selectionStart;
        const end = textAreaRef.current.selectionEnd;
        const text = userRequest;
        const before = text.substring(0, start);
        const after = text.substring(end, text.length);
        const newText = before + symbol + after;
        setUserRequest(newText);
        setTimeout(() => {
            if (textAreaRef.current) {
                textAreaRef.current.focus();
                textAreaRef.current.setSelectionRange(start + symbol.length, start + symbol.length);
            }
        }, 10);
    } else {
        setUserRequest(prev => prev + symbol);
    }
  };

  const startAnalysis = async () => {
    if (!imagePreview && !userRequest.trim()) {
        alert("Vui lòng nhập nội dung câu hỏi hoặc chụp ảnh.");
        return;
    }
    
    setIsReviewing(false);
    setIsLoading(true);
    setZoomLevel(1); 
    setQuizSelected(null);
    setQuizSubmitted(false);
    
    try {
        const base64 = imagePreview ? imagePreview.split(',')[1] : null;
        const analysisResult = await analyzeMathImage(base64, subject, userRequest);
        
        setResult(analysisResult);
        setActiveTab('speed'); 

        // Handle Speed Data Parsing with Fallback
        if (analysisResult.speed_content && analysisResult.speed_content !== "{}") {
             const parsed = safeJsonParse(analysisResult.speed_content);
             if (parsed) {
                 const safeData: SpeedData = {
                    answer: parsed.answer || "Đáp án ngắn",
                    quiz: {
                        question: parsed.quiz?.question || "Câu hỏi trắc nghiệm",
                        options: Array.isArray(parsed.quiz?.options) ? parsed.quiz.options : ["A. -", "B. -", "C. -", "D. -"],
                        correct: parsed.quiz?.correct || "A",
                        explanation: parsed.quiz?.explanation || "Giải thích"
                    }
                };
                setSpeedData(safeData);
             } else {
                 setSpeedData(null); 
             }
        } else {
             setSpeedData(null);
        }

        saveToHistory(analysisResult, [], 0);
    } catch (error) {
        alert("Có lỗi xảy ra khi xử lý. Vui lòng thử lại.");
        console.error(error);
    } finally {
        setIsLoading(false);
    }
  };

  const saveToHistory = (res: AnalysisResult, chats: ChatMessage[], rate: number) => {
      const newHistoryItem: HistoryItem = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            imageUri: imagePreview || 'https://placehold.co/100x100/e0e7ff/6366f1?text=Voice',
            questionSnippet: userRequest ? `YC: ${userRequest}` : `Bài tập ${subject === 'MATH' ? 'Toán' : 'GDKTPL'}`,
            userRequest: userRequest,
            subject: subject,
            fullAnalysis: res,
            chatHistory: chats,
            rating: rate
      };
      if (chats.length === 0 && rate === 0) {
          onAnalysisComplete(10, newHistoryItem);
      }
  };

  const handleSpeak = async (text?: string) => {
    const textToSpeak = text || result?.speech_content;
    if (!textToSpeak) return;

    if (isSpeaking) {
        stopAudio();
        setIsSpeaking(false);
        return;
    }

    setIsSpeaking(true);
    try {
        await playGoogleTranslateTTS(textToSpeak);
    } catch (e) {
        console.error("TTS Error:", e);
    } finally {
        setIsSpeaking(false);
    }
  };

  const handleReset = () => {
    setImagePreview(null);
    setResult(null);
    setSpeedData(null);
    setIsReviewing(false);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    stopAudio();
    setIsSpeaking(false);
    setZoomLevel(1);
    setChatHistory([]);
    setRating(0);
    setHasRated(false);
    setQuizSelected(null);
    setQuizSubmitted(false);
    setShowMathKeyboard(false);
  };

  const handleVoiceInput = (target: 'request' | 'chat') => {
    if (isListening) return;
    setIsListening(true);
    startSpeechRecognition(
        (text) => {
            if (target === 'request') {
                setUserRequest(prev => {
                    const newText = prev ? `${prev} ${text}` : text;
                    return newText;
                });
            } else {
                setChatInput(prev => {
                     const newText = prev ? `${prev} ${text}` : text;
                     return newText;
                });
            }
        },
        () => setIsListening(false),
        (err) => {
            console.error("Voice input error", err);
            setIsListening(false);
            if (err === 'no-speech') {
                alert("Không nghe thấy giọng nói. Vui lòng nói to và rõ hơn.");
                return;
            }
            if (err === 'not-allowed' || err === 'service-not-allowed') {
                alert("Vui lòng cấp quyền truy cập Micro trong cài đặt trình duyệt để sử dụng tính năng này.");
                return;
            }
            if (err === 'aborted') { return; }
            alert("Lỗi nhận diện giọng nói: " + err);
        }
    );
  };

  const handleSendChat = async () => {
      if (!chatInput.trim() || !result) return;
      const newMsg: ChatMessage = {
          id: Date.now().toString(),
          role: 'user',
          agentName: selectedAgent,
          content: chatInput,
          timestamp: Date.now()
      };
      setChatHistory(prev => [...prev, newMsg]);
      setChatInput("");
      setIsChatLoading(true);
      const context = `Socratic: ${result.socratic_content}\nNotebookLM: ${result.notebooklm_content}\nPerplexity: ${result.perplexity_content}`;
      const responseText = await generateFollowUpResponse(context, newMsg.content, selectedAgent, subject);
      const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'ai',
          agentName: selectedAgent,
          content: responseText,
          timestamp: Date.now()
      };
      setChatHistory(prev => [...prev, aiMsg]);
      setIsChatLoading(false);
  };

  const handleRating = (rate: number) => {
      setRating(rate);
      setHasRated(true);
      alert(`Cảm ơn bạn đã đánh giá ${rate} sao!`);
  };

  const checkQuizAnswer = () => {
      if (!quizSelected) return;
      setQuizSubmitted(true);
  };

  const zoomIn = () => setZoomLevel(prev => Math.min(prev + 0.2, 3));
  const zoomOut = () => setZoomLevel(prev => Math.max(prev - 0.2, 0.5));

  const renderTabContent = () => {
    if (!result) return null;
    let content = "";
    let bgColor = "bg-white";
    
    switch (activeTab) {
        case 'speed':
            if (!speedData) {
                return (
                     <div className="bg-yellow-50 rounded-xl p-4 shadow-inner min-h-[200px]">
                         <h3 className="text-yellow-900 font-bold mb-2">⚡ Phân tích nhanh:</h3>
                         <div className="prose prose-sm prose-yellow text-gray-800">
                             <ReactMarkdown 
                                remarkPlugins={[remarkMath]} 
                                rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
                             >
                                {preprocessMath(result.speed_content || "Không có dữ liệu.")}
                             </ReactMarkdown>
                         </div>
                     </div>
                )
            }
            
            return (
                <div className="bg-yellow-50 rounded-xl p-4 shadow-inner min-h-[200px]">
                    <div className="mb-6 bg-white rounded-lg p-4 border border-yellow-200 shadow-sm">
                        <h3 className="text-indigo-900 font-extrabold text-lg flex items-center gap-2 mb-2">
                            <span className="text-xl">🚀</span> 1. Đáp án
                        </h3>
                        <div className="text-gray-800 font-normal text-lg pl-4 border-l-4 border-indigo-500">
                             <ReactMarkdown 
                                remarkPlugins={[remarkMath]} 
                                rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
                             >
                                {preprocessMath(speedData.answer)}
                             </ReactMarkdown>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
                        <h3 className="text-blue-900 font-extrabold text-lg flex items-center gap-2 mb-3">
                            <span className="text-xl">🔭</span> 2. Câu hỏi tương tự
                        </h3>
                        
                        <div className="mb-4 text-gray-800 font-medium bg-gray-50 p-3 rounded-lg border border-gray-100">
                            <ReactMarkdown 
                                remarkPlugins={[remarkMath]} 
                                rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
                            >
                                {preprocessMath(speedData.quiz.question)}
                            </ReactMarkdown>
                        </div>

                        <div className="grid grid-cols-1 gap-2 mb-4">
                            {speedData.quiz.options.map((opt, idx) => {
                                let optText = opt;
                                const prefixes = ['A', 'B', 'C', 'D'];
                                const prefix = prefixes[idx];
                                
                                if (!optText.match(/^[A-D]\.\s/)) {
                                    optText = `${prefix}. ${optText}`;
                                }

                                const isSelected = quizSelected === prefix;
                                let btnClass = "text-left px-4 py-3 rounded-lg border transition-all font-medium flex items-center ";
                                
                                if (quizSubmitted) {
                                    if (prefix === speedData.quiz.correct) {
                                        btnClass += "bg-green-100 border-green-500 text-green-800 ring-1 ring-green-500";
                                    } else if (isSelected) {
                                        btnClass += "bg-red-100 border-red-500 text-red-800";
                                    } else {
                                        btnClass += "bg-gray-50 border-gray-200 opacity-50 text-black";
                                    }
                                } else {
                                    if (isSelected) {
                                        btnClass += "bg-indigo-100 border-indigo-500 text-black shadow-md transform scale-[1.01] ring-1 ring-indigo-500";
                                    } else {
                                        btnClass += "bg-white border-gray-200 hover:bg-gray-50 text-black";
                                    }
                                }

                                return (
                                    <button 
                                        key={idx}
                                        onClick={() => !quizSubmitted && setQuizSelected(prefix)}
                                        className={btnClass}
                                        disabled={quizSubmitted}
                                    >
                                        <div className="flex-1">
                                            <ReactMarkdown 
                                                remarkPlugins={[remarkMath]} 
                                                rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]} 
                                                components={{p: React.Fragment}}
                                            >
                                                {preprocessMath(optText)}
                                            </ReactMarkdown>
                                        </div>
                                        {quizSubmitted && prefix === speedData.quiz.correct && <span className="text-green-600 font-bold ml-2">✓</span>}
                                        {quizSubmitted && isSelected && prefix !== speedData.quiz.correct && <span className="text-red-600 font-bold ml-2">✗</span>}
                                    </button>
                                )
                            })}
                        </div>

                        {!quizSubmitted ? (
                             <button 
                                onClick={checkQuizAnswer}
                                disabled={!quizSelected}
                                className={`w-full py-2 rounded-lg font-bold text-white transition-all ${!quizSelected ? 'bg-gray-300' : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg'}`}
                             >
                                Kiểm tra đáp án
                             </button>
                        ) : (
                            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 animate-fade-in-up mt-2">
                                <p className="font-bold text-blue-800 mb-1 text-sm">💡 Giải thích chi tiết:</p>
                                <div className="text-sm text-gray-700 whitespace-pre-line">
                                    <ReactMarkdown 
                                        remarkPlugins={[remarkMath]} 
                                        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
                                    >
                                        {preprocessMath(speedData.quiz.explanation)}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            );
        case 'socratic':
            content = result.socratic_content;
            bgColor = "bg-white";
            break;
        case 'notebooklm':
            content = result.notebooklm_content;
            bgColor = "bg-orange-50";
            break;
        case 'perplexity':
            content = result.perplexity_content;
            bgColor = "bg-blue-50";
            break;
        case 'casio':
            content = result.casio_content;
            bgColor = subject === 'MATH' ? "bg-gray-800 text-gray-100 font-mono" : "bg-red-50 text-red-900"; 
            if (subject === 'MATH') {
                content = `#### 📟 Hướng Dẫn Bấm Máy Casio fx-580VN X\n\n${content}`;
            }
            break;
    }

    return (
        <div className={`prose prose-indigo max-w-none p-4 rounded-xl min-h-[200px] shadow-inner ${bgColor} ${activeTab === 'casio' && subject === 'MATH' ? 'prose-invert' : 'text-gray-700'}`}>
            <ReactMarkdown 
                remarkPlugins={[remarkMath]} 
                rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
            >
                {preprocessMath(content || "Không có dữ liệu cho module này.")}
            </ReactMarkdown>
        </div>
    );
  };

  return (
    <div className="pb-24">
      {/* ... existing render code ... */}
      <div className="flex items-center mb-6">
          <button 
            onClick={onBack} 
            className="text-gray-600 hover:text-indigo-600 mr-4 flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-all"
          >
            <span className="text-2xl">⬅</span> <span className="text-sm font-bold">Quay lại</span>
          </button>
          <span className="text-lg font-bold text-gray-400 border-l-2 border-gray-300 pl-4">
            {subject === 'MATH' ? 'Toán' : 'GDKTPL'}
          </span>
      </div>

      {!isReviewing && !result && !isLoading && (
        <div className="grid grid-cols-2 gap-3">
            <input type="file" accept="image/*" capture="environment" className="hidden" ref={cameraInputRef} onChange={handleFileChange} />
            <input type="file" accept="image/*" className="hidden" ref={galleryInputRef} onChange={handleFileChange} />

            <button onClick={() => cameraInputRef.current?.click()} className="col-span-2 flex flex-col items-center justify-center h-40 bg-gradient-to-b from-indigo-500 to-indigo-700 rounded-2xl shadow-lg border-2 border-indigo-400 active:scale-95 transition-transform">
                <div className="h-14 w-14 bg-white/20 rounded-full flex items-center justify-center mb-2 backdrop-blur-sm"><span className="text-3xl">📸</span></div>
                <h3 className="text-lg font-bold text-white">Chụp ảnh ngay</h3>
                <p className="text-[10px] text-indigo-100 opacity-80">Dùng camera thiết bị</p>
            </button>

            <button onClick={() => galleryInputRef.current?.click()} className="col-span-1 flex flex-col items-center justify-center h-32 bg-white rounded-2xl shadow-sm border border-gray-200 hover:bg-gray-50 active:scale-95 transition-transform">
                 <span className="text-3xl mb-1">🖼️</span>
                <h3 className="text-sm font-bold text-gray-700 text-center">Thư viện</h3>
            </button>

            <button onClick={handleVoiceInputSelection} className="col-span-1 flex flex-col items-center justify-center h-32 bg-white rounded-2xl shadow-sm border border-red-100 hover:bg-red-50 active:scale-95 transition-transform">
                <span className="text-3xl mb-1">🎙️</span>
                <h3 className="text-sm font-bold text-gray-700 text-center">Nhập giọng nói</h3>
            </button>
            <p className="col-span-2 text-xs text-center text-gray-400 mt-2 italic">Hệ thống AI sẽ tự động phân tích dữ liệu từ hình ảnh hoặc giọng nói.</p>
        </div>
      )}
      
      {isReviewing && (
         <div className="bg-white rounded-2xl shadow-lg border border-indigo-100 overflow-hidden animate-fade-in-up">
            <div className="bg-indigo-600 px-4 py-3 flex justify-between items-center text-white">
                <h3 className="font-bold">Xác nhận</h3>
                <button onClick={handleReset} className="text-xs bg-indigo-500 hover:bg-indigo-400 px-2 py-1 rounded">Huỷ</button>
            </div>
            <div className="p-4 space-y-4">
                {imagePreview ? (
                    <div className="flex justify-center bg-gray-100 rounded-lg p-2">
                        <img src={imagePreview} alt="Review" className="max-h-48 object-contain rounded" />
                    </div>
                ) : (
                    <div className="flex flex-col justify-center items-center bg-gray-50 rounded-lg p-6 border-2 border-dashed border-gray-200">
                        <span className="text-4xl mb-2">🎙️</span>
                        <p className="text-sm text-gray-500 font-medium">Chế độ Nhập liệu Giọng nói / Văn bản</p>
                    </div>
                )}
                
                <div className="relative">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Yêu cầu cụ thể:</label>
                    <div className="relative">
                        <textarea 
                            ref={textAreaRef}
                            className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none min-h-[80px]"
                            rows={3}
                            placeholder={isListening ? "Đang lắng nghe bạn nói..." : (subject === 'MATH' ? "Nhập hoặc nói: 'Giải bằng phương pháp tọa độ...'" : "Nhập hoặc nói: 'Phân tích về quyền lao động...'")}
                            value={userRequest}
                            onChange={(e) => setUserRequest(e.target.value)}
                        />
                        {isListening && (
                            <div className="absolute inset-0 bg-white/90 flex items-center justify-center rounded-lg z-10 backdrop-blur-sm">
                                <div className="flex flex-col items-center gap-2">
                                    <div className="w-10 h-10 bg-red-500 rounded-full animate-ping opacity-75"></div>
                                    <p className="text-red-600 font-bold text-sm animate-pulse">Đang nghe...</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {subject === 'MATH' && (
                        <div className="mt-2">
                            <button 
                                onClick={() => setShowMathKeyboard(!showMathKeyboard)}
                                className="text-xs font-bold text-indigo-600 flex items-center gap-1 hover:bg-indigo-50 px-2 py-1 rounded transition-colors border border-indigo-200"
                            >
                                <span>⌨️</span>
                                {showMathKeyboard ? "Ẩn Bàn phím Toán" : "Mở Bàn phím Toán"}
                            </button>
                            {showMathKeyboard && <MathKeyboard onInsert={insertMathSymbol} />}
                        </div>
                    )}

                    <button onClick={() => handleVoiceInput('request')} disabled={isListening} className={`mt-2 w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all border shadow-sm ${isListening ? 'bg-red-50 text-red-500 border-red-200' : 'bg-indigo-50 text-indigo-700 border-indigo-100 hover:bg-indigo-100 hover:border-indigo-200 hover:shadow-md'}`}>
                        <span className="text-xl">🎙️</span>
                        <span>{isListening ? 'Đang nhận diện...' : 'Nhập liệu bằng giọng nói'}</span>
                    </button>
                </div>
                
                <button onClick={startAnalysis} className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition shadow-lg text-sm flex items-center justify-center gap-2 mt-2">
                    <span>⚡ Phân tích Đa chiều</span>
                </button>
            </div>
         </div>
      )}

      {isLoading && (
        <div className="text-center py-12 bg-white rounded-2xl shadow-sm border border-gray-100">
            <div className="relative w-20 h-20 mx-auto mb-6">
                 <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
                 <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <p className="text-xl font-bold text-indigo-900 animate-pulse">Đang kích hoạt AI Cộng Sinh...</p>
            <div className="mt-6 space-y-2 px-8 text-left max-w-xs mx-auto text-sm text-gray-600">
                <p>⚡ Đang tính toán tốc độ...</p>
                <p>📘 NotebookLM đang tra cứu SGK...</p>
                <p>🤖 Socratic đang giải chi tiết...</p>
                <p>🌐 Perplexity đang mở rộng kiến thức...</p>
            </div>
        </div>
      )}

      {result && !isLoading && !isReviewing && (
        <div className="animate-fade-in-up space-y-6">
            <div className="relative rounded-xl overflow-hidden shadow-md border border-gray-200 bg-gray-50 group">
                <img src={imagePreview || 'https://placehold.co/600x200/e0e7ff/6366f1?text=Voice+Input'} alt="Input" className="w-full h-auto max-h-40 object-contain mx-auto mix-blend-multiply" />
                <button onClick={handleReset} className="absolute top-2 right-2 bg-white p-2 rounded-full text-red-500 shadow-md z-10">❌</button>
            </div>

            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-indigo-100">
                <div className="flex overflow-x-auto border-b border-gray-100 bg-gray-50/50 scrollbar-hide">
                    <button onClick={() => setActiveTab('speed')} className={`flex-shrink-0 px-4 py-3 text-sm font-bold transition-colors flex items-center gap-1 ${activeTab === 'speed' ? 'text-yellow-600 border-b-2 border-yellow-500 bg-white' : 'text-gray-500 hover:text-yellow-600'}`}>⚡ Speed</button>
                    <button onClick={() => setActiveTab('socratic')} className={`flex-shrink-0 px-4 py-3 text-sm font-bold transition-colors ${activeTab === 'socratic' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white' : 'text-gray-500 hover:text-indigo-500'}`}>🤖 Socratic</button>
                    <button onClick={() => setActiveTab('notebooklm')} className={`flex-shrink-0 px-4 py-3 text-sm font-bold transition-colors ${activeTab === 'notebooklm' ? 'text-orange-600 border-b-2 border-orange-600 bg-white' : 'text-gray-500 hover:text-orange-500'}`}>📘 NotebookLM</button>
                    <button onClick={() => setActiveTab('perplexity')} className={`flex-shrink-0 px-4 py-3 text-sm font-bold transition-colors ${activeTab === 'perplexity' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-gray-500 hover:text-blue-500'}`}>🌐 Perplexity</button>
                    <button onClick={() => setActiveTab('casio')} className={`flex-shrink-0 px-4 py-3 text-sm font-bold transition-colors ${activeTab === 'casio' ? 'text-gray-800 border-b-2 border-gray-800 bg-white' : 'text-gray-500 hover:text-gray-800'}`}>{subject === 'MATH' ? '🖩 Casio 580VN X' : '⚖️ Xử lý'}</button>
                </div>

                <div className="p-2">
                    <div className="flex justify-between items-center mb-2 px-2">
                         <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
                             {activeTab === 'speed' && "Đáp án & Câu hỏi tương tự"}
                             {activeTab === 'socratic' && "Giải bài chi tiết"}
                             {activeTab === 'notebooklm' && "Lý thuyết Cốt lõi"}
                             {activeTab === 'perplexity' && "Mở rộng & Thực tế"}
                             {activeTab === 'casio' && (subject === 'MATH' ? "Bấm máy fx-580VN X" : "Hậu quả pháp lý")}
                         </span>
                        <button onClick={() => handleSpeak()} className={`flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold transition-all shadow-sm ${isSpeaking ? 'bg-red-500 text-white' : 'bg-indigo-100 text-indigo-700'}`}>
                            <span>{isSpeaking ? '🔇 Dừng' : '🔊 Nghe giảng'}</span>
                        </button>
                    </div>
                    {renderTabContent()}
                </div>
            </div>

            <div className="bg-gradient-to-br from-white to-indigo-50 rounded-2xl shadow-xl p-4 border border-indigo-100 relative">
                 <div className="flex flex-wrap justify-between items-center mb-2 gap-2">
                    <h2 className="text-sm font-bold text-indigo-900 flex items-center gap-2">
                        <span>✈️</span> Sơ đồ Tư duy
                    </h2>
                </div>
                
                <div className="overflow-hidden border border-gray-100 rounded-xl bg-white shadow-inner min-h-[150px] flex items-center justify-center p-2">
                    <div style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center top', transition: 'transform 0.2s ease-out' }} className="w-full">
                         <MermaidChart code={result.diagram_code} />
                    </div>
                </div>
                
                 <div className="absolute bottom-4 right-4 flex bg-white rounded-lg shadow-sm border border-gray-200 p-1 gap-1 z-10">
                    <button onClick={zoomOut} className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded text-xs font-bold shadow-sm">－</button>
                    <button onClick={zoomIn} className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded text-xs font-bold shadow-sm">＋</button>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl border border-indigo-100 overflow-hidden">
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-3 border-b border-gray-200">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                        💬 Hỏi đáp chuyên sâu
                    </h3>
                </div>

                <div className="p-4 space-y-4">
                    {chatHistory.length > 0 && (
                        <div className="space-y-3 mb-4 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                            {chatHistory.map((msg) => (
                                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[85%] rounded-lg p-3 text-sm ${
                                        msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-800'
                                    }`}>
                                        {msg.role === 'ai' && (
                                            <div className="flex items-center justify-between mb-1 pb-1 border-b border-gray-200/50">
                                                <div className="text-xs font-bold opacity-70">
                                                    {msg.agentName === 'NotebookLM' && '📘 NotebookLM'}
                                                    {msg.agentName === 'Socratic' && '🤖 Socratic'}
                                                    {msg.agentName === 'Perplexity' && '🌐 Perplexity'}
                                                </div>
                                                <button onClick={() => handleSpeak(msg.content)} className="text-[10px] text-gray-500 hover:text-indigo-600 bg-white/80 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm transition-colors" title="Đọc nội dung này">🔊 Nghe</button>
                                            </div>
                                        )}
                                        <ReactMarkdown 
                                            remarkPlugins={[remarkMath]} 
                                            rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
                                        >
                                            {preprocessMath(msg.content)}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="flex flex-col gap-2">
                        <div className="flex gap-2 overflow-x-auto pb-2">
                            {(['NotebookLM', 'Socratic', 'Perplexity'] as AgentType[]).map((agent) => (
                                <button key={agent} onClick={() => setSelectedAgent(agent)} className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all whitespace-nowrap ${selectedAgent === agent ? (agent === 'NotebookLM' ? 'bg-orange-100 border-orange-500 text-orange-700' : (agent === 'Perplexity' ? 'bg-blue-100 border-blue-500 text-blue-700' : 'bg-indigo-100 border-indigo-500 text-indigo-700')) : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                                    {agent === 'NotebookLM' && '📘'} 
                                    {agent === 'Socratic' && '🤖'} 
                                    {agent === 'Perplexity' && '🌐'} 
                                    {' ' + agent}
                                </button>
                            ))}
                        </div>

                        <div className="flex gap-2">
                            <input type="text" className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder={`Hỏi ${selectedAgent} về vấn đề này...`} value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSendChat()} disabled={isChatLoading} />
                            <button onClick={() => handleVoiceInput('chat')} disabled={isChatLoading || isListening} className={`px-3 rounded-lg flex items-center justify-center transition-all ${isListening ? 'bg-red-100 text-red-500 border border-red-300 animate-pulse' : 'bg-gray-100 text-gray-500 hover:bg-indigo-100 hover:text-indigo-600 border border-gray-200'}`} title="Nhập bằng giọng nói">🎙️</button>
                            <button onClick={handleSendChat} disabled={isChatLoading || !chatInput.trim()} className={`px-4 py-2 rounded-lg text-white font-bold transition-all ${isChatLoading || !chatInput.trim() ? 'bg-gray-300' : 'bg-indigo-600 hover:bg-indigo-700'}`}>{isChatLoading ? '...' : 'Gửi'}</button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col items-center justify-center gap-2 mt-6">
                 <h3 className="text-sm font-bold text-gray-500">Đánh giá phiên học này</h3>
                 <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button key={star} onClick={() => handleRating(star)} className={`text-2xl transition-transform hover:scale-125 ${rating >= star ? 'text-yellow-400' : 'text-gray-300'}`}>★</button>
                    ))}
                 </div>
                 {hasRated && <p className="text-xs text-green-600 font-medium animate-pulse">Cảm ơn bạn đã đánh giá!</p>}
            </div>

        </div>
      )}
    </div>
  );
};

export default Solver;