declare module 'responsivevoice' {
  interface ResponseVoiceOptions {
    pitch?: number;
    rate?: number;
    volume?: number;
    onstart?: () => void;
    onend?: () => void;
    onerror?: (error?: any) => void;
    oncancel?: () => void;
  }

  interface ResponseVoice {
    speak(text: string, lang: string, options?: ResponseVoiceOptions): void;
    isPlaying(): boolean;
    pause(): void;
    resume(): void;
    cancel(): void;
    getVoices(): Array<{ name: string }>;
  }

  const responsiveVoice: ResponseVoice;
  export default responsiveVoice;
}