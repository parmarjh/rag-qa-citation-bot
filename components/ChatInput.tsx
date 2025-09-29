import React, { useState, useRef, useEffect } from 'react';
import { SendIcon, MicrophoneIcon, StopIcon } from './IconComponents';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
  docsLoaded: boolean;
  language: string;
  uiStrings: Record<string, string>;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, isLoading, docsLoaded, language, uiStrings }) => {
  const [inputValue, setInputValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const { isRecording, transcript, startRecording, stopRecording, isSupported } = useSpeechRecognition();

  useEffect(() => {
    if (transcript) {
        setInputValue(transcript);
    }
  }, [transcript]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      // Reset height to 'auto' to allow the textarea to shrink if text is deleted
      textarea.style.height = 'auto';
      // Set the height to the scroll height to fit the content
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [inputValue]);


  const handleSend = () => {
    if (inputValue.trim() && !isLoading && docsLoaded) {
      onSend(inputValue.trim());
      setInputValue('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  
  const handleMicToggle = () => {
    if (isRecording) {
      stopRecording();
    } else {
      setInputValue(''); // Clear input before starting
      startRecording(language);
    }
  };

  const isDisabled = isLoading || !docsLoaded;
  const placeholderText = docsLoaded ? uiStrings.inputPlaceholder : uiStrings.inputPlaceholderUpload;


  return (
    <div className="bg-gray-800 p-4 border-t border-gray-700">
      <div className="relative max-w-4xl mx-auto flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholderText}
          rows={1}
          className="w-full bg-gray-700 text-white rounded-lg p-3 pr-24 resize-none focus:ring-2 focus:ring-sky-500 focus:outline-none placeholder-gray-400 disabled:opacity-50 max-h-32"
          disabled={isDisabled}
          aria-label="Chat input"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {isSupported && (
                 <button
                    onClick={handleMicToggle}
                    disabled={isDisabled}
                    className={`p-2 rounded-full text-white transition-colors ${isRecording ? 'bg-red-600 hover:bg-red-500' : 'bg-gray-600 hover:bg-gray-500'} disabled:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed`}
                    aria-label={isRecording ? uiStrings.stopRecording : uiStrings.startRecording}
                >
                    {isRecording ? <StopIcon className="w-5 h-5" /> : <MicrophoneIcon className="w-5 h-5" />}
                </button>
            )}
            <button
              onClick={handleSend}
              disabled={isDisabled || !inputValue.trim()}
              className="p-2 w-9 h-9 flex items-center justify-center rounded-full text-white bg-sky-600 hover:bg-sky-500 disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
              aria-label="Send message"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
              ) : (
                <SendIcon className="w-5 h-5" />
              )}
            </button>
        </div>
      </div>
    </div>
  );
};