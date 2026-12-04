"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { IconClose, IconPhoto, IconSend, IconSpinner, IconVoice, IconVoiceOff } from "@/components/icons";
import { Button } from "@/components/ui/button";
import VoiceWaveform from "./VoiceWaveform";
import { transcribeAudio } from "@/lib/api";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  onSendImageMessage?: (image: File, question: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export default function ChatInput({
  onSendMessage,
  onSendImageMessage,
  isLoading = false,
  disabled = false,
}: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const MAX_CHARS = 4000;
  const charCount = message.length;
  const isOverLimit = charCount > MAX_CHARS;

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
      )}px`;
    }
  }, [message]);

  // Create image preview URL
  useEffect(() => {
    if (selectedImage) {
      const url = URL.createObjectURL(selectedImage);
      setImagePreview(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setImagePreview(null);
    }
  }, [selectedImage]);

  const handleSubmit = useCallback(() => {
    if (isLoading || disabled) return;

    // If image is selected, send as image message
    if (selectedImage && onSendImageMessage) {
      onSendImageMessage(selectedImage, message.trim());
      setSelectedImage(null);
      setMessage("");
      return;
    }

    // Regular text message
    if (message.trim() && !isOverLimit) {
      onSendMessage(message.trim());
      setMessage("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  }, [message, isOverLimit, isLoading, disabled, onSendMessage, onSendImageMessage, selectedImage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setSelectedImage(file);
    }
    // Reset input so same file can be selected again
    e.target.value = "";
  };

  const clearSelectedImage = () => {
    setSelectedImage(null);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setAudioStream(stream);
      setIsRecording(true);

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = async () => {
        setIsTranscribing(true);
        try {
          const audioBlob = new Blob(chunks, { type: 'audio/wav' });
          const transcription = await transcribeAudio(audioBlob);
          setMessage((prev) => prev + transcription);
        } catch (error) {
          console.error("Transcription error:", error);
          setMessage((prev) => prev + "[Transcription failed - please type your question]");
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
    } catch {
      console.error("Error accessing microphone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      audioStream?.getTracks().forEach((track) => track.stop());
      setAudioStream(null);
      setIsRecording(false);
    }
  };

  const canSubmit = selectedImage || (message.trim() && !isOverLimit);

  return (
    <div className="relative">
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImageSelect}
        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
        className="hidden"
      />

      {/* Image preview */}
      {imagePreview && (
        <div className="mb-2 flex items-center gap-3 rounded-xl border border-border bg-card p-2 pr-3">
          <img src={imagePreview} alt="Selected image preview" className="h-14 w-14 rounded-lg object-cover" />
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{selectedImage?.name}</span>
          <button type="button" onClick={clearSelectedImage} aria-label="Remove image" className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
            <IconClose className="h-4 w-4" />
          </button>
        </div>
      )}

      {isRecording && (
        <div className="mb-2 flex items-center justify-center gap-3 rounded-xl border border-border bg-card px-4 py-2 text-sm text-muted-foreground" role="status">
          <VoiceWaveform isRecording={isRecording} audioStream={audioStream} />
          Listening. Release to transcribe.
        </div>
      )}

      <div className="relative flex items-end gap-1.5 rounded-2xl border border-border bg-card p-2 shadow-sm transition-colors focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-foreground/10">
        {/* Voice input button */}
        <Button
          variant="ghost"
          size="icon"
          aria-label={isRecording ? "Release to stop recording" : "Hold to record a question"}
          title="Hold to record"
          className={`shrink-0 h-10 w-10 rounded-xl transition-colors ${isRecording
            ? "bg-destructive/10 text-destructive hover:bg-destructive/20"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onMouseLeave={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
          disabled={disabled}
        >
          {isRecording ? (
            <IconVoiceOff className="h-5 w-5" />
          ) : (
            <IconVoice className="h-5 w-5" />
          )}
        </Button>

        {/* Image upload button */}
        <Button
          variant="ghost"
          size="icon"
          className={`shrink-0 h-10 w-10 rounded-xl transition-colors ${selectedImage
            ? "bg-primary/10 text-primary"
            : "hover:bg-muted"
            }`}
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isLoading}
          title="Ask with an image"
          aria-label="Attach an image"
        >
          <IconPhoto className="h-5 w-5" />
        </Button>

        {/* Textarea */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={selectedImage ? "Add a question about this image (optional)" : "Ask a question"}
            disabled={disabled || isLoading}
            rows={1}
            aria-label="Your question"
            className="w-full resize-none border-0 bg-transparent py-2.5 pr-14 text-[15px] leading-snug text-foreground outline-none placeholder:text-muted-foreground max-h-[200px]"
          />

          {/* Character counter */}
          {charCount > MAX_CHARS * 0.8 && (
            <div className={`absolute bottom-0 right-0 px-2 py-1 text-xs ${isOverLimit ? "text-destructive" : "text-muted-foreground"}`}>
              {charCount}/{MAX_CHARS}
            </div>
          )}
        </div>

        {/* IconSend button */}
        <Button
          onClick={handleSubmit}
          disabled={!canSubmit || isLoading || disabled}
          size="icon"
          aria-label="Send question"
          className="shrink-0 h-10 w-10 rounded-xl"
        >
          {isLoading || isTranscribing ? (
            <IconSpinner className="h-5 w-5 animate-spin" />
          ) : (
            <IconSend className="h-5 w-5" />
          )}
        </Button>
      </div>

      <p className="mt-2 text-center text-xs text-muted-foreground">
        <span className="hidden sm:inline">Enter to send, Shift + Enter for a new line. </span>Answers can be wrong, so check the sources.
      </p>
    </div>
  );
}
