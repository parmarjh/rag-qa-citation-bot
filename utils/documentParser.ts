import type { DocumentChunk } from '../types';

type PartialChunk = Omit<DocumentChunk, 'id'>;

// PDF.js: A world-class engineer would use a reliable CDN.
const PDF_JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs';
const PDF_WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';

// Lazy-load the PDF.js library to avoid loading it if no PDFs are uploaded.
let pdfjsLib: any;
async function getPdfjsLib() {
  if (!pdfjsLib) {
    // Using dynamic import() to load the ES module version of PDF.js
    const module = await import(PDF_JS_URL);
    pdfjsLib = module;
    // The worker is essential for PDF.js to work in most environments.
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
  }
  return pdfjsLib;
}

const parseTxtFile = (file: File, content: string): PartialChunk[] => {
    const paragraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    return paragraphs.map((p, index) => ({
        source: file.name,
        page: 1, // TXT files are treated as a single page.
        paragraph: index + 1,
        content: p.trim(),
    }));
};

const parsePdfFile = async (file: File, arrayBuffer: ArrayBuffer): Promise<PartialChunk[]> => {
    const pdfjs = await getPdfjsLib();
    const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const chunks: PartialChunk[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        // This is a simple text extraction. For complex layouts, a more advanced
        // strategy analyzing item positions (e.g., y-coordinates) would be needed
        // to reconstruct paragraphs correctly.
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        
        // Attempt to split by significant whitespace, a common heuristic for paragraph breaks in raw text dumps.
        // We filter out very short strings which are likely just noise.
        const paragraphs = pageText.split(/\s{2,}/).filter(p => p.trim().length > 20);

        if (paragraphs.length > 0) {
            paragraphs.forEach((p, index) => {
                chunks.push({
                    source: file.name,
                    page: pageNum,
                    paragraph: index + 1,
                    content: p.trim(),
                });
            });
        } else if (pageText.trim().length > 0) {
            // If paragraph splitting fails, treat the whole page as one chunk.
             chunks.push({
                source: file.name,
                page: pageNum,
                paragraph: 1, // Only one paragraph for the whole page
                content: pageText.trim(),
            });
        }
    }
    return chunks;
};


// Main parser function
// FIX: Changed parameter type from FileList to File[] to match what the worker receives.
export const parseFilesToChunks = async (files: File[], onProgress: (progress: number) => void): Promise<DocumentChunk[]> => {
    let allChunks: PartialChunk[] = [];
    const totalFiles = files.length;

    onProgress(0);
    
    for (let i = 0; i < totalFiles; i++) {
        const file = files[i];
        try {
            const fileExtension = file.name.split('.').pop()?.toLowerCase();
            switch (fileExtension) {
                case 'txt': {
                    const content = await file.text();
                    allChunks.push(...parseTxtFile(file, content));
                    break;
                }
                case 'pdf': {
                    const arrayBuffer = await file.arrayBuffer();
                    const pdfChunks = await parsePdfFile(file, arrayBuffer);
                    allChunks.push(...pdfChunks);
                    break;
                }
                case 'doc':
                case 'docx':
                    // Client-side parsing of .doc/.docx is complex.
                    // For now, we'll log a message and skip content extraction.
                    // A production app might use a server-side parser or a library like mammoth.js.
                    console.warn(`Parsing for .${fileExtension} is not fully implemented. File '${file.name}' was accepted but its content was not extracted.`);
                    // We can add a placeholder chunk to show the file was loaded.
                    allChunks.push({
                        source: file.name,
                        page: 1,
                        paragraph: 1,
                        content: `[Content of ${file.name} is not available for parsing in this version.]`,
                    });
                    break;
                default:
                    console.warn(`Unsupported file type: ${file.name}`);
                    break;
            }
        } catch (error) {
            console.error(`Error parsing file ${file.name}:`, error);
            // Optionally, create a chunk indicating the error
            allChunks.push({
                source: file.name,
                page: 1,
                paragraph: 1,
                content: `[Error processing this file. It may be corrupt or in an unsupported format.]`,
            });
        }
        // Update progress after each file is processed
        onProgress((i + 1) / totalFiles);
    }

    // Assign unique, sequential IDs to all chunks at the end
    // to ensure consistency regardless of async parsing order.
    return allChunks.map((chunk, index) => ({
        ...chunk,
        id: index, // Simple sequential ID
    }));
};