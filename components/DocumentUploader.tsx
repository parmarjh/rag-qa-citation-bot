import React, { useRef } from 'react';
import { UploadIcon } from './IconComponents';

interface DocumentUploaderProps {
  onDocumentsUploaded: (files: FileList) => void;
  isProcessing: boolean;
  processingStatus: string;
  uploadProgress: number;
  uploadedFileNames: string[];
  uiStrings: Record<string, string>;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({ onDocumentsUploaded, isProcessing, processingStatus, uploadProgress, uploadedFileNames, uiStrings }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onDocumentsUploaded(files);
      if(fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="bg-gray-800/60 backdrop-blur-sm border-b border-gray-700 p-4 text-center">
        <div className="max-w-4xl mx-auto flex flex-col items-center gap-4">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                multiple
                accept=".txt,.pdf,.doc,.docx"
            />
            <button
                onClick={handleButtonClick}
                disabled={isProcessing}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-sky-600 text-white font-semibold rounded-lg shadow-md hover:bg-sky-500 disabled:bg-gray-600 disabled:cursor-wait transition-colors"
                aria-label={uiStrings.uploadButton}
            >
                {isProcessing ? (
                    <>
                        <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                        <span>{processingStatus || uiStrings.processing}</span>
                    </>
                ) : (
                    <>
                        <UploadIcon className="w-5 h-5" />
                        {uiStrings.uploadButton}
                    </>
                )}
            </button>
            {isProcessing && (
                <div className="w-full max-w-xs text-center">
                    <div className="w-full bg-gray-700 rounded-full h-2.5">
                        <div 
                            className="bg-sky-500 h-2.5 rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${uploadProgress}%` }}
                        ></div>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                        Processing occurs in the background. The app will remain responsive.
                    </p>
                </div>
            )}
            {uploadedFileNames.length > 0 && !isProcessing && (
                <div className="text-sm text-gray-400 w-full">
                    <p className="font-semibold mb-1">{uiStrings.loadedDocuments}</p>
                    <ul className="flex flex-wrap justify-center gap-2" aria-label="List of loaded documents">
                        {uploadedFileNames.map(name => (
                            <li key={name} className="bg-gray-700 px-2 py-1 rounded-md">
                                {name}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    </div>
  );
};