/**
 * ML RAG System API Service
 * 
 * This module provides functions to communicate with the Python backend API.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// --- Types ---

export interface ApiSource {
    index: number;
    title: string;
    url: string | null;
    page: number | null;
    snippet: string;
}

export interface QueryResponse {
    answer: string;
    sources: ApiSource[];
}

export interface HealthResponse {
    status: string;
    document_count: number;
    index_loaded: boolean;
}

export interface TranscribeResponse {
    transcription: string;
}

// --- API Functions ---

/**
 * Check backend health and status
 */
export async function checkHealth(): Promise<HealthResponse> {
    const response = await fetch(`${API_BASE_URL}/health`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        },
    });

    if (!response.ok) {
        throw new Error(`Health check failed: ${response.statusText}`);
    }

    return response.json();
}

/**
 * Query the RAG system with a text question
 */
export async function queryRAG(question: string, sessionId: string = 'default'): Promise<QueryResponse> {
    const response = await fetch(`${API_BASE_URL}/query`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            question,
            session_id: sessionId,
        }),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || `Query failed: ${response.statusText}`);
    }

    return response.json();
}

/**
 * Transcribe audio to text
 */
export async function transcribeAudio(audioBlob: Blob): Promise<string> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');

    const response = await fetch(`${API_BASE_URL}/transcribe`, {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || `Transcription failed: ${response.statusText}`);
    }

    const data: TranscribeResponse = await response.json();
    return data.transcription;
}

/**
 * Clear a chat session
 */
export async function clearSession(sessionId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/session/${sessionId}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        throw new Error(`Failed to clear session: ${response.statusText}`);
    }
}

// --- Image Query ---

export interface ImageQueryResponse {
    answer: string;
    sources: ApiSource[];
    extracted_text: string;
}

/**
 * Query the RAG system with an image
 * Extracts text from the image using OCR and queries the knowledge base
 */
export async function queryWithImage(
    imageFile: File,
    question: string = '',
    sessionId: string = 'default'
): Promise<ImageQueryResponse> {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('question', question);
    formData.append('session_id', sessionId);

    const response = await fetch(`${API_BASE_URL}/query-image`, {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || `Image query failed: ${response.statusText}`);
    }

    return response.json();
}

/**
 * Stream an answer over Server-Sent Events.
 * `onSources` fires once (before tokens), `onToken` for each text chunk.
 */
export async function streamQuery(
    question: string,
    sessionId: string,
    handlers: {
        onSources?: (sources: ApiSource[]) => void;
        onToken: (token: string) => void;
        signal?: AbortSignal;
    }
): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/query/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, session_id: sessionId }),
        signal: handlers.signal,
    });

    if (!response.ok || !response.body) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || `Query failed: ${response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const handleEvent = (raw: string) => {
        let event = 'message';
        let data = '';
        for (const line of raw.split('\n')) {
            if (line.startsWith('event:')) event = line.slice(6).trim();
            else if (line.startsWith('data:')) data += line.slice(5).trim();
        }
        if (!data) return;
        const payload = JSON.parse(data);
        if (event === 'sources') handlers.onSources?.(payload);
        else if (event === 'token') handlers.onToken(payload);
        else if (event === 'error') throw new Error(payload.detail || 'Stream error');
    };

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        events.forEach(handleEvent);
    }
    if (buffer.trim()) handleEvent(buffer);
}
