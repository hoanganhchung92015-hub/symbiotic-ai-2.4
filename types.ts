export interface User {
  fullName: string;
  className: string;
  points: number;
  badges: string[];
  loginCount: number;
}

export type Subject = 'MATH' | 'CIVIC';

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  agentName: 'Socratic' | 'NotebookLM' | 'Perplexity';
  content: string;
  timestamp: number;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  imageUri: string; // Base64 or URL
  questionSnippet: string;
  userRequest?: string; // Optional user instruction
  subject: Subject;
  fullAnalysis: AnalysisResult;
  chatHistory?: ChatMessage[]; // Optional: Conversations after analysis
  rating?: number; // Optional: 1-5 stars
}

export enum AppView {
  AUTH = 'AUTH',
  DASHBOARD = 'DASHBOARD',
  SOLVER = 'SOLVER',
  HISTORY = 'HISTORY',
}

export interface AnalysisResult {
  speed_content: string;      // JSON string: Đáp án nhanh + Câu hỏi tương tự
  socratic_content: string;   // Lời giải chi tiết / Phân tích tình huống
  notebooklm_content: string; // Lý thuyết / Cơ sở pháp lý
  perplexity_content: string; // Mở rộng / Bài học thực tiễn
  casio_content: string;      // Bấm máy (Toán) / Xử phạt (GDKTPL)
  speech_content: string;     // Kịch bản đọc
  diagram_code: string;       // Mermaid JS code
}