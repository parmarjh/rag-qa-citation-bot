

export enum MessageRole {
  USER = 'user',
  BOT = 'bot',
}

export interface Citation {
  source: string;
  page: number;
  paragraph: number;
  text: string;
  bookName?: string;
  chapterNumber?: number;
  chapterName?: string;
  writerName?: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  citations?: Citation[];
  isLoading?: boolean;
  isError?: boolean;
  translationError?: boolean;
}

export interface DocumentChunk {
  id: number;
  source: string;
  page: number;
  paragraph: number;
  content: string;
}

/**
 * Represents the cached Inverse Document Frequency data structure.
 * This is pre-calculated by the worker for efficient document retrieval.
 */
export interface IdfCache {
  idfMap: Record<string, number>; // Use a plain object for worker serialization
  docCount: number;
}