import { GoogleGenAI } from "@google/genai";
import type { DocumentChunk, Citation, IdfCache } from '../types';

// Per coding guidelines, the API key is sourced from process.env.API_KEY
// and is assumed to be pre-configured and available in the execution environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });


// --- TF-IDF and Cosine Similarity Implementation ---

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
 * Calculates the Term Frequency (TF) for a given set of tokens.
 * @param tokens An array of words from a document or query.
 * @returns A map of term to its normalized frequency.
 */
const calculateTf = (tokens: string[]): Map<string, number> => {
  const tfMap = new Map<string, number>();
  const totalTokens = tokens.length;
  if (totalTokens === 0) return tfMap;

  tokens.forEach(token => {
    tfMap.set(token, (tfMap.get(token) || 0) + 1);
  });

  // Normalize by dividing by the total number of tokens.
  tfMap.forEach((count, token) => {
    tfMap.set(token, count / totalTokens);
  });

  return tfMap;
};

/**
 * Retrieves the most relevant document chunks for a query using a pre-calculated IDF cache.
 * @param query The user's query.
 * @param documents The list of all document chunks.
 * @param idfCache The pre-computed IDF cache from the processing worker.
 * @returns A promise that resolves to an array of the most relevant document chunks.
 */
export const retrieveDocuments = async (query: string, documents: DocumentChunk[], idfCache: IdfCache): Promise<DocumentChunk[]> => {
    if (documents.length === 0) {
        return [];
    }

    const { idfMap } = idfCache;

    // Step 1: Process the query.
    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) {
        return [];
    }
    const queryTf = calculateTf(queryTokens);
    
    // Step 2: Score each document against the query using Cosine Similarity.
    const scoredDocs = documents.map(doc => {
        const docTokens = tokenize(doc.content);
        const docTf = calculateTf(docTokens);
        
        // --- Calculate Cosine Similarity on the fly ---
        let dotProduct = 0;
        let magnitudeQuery = 0;
        let magnitudeDoc = 0;

        const combinedTokens = new Set([...queryTokens, ...docTokens]);

        combinedTokens.forEach(token => {
            // Use the pre-calculated IDF score from the cache.
            const idf = idfMap[token] || 1; 
            
            const tfIdfQuery = (queryTf.get(token) || 0) * idf;
            const tfIdfDoc = (docTf.get(token) || 0) * idf;
            
            dotProduct += tfIdfQuery * tfIdfDoc;
            magnitudeQuery += tfIdfQuery * tfIdfQuery;
            magnitudeDoc += tfIdfDoc * tfIdfDoc;
        });
        
        magnitudeQuery = Math.sqrt(magnitudeQuery);
        magnitudeDoc = Math.sqrt(magnitudeDoc);

        let score = 0;
        if (magnitudeQuery > 0 && magnitudeDoc > 0) {
            score = dotProduct / (magnitudeQuery * magnitudeDoc);
        }
        
        return { ...doc, score };
    });

    // Step 3: Filter, sort, and return the top N results.
    const topN = 5;
    const relevantDocs = scoredDocs
        .filter(doc => doc.score > 0.01) // Use a small threshold to filter out noise.
        .sort((a, b) => b.score - a.score)
        .slice(0, topN);
    
    return relevantDocs;
};


/**
 * Generates an answer using the Gemini model based on the user's query and relevant documents.
 * @param query The user's query.
 * @param relevantDocs The document chunks to use as context.
 * @returns A promise that resolves to an object containing the answer and citations.
 */
export const generateAnswer = async (query: string, relevantDocs: DocumentChunk[]): Promise<{ answer: string; citations: Citation[] }> => {
    // Construct the context string from the relevant documents.
    // Each document is clearly marked with a Source ID for citation purposes.
    const context = relevantDocs.map(doc => 
        `Source ID: S${doc.id}\nSource File: ${doc.source}\nPage: ${doc.page}\nParagraph: ${doc.paragraph}\nContent: ${doc.content}\n---`
    ).join('\n\n');

    // System instruction to guide the model's behavior for citation-backed Q&A.
    const systemInstruction = `You are a helpful AI assistant specialized in answering questions based on provided documents.
Your task is to answer the user's question using ONLY the information from the document excerpts below.
Do not use any external knowledge.
When you use information from a document, you MUST cite it. To cite, add [citation:S<ID>] at the end of the sentence or paragraph that contains the information, where <ID> is the Source ID of the document excerpt.
For example, if you use information from the source with ID S15, you would write "The sky is blue [citation:S15]".
You can include multiple citations in a single sentence if needed, like "The sun is bright [citation:S12] and hot [citation:S14]".
If the provided documents do not contain the answer, you must state that you cannot answer based on the given information.
Be concise and directly answer the question. Do not start your answer with phrases like "Based on the provided documents...".`;

    const prompt = `Here are the relevant document excerpts:\n\n${context}\n\nUser Question: "${query}"`;
    
    // Using the recommended model for general text tasks as per guidelines.
    const modelName = 'gemini-2.5-flash';

    try {
        const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
                systemInstruction: systemInstruction,
                // Setting a lower temperature for more factual, less creative answers.
                temperature: 0.3,
            },
        });

        // Per guidelines, access the generated text directly from the .text property.
        const rawAnswer = response.text;

        // Parse the answer to extract citations and clean the text.
        const citationRegex = /\[citation:S(\d+)\]/g;
        const citationsMap: Map<number, Citation> = new Map();
        
        // Replace citation markers and populate the citations map.
        const cleanedAnswer = rawAnswer.replace(citationRegex, (match, idStr) => {
            const id = parseInt(idStr, 10);
            const doc = relevantDocs.find(d => d.id === id);
            
            if (doc && !citationsMap.has(id)) {
                const citation: Citation = {
                    source: doc.source,
                    page: doc.page,
                    paragraph: doc.paragraph,
                    text: doc.content, 
                };
                citationsMap.set(id, citation);
            }
            // The citation marker is removed from the final text displayed to the user.
            return ''; 
        }).trim();

        const citations = Array.from(citationsMap.values());

        return {
            answer: cleanedAnswer,
            citations: citations,
        };
    } catch (error) {
        console.error('Error generating answer from Gemini:', error);
        throw new Error('Failed to generate answer due to an API error.');
    }
};
