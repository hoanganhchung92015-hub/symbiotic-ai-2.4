// Function to call the local Node.js backend for TTS
export const getGoogleCloudTTS = async (text: string): Promise<string | null> => {
    try {
      const response = await fetch('http://localhost:5000/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });
  
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
  
      // Receive binary blob
      const audioBlob = await response.blob();
      
      // Convert blob to base64 string for compatibility with existing audio player
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            // Remove "data:audio/mpeg;base64," prefix if present or return raw base64 depending on player
            const base64 = result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(audioBlob);
      });
  
    } catch (error) {
      console.error("TTS Backend Error:", error);
      return null;
    }
  };