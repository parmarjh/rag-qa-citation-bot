import { useState, useEffect, useCallback } from 'react';

const isSupported = 'speechSynthesis' in window;

export const useSpeechSynthesis = () => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);

    const cancel = useCallback(() => {
        if (!isSupported) return;
        setIsSpeaking(false);
        setCurrentlySpeakingId(null);
        window.speechSynthesis.cancel();
    }, []);

    // Ensure speech is cancelled on unmount
    useEffect(() => {
        return () => {
            cancel();
        };
    }, [cancel]);
    
    const speak = useCallback((text: string, id: string, lang: string = 'en-US') => {
        if (!isSupported || !text) return;

        // Cancel any ongoing speech before starting a new one
        cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        
        utterance.onstart = () => {
            setIsSpeaking(true);
            setCurrentlySpeakingId(id);
        };

        utterance.onend = () => {
            setIsSpeaking(false);
            setCurrentlySpeakingId(null);
        };

        utterance.onerror = (event) => {
            console.error('SpeechSynthesis Error:', event);
            setIsSpeaking(false);
            setCurrentlySpeakingId(null);
        };

        window.speechSynthesis.speak(utterance);
    }, [cancel]);

    return { isSpeaking, speak, cancel, currentlySpeakingId, isSupported };
};