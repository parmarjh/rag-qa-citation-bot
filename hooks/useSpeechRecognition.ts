import { useState, useEffect, useRef } from 'react';

// FIX: Add type declarations for the experimental SpeechRecognition API
// to resolve TypeScript errors about missing properties on the 'window' object
// and to provide a type for the recognition instance.
interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onresult: (event: any) => void;
    onend: () => void;
    onerror: (event: any) => void;
    start: () => void;
    stop: () => void;
}

interface SpeechRecognitionStatic {
    new(): SpeechRecognition;
}

declare global {
    interface Window {
        SpeechRecognition: SpeechRecognitionStatic;
        webkitSpeechRecognition: SpeechRecognitionStatic;
    }
}

// Browser support can be inconsistent, so we need to check for vendor prefixes.
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const isSupported = !!SpeechRecognition;

export const useSpeechRecognition = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [transcript, setTranscript] = useState('');
    const recognitionRef = useRef<SpeechRecognition | null>(null);
    // This ref is used to distinguish between a manual stop and a browser timeout/error.
    const stopManuallyRef = useRef(false);

    useEffect(() => {
        if (!isSupported) {
            console.warn('Speech recognition is not supported in this browser.');
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true; 
        recognition.interimResults = true; 
        
        recognition.onresult = (event) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                }
            }
            setTranscript(prev => prev + finalTranscript);
        };
        
        recognition.onend = () => {
            // The main logic for persistent recording. If the recording session ends
            // for any reason other than a manual stop (or a fatal error), restart it.
            if (!stopManuallyRef.current && recognitionRef.current) {
                try {
                    recognitionRef.current.start();
                } catch(error) {
                    console.error("Error restarting speech recognition:", error);
                    setIsRecording(false);
                }
            }
        };

        recognition.onerror = (event) => {
            // The 'no-speech' error is common when a user pauses speaking. We
            // want to ignore this error and let the `onend` handler automatically
            // restart the recognition to keep the session alive.
            if (event.error === 'no-speech') {
                return;
            }

            // For any other error, we treat it as fatal and stop the recording.
            console.error('Speech recognition error:', event.error);
            stopManuallyRef.current = true; // Prevent onend from restarting.
            setIsRecording(false);
        };

        recognitionRef.current = recognition;

        // Cleanup function to stop recognition when the component unmounts.
        return () => {
            stopManuallyRef.current = true; // Prevent onend from restarting on unmount.
            recognition.stop();
        };
    }, []);

    const startRecording = (lang: string = 'en-US') => {
        if (recognitionRef.current && !isRecording) {
            setTranscript(''); 
            recognitionRef.current.lang = lang;
            stopManuallyRef.current = false;
            recognitionRef.current.start();
            setIsRecording(true);
        }
    };

    const stopRecording = () => {
        if (recognitionRef.current && isRecording) {
            stopManuallyRef.current = true;
            recognitionRef.current.stop();
            setIsRecording(false);
        }
    };

    return { isRecording, transcript, startRecording, stopRecording, isSupported };
};