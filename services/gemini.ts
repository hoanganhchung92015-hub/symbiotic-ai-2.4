import { GoogleGenAI } from "@google/genai";
import { AnalysisResult, Subject } from "../types";

// Khởi tạo AI trực tiếp trên frontend
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION_COMMON = `
Bạn là "Hệ Thống AI Cộng Sinh" - Trợ lý học tập thông minh.
**QUY TẮC CỐT LÕI:**
1. Trả về kết quả trong đúng 6 cặp thẻ quy định: [SPEED], [NOTEBOOKLM], [SOCRATIC], [SPEECH], [PERPLEXITY], [CASIO], [DIAGRAM].
2. [SPEED] phải là JSON chuẩn.
3. [SPEECH] là kịch bản giảng bài bằng chữ, không ký hiệu lạ.
4. [DIAGRAM] dùng code Mermaid graph TD.
5. Công thức Toán dùng LaTeX $...$.
`;

const extractTag = (text: string, tag: string): string => {
    const regex = new RegExp(`\\[${tag}_START\\]([\\s\\S]*?)\\[${tag}_END\\]`);
    const match = text.match(regex);
    return match ? match[1].trim() : "";
};

const extractJSON = (text: string): string => {
    const raw = extractTag(text, 'SPEED');
    if (!raw) return "{}";
    try {
        let clean = raw.replace(/```json/g, '').replace(/```/g, '').trim();
        const firstOpen = clean.indexOf('{');
        const lastClose = clean.lastIndexOf('}');
        if (firstOpen !== -1 && lastClose !== -1) {
            return clean.substring(firstOpen, lastClose + 1);
        }
        return "{}";
    } catch {
        return "{}";
    }
};

export const analyzeMathImage = async (base64Image: string | null, subject: Subject, userRequest?: string): Promise<AnalysisResult> => {
    const modelName = 'gemini-3-pro-preview';
    const instruction = SYSTEM_INSTRUCTION_COMMON + (subject === 'MATH' ? "\nChuyên gia Toán học." : "\nChuyên gia GDKTPL.");
    
    const parts: any[] = [{ text: userRequest || "Phân tích ảnh này và trả về đủ 6 module." }];
    if (base64Image) {
        parts.unshift({ inlineData: { mimeType: 'image/jpeg', data: base64Image } });
    }

    try {
        const response = await ai.models.generateContent({
            model: modelName,
            contents: { parts },
            config: { systemInstruction: instruction, temperature: 0.1 },
        });

        const text = response.text || "";
        return {
            speed_content: extractJSON(text),
            socratic_content: extractTag(text, 'SOCRATIC'),
            notebooklm_content: extractTag(text, 'NOTEBOOKLM'),
            perplexity_content: extractTag(text, 'PERPLEXITY'),
            casio_content: extractTag(text, 'CASIO'),
            speech_content: extractTag(text, 'SPEECH'),
            diagram_code: extractTag(text, 'DIAGRAM')
        };
    } catch (error) {
        console.error("Gemini Frontend Error:", error);
        throw error;
    }
};

export const generateFollowUpResponse = async (historyContext: string, userQuestion: string, agent: string, subject: Subject): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Ngữ cảnh: ${historyContext.substring(0, 500)}\nHỏi: ${userQuestion}`,
            config: { temperature: 0.3 }
        });
        return response.text || "Xin lỗi, tôi không thể trả lời.";
    } catch {
        return "Lỗi kết nối AI.";
    }
};