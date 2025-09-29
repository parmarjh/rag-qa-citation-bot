import React from 'react';
import type { Citation } from '../types';

interface CitationPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceName: string;
  citations: Citation[];
}

export const CitationPreviewModal: React.FC<CitationPreviewModalProps> = ({ isOpen, onClose, sourceName, citations }) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 transition-opacity duration-300"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="citation-preview-title"
    >
      <div 
        className="bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col p-6 m-4 border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center border-b border-gray-700 pb-3 mb-4 flex-shrink-0">
          <h2 id="citation-preview-title" className="text-lg font-bold text-sky-400 truncate pr-4">
            {sourceName}
          </h2>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Close citation preview"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="overflow-y-auto pr-2 -mr-4">
          <div className="space-y-4 pr-2">
            {citations.map((citation, index) => (
              <div key={index} className="bg-gray-900/50 p-4 rounded-md border border-gray-700">
                <p className="text-sm font-semibold text-gray-400 mb-2">
                  Page: {citation.page}, Paragraph: {citation.paragraph}
                </p>
                <blockquote className="text-gray-300 whitespace-pre-wrap italic pl-3 border-l-2 border-sky-500">
                  "{citation.text}"
                </blockquote>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};