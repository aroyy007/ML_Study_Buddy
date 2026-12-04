"use client";

import React, { useState, useCallback, useRef } from "react";
import { Toaster, toast } from "sonner";
import { ThemeProvider } from "@/context/ThemeContext";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import ChatInterface from "@/components/ChatInterface";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { useChatStorage } from "@/hooks/useChatStorage";
import { Message, Source } from "@/components/MessageBubble";
import { streamQuery, queryWithImage, clearSession, ApiSource } from "@/lib/api";

const BACKEND_DOWN_MESSAGE = (question: string) => `⚠️ **Unable to reach the backend**

Please make sure the API is running and reachable (locally: \`cd backend && python run.py\`, with \`GROQ_API_KEY\` set in \`backend/.env\`).

**Your question was:** "${question}"`;

const toSources = (sources: ApiSource[]): Source[] | undefined =>
    sources.length > 0 ? sources : undefined;

function MLStudyBuddyApp() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

    const {
        sessions,
        currentSessionId,
        messages,
        isLoaded,
        createNewChat,
        ensureSession,
        addMessage,
        updateLastMessage,
        removeLastMessages,
        deleteSession,
        selectSession,
    } = useChatStorage();

    const messagesRef = useRef<Message[]>([]);
    messagesRef.current = messages;

    const handleSendMessage = useCallback(
        async (content: string) => {
            // Resolve the session synchronously so the backend sees a stable, per-chat id
            const sessionId = ensureSession();

            addMessage({
                id: `msg-${Date.now()}`,
                role: "user",
                content,
                timestamp: new Date(),
            });
            setIsGenerating(true);

            // Empty assistant message that fills in as tokens stream
            addMessage({
                id: `msg-${Date.now() + 1}`,
                role: "assistant",
                content: "",
                timestamp: new Date(),
                isStreaming: true,
            });

            let text = "";
            let flushTimer: ReturnType<typeof setTimeout> | null = null;
            const flush = () => {
                flushTimer = null;
                updateLastMessage({ content: text }, false);
            };

            try {
                await streamQuery(content, sessionId, {
                    onSources: (sources) => updateLastMessage({ sources: toSources(sources) }, false),
                    onToken: (token) => {
                        text += token;
                        if (!flushTimer) flushTimer = setTimeout(flush, 40);
                    },
                });
                if (flushTimer) clearTimeout(flushTimer);
                updateLastMessage({ content: text || "_(empty response)_", isStreaming: false });
            } catch (error) {
                if (flushTimer) clearTimeout(flushTimer);
                console.error("Error generating response:", error);
                const reason = error instanceof Error ? error.message : "";
                const failedToFetch = error instanceof TypeError;
                updateLastMessage({
                    content: text
                        ? `${text}\n\n_(response interrupted)_`
                        : failedToFetch
                        ? BACKEND_DOWN_MESSAGE(content)
                        : `⚠️ ${reason || "Failed to generate a response."}`,
                    isStreaming: false,
                });
                toast.error("Failed to generate response", { description: reason || "Please try again." });
            } finally {
                setIsGenerating(false);
            }
        },
        [ensureSession, addMessage, updateLastMessage]
    );

    const handleImageMessage = useCallback(
        async (image: File, question: string) => {
            const sessionId = ensureSession();
            // Create user message showing they sent an image
            const userContent = question
                ? `📷 [Image: ${image.name}]\n\n${question}`
                : `📷 [Image: ${image.name}] - Analyze this image`;

            const userMessage: Message = {
                id: `msg-${Date.now()}`,
                role: "user",
                content: userContent,
                timestamp: new Date(),
            };

            addMessage(userMessage);
            setIsGenerating(true);

            try {
                // Send image to backend for OCR + RAG query
                const response = await queryWithImage(image, question, sessionId);

                // Build response content with extracted text info
                let content = response.answer;
                if (response.extracted_text) {
                    content = `**Extracted text from image:**\n> ${response.extracted_text.substring(0, 200)}${response.extracted_text.length > 200 ? '...' : ''}\n\n---\n\n${response.answer}`;
                }

                const sources = toSources(response.sources);

                const assistantMessage: Message = {
                    id: `msg-${Date.now() + 1}`,
                    role: "assistant",
                    content,
                    timestamp: new Date(),
                    sources,
                };

                addMessage(assistantMessage);
                toast.success("Image analyzed!", {
                    description: "AI has processed your image query.",
                    duration: 2000,
                });
            } catch (error) {
                console.error("Error processing image:", error);
                toast.error("Failed to process image", {
                    description: "Please try again with a different image.",
                });
            } finally {
                setIsGenerating(false);
            }
        },
        [ensureSession, addMessage]
    );

    const handleRegenerate = useCallback(() => {
        const list = messagesRef.current;
        const lastUser = [...list].reverse().find((m) => m.role === "user");
        if (!lastUser) return;
        // Remove the old answer and the question, then ask again so nothing is duplicated
        const last = list[list.length - 1];
        removeLastMessages(last.role === "assistant" ? 2 : 1);
        handleSendMessage(lastUser.content);
    }, [removeLastMessages, handleSendMessage]);

    const handleNewChat = useCallback(() => {
        createNewChat();
        setSidebarOpen(false);
    }, [createNewChat]);

    const handleSelectSession = useCallback(
        (id: string) => {
            selectSession(id);
            setSidebarOpen(false);
        },
        [selectSession]
    );


    const handleDeleteSession = useCallback(
        (id: string) => {
            deleteSession(id);
            clearSession(id).catch(() => {});
            toast.info("Conversation deleted");
        },
        [deleteSession]
    );

    const handleToggleSidebar = useCallback(() => {
        setSidebarCollapsed((prev) => !prev);
    }, []);

    if (!isLoaded) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="flex h-dvh flex-col bg-background">
            <Header
                onMenuClick={() => setSidebarOpen(true)}
                sidebarCollapsed={sidebarCollapsed}
                onToggleSidebar={handleToggleSidebar}
            />

            <div className="flex min-h-0 flex-1">
                <Sidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    sessions={sessions}
                    currentSessionId={currentSessionId}
                    onNewChat={handleNewChat}
                    onSelectSession={handleSelectSession}
                    onDeleteSession={handleDeleteSession}
                    isCollapsed={sidebarCollapsed}
                />

                <main className="min-w-0 flex-1">
                    <ChatInterface
                        sessionId={currentSessionId}
                        messages={messages}
                        onSendMessage={handleSendMessage}
                        onSendImageMessage={handleImageMessage}
                        onRegenerate={handleRegenerate}
                        isGenerating={isGenerating}
                    />
                </main>
            </div>

            <Toaster position="top-right" />
        </div>
    );
}

export default function ChatPage() {
    return (
        <ThemeProvider>
            <MLStudyBuddyApp />
        </ThemeProvider>
    );
}
