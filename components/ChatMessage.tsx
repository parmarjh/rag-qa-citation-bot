import React, { useState } from 'react';
import type { ChatMessage, Citation } from '../types';
import { MessageRole } from '../types';
import { BotIcon, UserIcon, CitationIcon, SpeakerWaveIcon, StopCircleIcon, LanguageWarningIcon } from './IconComponents';
import { CitationPreviewModal } from './CitationPreviewModal';

interface ChatMessageProps {
  message: ChatMessage;
  onPlayAudio: (text: string, id: string) => void;
  onStopAudio: () => void;
  currentlySpeakingId: string | null;
  uiStrings: Record<string, string>;
}

const LoadingIndicator: React.FC = () => (
    <div className="flex items-center justify-center space-x-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
    </div>
);

export const ChatMessageComponent: React.FC<ChatMessageProps> = ({ message, onPlayAudio, onStopAudio, currentlySpeakingId, uiStrings }) => {
  const isUser = message.role === MessageRole.USER;
  const isError = message.isError;
  const isSpeaking = message.id === currentlySpeakingId;

  // State for the citation preview modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState('');
  const [selectedCitations, setSelectedCitations] = useState<Citation[]>([]);

  const handleOpenModal = (source: string, citations: Citation[]) => {
    setSelectedSource(source);
    setSelectedCitations(citations);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };
  
  const handleAudioToggle = () => {
    if (isSpeaking) {
      onStopAudio();
    } else {
      onPlayAudio(message.content, message.id);
    }
  };

  const messageContainerClasses = isUser ? 'flex-row-reverse' : 'flex-row';
  
  let messageBubbleClasses = 'rounded-xl shadow-md relative';
  if (isError) {
    messageBubbleClasses += ' bg-red-900/60 border border-red-700/80';
  } else if (isUser) {
    messageBubbleClasses += ' bg-sky-700 rounded-br-none';
  } else {
    messageBubbleClasses += ' bg-gray-700 rounded-bl-none';
  }
  
  const avatar = isUser
    ? <UserIcon className="h-8 w-8 text-gray-400" />
    : <BotIcon className={`h-8 w-8 ${isError ? 'text-red-400' : 'text-sky-400'}`} />;

  const citationsBySource = React.useMemo(() => {
    if (!message.citations || message.citations.length === 0) {
      return {};
    }
    return message.citations.reduce((acc, citation) => {
      const { source } = citation;
      if (!acc[source]) {
        acc[source] = [];
      }
      acc[source].push(citation);
      return acc;
    }, {} as Record<string, Citation[]>);
  }, [message.citations]);


  return (
    <>
      <div className={`flex items-start space-x-4 space-x-reverse ${messageContainerClasses}`}>
        <div className="flex-shrink-0 mt-1">{avatar}</div>
        <div className="flex-1 max-w-xl">
          <div className={`px-4 py-3 ${messageBubbleClasses}`}>
              {message.isLoading && !isError ? <LoadingIndicator /> : (
                <div className="flex items-start gap-2">
                    <p className={`whitespace-pre-wrap flex-1 ${isError ? 'text-red-200' : 'text-white'}`}>{message.content}</p>
                    {message.translationError && !isUser && (
                        <div title={uiStrings.translationErrorTooltip}>
                            <LanguageWarningIcon className="w-5 h-5 text-yellow-400 flex-shrink-0" />
                        </div>
                    )}
                </div>
              )}
              {!isUser && !isError && !message.isLoading && message.content && (
                <button
                    onClick={handleAudioToggle}
                    className="absolute -bottom-3 -right-3 p-1.5 bg-gray-600 rounded-full text-white hover:bg-sky-500 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500"
                    aria-label={isSpeaking ? uiStrings.stopAudio : uiStrings.playAudio}
                >
                    {isSpeaking ? <StopCircleIcon className="w-5 h-5 animate-pulse" /> : <SpeakerWaveIcon className="w-5 h-5" />}
                </button>
              )}
          </div>
          {message.citations && message.citations.length > 0 && (
            <div className="mt-3">
              <h4 className="flex items-center text-sm font-semibold text-gray-400 mb-2">
                  <CitationIcon className="w-4 h-4 mr-2" />
                  {uiStrings.citations}
              </h4>
              <div className="space-y-3">
                {Object.entries(citationsBySource).map(([source, sourceCitations]) => (
                  <div key={source} className="bg-gray-800 p-3 rounded-lg border border-gray-700 text-xs">
                    <button
                        onClick={() => handleOpenModal(source, sourceCitations)}
                        className="w-full text-left font-semibold text-gray-200 truncate mb-2 hover:text-sky-400 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 rounded"
                        aria-label={`Preview citations from ${source}`}
                    >
                      {source}
                    </button>
                    <div className="space-y-3">
                      {sourceCitations.map((citation, index) => {
                          const details = [
                              `Page: ${citation.page}`,
                              `Paragraph: ${citation.paragraph}`,
                              citation.bookName ? `Book: ${citation.bookName}` : null,
                              citation.chapterName ? `Chapter ${citation.chapterNumber || ''}: ${citation.chapterName}`.trim() : null,
                              citation.writerName ? `Writer: ${citation.writerName}` : null,
                          ].filter(Boolean);

                          return (
                              <div key={index}>
                                  <p className="text-gray-400 mb-1">{details.join(', ')}</p>
                                  <blockquote className="pl-2 border-l-2 border-sky-500 text-gray-300 italic">
                                      "{citation.text}"
                                  </blockquote>
                              </div>
                          );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <CitationPreviewModal 
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        sourceName={selectedSource}
        citations={selectedCitations}
      />
    </>
  );
};