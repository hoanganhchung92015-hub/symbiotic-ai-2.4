let currentAudio: HTMLAudioElement | null = null;
let isPlaying = false;

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
  });
};

export const formatDate = (timestamp: number): string => {
  return new Date(timestamp).toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
  });
};

export const stopAudio = () => {
  isPlaying = false;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
};

export const playGoogleTranslateTTS = (text: string): Promise<void> => {
  return new Promise((resolve) => {
    stopAudio();
    const cleanText = text.replace(/[*#$_\\]/g, '').replace(/\s+/g, ' ').trim();
    if (!cleanText) return resolve();
    
    isPlaying = true;
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=vi&q=${encodeURIComponent(cleanText.substring(0, 200))}`;
    
    currentAudio = new Audio(url);
    currentAudio.onended = () => { isPlaying = false; resolve(); };
    currentAudio.onerror = () => { isPlaying = false; resolve(); };
    currentAudio.play().catch(() => { isPlaying = false; resolve(); });
  });
};

export const startSpeechRecognition = (
  onResult: (text: string) => void,
  onEnd: () => void,
  onError: (error: string) => void
) => {
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SpeechRecognition) return onError('not-supported');
  
  const recognition = new SpeechRecognition();
  recognition.lang = 'vi-VN';
  recognition.onresult = (e: any) => onResult(e.results[0][0].transcript);
  recognition.onerror = (e: any) => onError(e.error);
  recognition.onend = onEnd;
  recognition.start();
};