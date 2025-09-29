// This is a Web Worker, which runs in a separate background thread.
// It handles the heavy lifting of parsing and indexing documents so the UI doesn't freeze.

import { parseFilesToChunks } from '../utils/documentParser';
import type { DocumentChunk, IdfCache } from '../types';

/**
 * A simple tokenizer that converts text to lowercase and splits by non-word characters.
 * Filters out short words which are often stop words.
 * @param text The input string.
 * @returns An array of tokens.
 */
const tokenize = (text: string): string[] => {
    return text.toLowerCase().split(/\W+/).filter(word => word.length > 2);
};

/**
 * Builds the Inverse Document Frequency (IDF) map for a set of documents.
 * This is an expensive computation that is well-suited for a worker.
 * @param documents The list of all document chunks.
 * @returns An IdfCache object containing the IDF map and document count.
 */
const buildIdfCache = (documents: DocumentChunk[]): IdfCache => {
  const docCount = documents.length;
  const docFrequencies = new Map<string, number>();

  // Calculate document frequency (DF) for each term.
  documents.forEach(doc => {
    const uniqueTokens = new Set(tokenize(doc.content));
    uniqueTokens.forEach(token => {
      docFrequencies.set(token, (docFrequencies.get(token) || 0) + 1);
    });
  });

  // Calculate the IDF for each term.
  const idfMap = new Map<string, number>();
  docFrequencies.forEach((df, token) => {
    const idf = Math.log((docCount + 1) / (df + 1)) + 1;
    idfMap.set(token, idf);
  });
  
  // Convert Map to a plain object for serialization before sending to the main thread.
  const idfMapObject: Record<string, number> = Object.fromEntries(idfMap);

  return { idfMap: idfMapObject, docCount };
};


// The main entry point for the worker. It listens for messages from the main thread.
self.onmessage = async (event: MessageEvent<{ files: File[] }>) => {
  const { files } = event.data;

  try {
    // 1. Parse all files into chunks, sending progress updates back.
    const chunks = await parseFilesToChunks(files, (progress) => {
      self.postMessage({ type: 'progress', progress });
    });

    // 2. Notify the main thread that we're starting the indexing step.
    self.postMessage({ type: 'status', status: 'Indexing documents...' });
    const idfCache = buildIdfCache(chunks);

    // 3. Send the final, complete result back to the main thread.
    self.postMessage({ type: 'result', chunks, idfCache });
    
  } catch (error) {
    console.error('Error in processing worker:', error);
    self.postMessage({ type: 'error', error: (error as Error).message });
  }
};
