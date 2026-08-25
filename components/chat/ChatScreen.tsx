"use client";

import { useEffect, useRef, useState } from "react";

import {
  ArrowUp,
  ChevronDown,
  Copy,
  FileText,
  Menu,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  User,
  X,
  LogOut,
  Volume2,
  VolumeX,
} from "lucide-react";

import { useRouter } from "next/navigation";

import { API_URL } from "@/lib/api";
import { logout } from "@/lib/auth";
import DocumentsPanel from "./DocumentsPanel";

// ============================================================
// TYPES
// ============================================================

interface UserData {
  id: string;
  email: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface Conversation {
  conversation_id: string;
  title: string;
  user_id?: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================
// PROPS
// ============================================================

interface ChatScreenProps {
  user: UserData;
}

// ============================================================
// SUGGESTIONS
// ============================================================

const suggestions = [
  {
    icon: Sparkles,
    title: "Brainstorm ideas",
    description: "Generate creative ideas for a project",
    prompt: "Help me brainstorm some creative project ideas.",
  },

  {
    icon: FileText,
    title: "Write something",
    description: "Create emails, posts, documents and more",
    prompt: "Help me write a professional document.",
  },

  {
    icon: Sparkles,
    title: "Learn something",
    description: "Explain a complex topic simply",
    prompt: "Explain artificial intelligence in simple terms.",
  },

  {
    icon: MessageSquare,
    title: "Build with code",
    description: "Get help with programming",
    prompt: "Help me build a production-ready application.",
  },
];

// ============================================================
// CHAT SCREEN
// ============================================================

export default function ChatScreen({ user }: ChatScreenProps) {
  const router = useRouter();

  // ==========================================================
  // STATE
  // ==========================================================

  const [messages, setMessages] = useState<Message[]>([]);

  const [input, setInput] = useState("");

  const [conversationId, setConversationId] = useState<string | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [loading, setLoading] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");

  const [showUserMenu, setShowUserMenu] = useState(false);

  const [isRecording, setIsRecording] = useState(false);

  const [transcribing, setTranscribing] = useState(false);

  const [isSpeaking, setIsSpeaking] = useState(false);

  const [accessToken] = useState<string | null>(() =>
    typeof window === "undefined" ? null : localStorage.getItem("access_token"),
  );

  // ==========================================================
  // REFS
  // ==========================================================

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const audioChunksRef = useRef<Blob[]>([]);

  const speechAudioRef = useRef<HTMLAudioElement | null>(null);

  // ==========================================================
  // GET SUPPORTED AUDIO MIME TYPE
  // ==========================================================

  const getSupportedMimeType = () => {
    const types = [
      "audio/mp4",
      "audio/mp4;codecs=mp4a.40.2",
      "audio/webm;codecs=opus",
      "audio/webm",
    ];

    for (const type of types) {
      if (
        typeof MediaRecorder !== "undefined" &&
        MediaRecorder.isTypeSupported(type)
      ) {
        return type;
      }
    }

    return "";
  };

  // ==========================================================
  // TEXT → SPEECH
  // ==========================================================

  const speakText = async (text: string) => {
    if (!text.trim()) {
      return;
    }

    try {
      // Stop previous audio
      if (speechAudioRef.current) {
        speechAudioRef.current.pause();

        speechAudioRef.current.currentTime = 0;

        speechAudioRef.current = null;
      }

      setIsSpeaking(true);

      const token = localStorage.getItem("access_token");

      if (!token) {
        setIsSpeaking(false);

        return;
      }

      const response = await fetch(`${API_URL}/api/voice/speak`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify({
          text: text.trim(),
        }),
      });

      if (response.status === 401) {
        setIsSpeaking(false);

        logout();

        router.push("/login");

        return;
      }

      if (!response.ok) {
        const errorText = await response.text();

        console.error("TTS API error:", errorText);

        throw new Error("Text-to-speech failed");
      }

      const audioBlob = await response.blob();

      if (audioBlob.size === 0) {
        throw new Error("The speech response was empty.");
      }

      const audioUrl = URL.createObjectURL(audioBlob);

      const audio = new Audio(audioUrl);

      speechAudioRef.current = audio;

      audio.onended = () => {
        setIsSpeaking(false);

        speechAudioRef.current = null;

        URL.revokeObjectURL(audioUrl);
      };

      audio.onerror = () => {
        setIsSpeaking(false);

        speechAudioRef.current = null;

        URL.revokeObjectURL(audioUrl);

        console.error("Audio playback failed.");
      };

      await audio.play();
    } catch (error) {
      console.error("Voice playback error:", error);

      setIsSpeaking(false);
    }
  };

  // ==========================================================
  // STOP SPEAKING
  // ==========================================================

  const stopSpeaking = () => {
    if (speechAudioRef.current) {
      speechAudioRef.current.pause();

      speechAudioRef.current.currentTime = 0;

      speechAudioRef.current = null;
    }

    setIsSpeaking(false);
  };

  // ==========================================================
  // TRANSCRIBE AUDIO
  // ==========================================================

  const transcribeAudio = async (audioBlob: Blob, mimeType?: string) => {
    try {
      setTranscribing(true);

      if (audioBlob.size === 0) {
        throw new Error("No audio was recorded. Please try again.");
      }

      const token = localStorage.getItem("access_token");

      if (!token) {
        logout();

        router.push("/login");

        return;
      }

      const formData = new FormData();

      const actualMimeType = mimeType || audioBlob.type || "audio/webm";

      let extension = "webm";

      if (actualMimeType.includes("mp4")) {
        extension = "mp4";
      } else if (actualMimeType.includes("ogg")) {
        extension = "ogg";
      } else if (actualMimeType.includes("wav")) {
        extension = "wav";
      }

      const filename = `recording.${extension}`;

      console.log("Uploading audio:", filename);

      console.log("MIME:", actualMimeType);

      console.log("Size:", audioBlob.size);

      formData.append("audio", audioBlob, filename);

      const response = await fetch(`${API_URL}/api/voice/transcribe`, {
        method: "POST",

        headers: {
          Authorization: `Bearer ${token}`,
        },

        body: formData,
      });

      if (response.status === 401) {
        logout();

        router.push("/login");

        return;
      }

      if (!response.ok) {
        const errorBody = await response.text();

        let detail = errorBody;

        try {
          const parsed = JSON.parse(errorBody) as {
            detail?: unknown;
          };

          if (typeof parsed.detail === "string") {
            detail = parsed.detail;
          }
        } catch {
          // Ignore non-JSON response
        }

        throw new Error(
          `Transcription failed (${response.status})${
            detail ? `: ${detail}` : ""
          }`,
        );
      }

      const data = await response.json();

      const text = data.text?.trim();

      if (!text) {
        return;
      }

      // Put transcription in input
      setInput(text);

      // Automatically send
      await sendMessage(text);
    } catch (error) {
      console.error("Transcription error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to transcribe the recording.",
      );
    } finally {
      setTranscribing(false);
    }
  };

  // ==========================================================
  // LOAD CONVERSATIONS
  // ==========================================================

  const loadConversations = async (): Promise<Conversation[]> => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      return [];
    }

    const response = await fetch(`${API_URL}/api/conversations`, {
      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`,
      },

      cache: "no-store",
    });

    if (response.status === 401) {
      logout();

      router.push("/login");

      return [];
    }

    if (!response.ok) {
      throw new Error("Failed to load conversations");
    }

    const data = await response.json();

    return data.conversations ?? [];
  };

  // ==========================================================
  // RECORDING
  // ==========================================================

  const toggleRecording = async () => {
    // --------------------------------------------
    // STOP RECORDING
    // --------------------------------------------

    if (isRecording) {
      mediaRecorderRef.current?.stop();

      setIsRecording(false);

      return;
    }

    // --------------------------------------------
    // BROWSER CHECK
    // --------------------------------------------

    if (
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      alert(
        "Voice input requires a supported browser over HTTPS or localhost.",
      );

      return;
    }

    try {
      // ------------------------------------------
      // MICROPHONE
      // ------------------------------------------

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      // ------------------------------------------
      // MIME TYPE
      // ------------------------------------------

      const supportedMimeType = getSupportedMimeType();

      console.log("Selected MIME type:", supportedMimeType);

      // ------------------------------------------
      // MEDIA RECORDER
      // ------------------------------------------

      const mediaRecorder = supportedMimeType
        ? new MediaRecorder(stream, {
            mimeType: supportedMimeType,
          })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;

      audioChunksRef.current = [];

      // ------------------------------------------
      // AUDIO CHUNKS
      // ------------------------------------------

      mediaRecorder.ondataavailable = (event) => {
        console.log("Audio chunk:", event.data.type, event.data.size);

        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      // ------------------------------------------
      // STOP
      // ------------------------------------------

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());

        const finalMimeType =
          mediaRecorder.mimeType || supportedMimeType || "audio/webm";

        const audioBlob = new Blob(audioChunksRef.current, {
          type: finalMimeType,
        });

        console.log("FINAL AUDIO");

        console.log("type:", audioBlob.type);

        console.log("size:", audioBlob.size);

        await transcribeAudio(audioBlob, finalMimeType);
      };

      // ------------------------------------------
      // START
      // ------------------------------------------

      mediaRecorder.start();

      setIsRecording(true);
    } catch (error) {
      console.error("Microphone error:", error);

      if (error instanceof DOMException && error.name === "NotAllowedError") {
        alert(
          "Microphone permission was denied. Please allow microphone access.",
        );
      } else if (
        error instanceof DOMException &&
        error.name === "NotFoundError"
      ) {
        alert("No microphone was found.");
      } else {
        alert("Unable to access microphone.");
      }
    }
  };

  // ==========================================================
  // INITIAL CONVERSATIONS
  // ==========================================================

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const data = await loadConversations();

        if (!cancelled) {
          setConversations(data);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load conversations:", error);
        }
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  // ==========================================================
  // CLEANUP AUDIO
  // ==========================================================

  useEffect(() => {
    return () => {
      if (speechAudioRef.current) {
        speechAudioRef.current.pause();

        speechAudioRef.current = null;
      }
    };
  }, []);

  // ==========================================================
  // NEW CHAT
  // ==========================================================

  const newChat = () => {
    stopSpeaking();

    setMessages([]);

    setConversationId(null);

    setInput("");

    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  // ==========================================================
  // OPEN CONVERSATION
  // ==========================================================

  const openConversation = async (id: string) => {
    try {
      setLoading(true);

      const token = localStorage.getItem("access_token");

      const response = await fetch(
        `${API_URL}/api/conversations/${id}/messages`,
        {
          method: "GET",

          headers: {
            Authorization: `Bearer ${token}`,
          },

          cache: "no-store",
        },
      );

      if (response.status === 401) {
        logout();

        router.push("/login");

        return;
      }

      if (!response.ok) {
        throw new Error("Failed to load conversation");
      }

      const data = await response.json();

      const loadedMessages: Message[] = (data.messages ?? []).map(
        (
          message: {
            role: "user" | "assistant";
            content: string;
          },

          index: number,
        ) => ({
          id: `${id}-${index}`,

          role: message.role,

          content: message.content,
        }),
      );

      setMessages(loadedMessages);

      setConversationId(id);

      if (window.innerWidth < 768) {
        setSidebarOpen(false);
      }
    } catch (error) {
      console.error("Failed to open conversation:", error);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // SEND MESSAGE
  // ==========================================================

  const sendMessage = async (customPrompt?: string) => {
    const message = (customPrompt ?? input).trim();

    if (!message || loading) {
      return;
    }

    // --------------------------------------------
    // Stop current speech
    // --------------------------------------------

    stopSpeaking();

    // --------------------------------------------
    // Clear input
    // --------------------------------------------

    setInput("");

    setLoading(true);

    // --------------------------------------------
    // USER MESSAGE
    // --------------------------------------------

    const userMessage: Message = {
      id: `${Date.now()}-user`,

      role: "user",

      content: message,
    };

    setMessages((previous) => [...previous, userMessage]);

    try {
      // ------------------------------------------
      // TOKEN
      // ------------------------------------------

      const token = localStorage.getItem("access_token");

      if (!token) {
        logout();

        router.push("/login");

        return;
      }

      // ------------------------------------------
      // STREAM REQUEST
      // ------------------------------------------

      const response = await fetch(`${API_URL}/api/chat/stream`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify({
          conversation_id: conversationId,

          message: message,
        }),
      });

      // ------------------------------------------
      // AUTH ERROR
      // ------------------------------------------

      if (response.status === 401) {
        logout();

        router.push("/login");

        return;
      }

      if (!response.ok) {
        const errorText = await response.text();

        console.error("Chat API error:", errorText);

        throw new Error("Failed to send message");
      }

      if (!response.body) {
        throw new Error("Streaming is not supported");
      }

      // ------------------------------------------
      // CONVERSATION ID
      // ------------------------------------------

      const newConversationId = response.headers.get("x-conversation-id");

      if (newConversationId) {
        setConversationId(newConversationId);
      }

      // ------------------------------------------
      // ASSISTANT MESSAGE
      // ------------------------------------------

      const assistantMessageId = `${Date.now()}-assistant`;

      setMessages((previous) => [
        ...previous,

        {
          id: assistantMessageId,

          role: "assistant",

          content: "",
        },
      ]);

      // ------------------------------------------
      // STREAM READER
      // ------------------------------------------

      const reader = response.body.getReader();

      const decoder = new TextDecoder();

      // ------------------------------------------
      // READ STREAM
      // ------------------------------------------

      while (true) {
        const { value, done } = await reader.read();

        if (done) {
          break;
        }

        const chunk = decoder.decode(value, {
          stream: true,
        });

        setMessages((previous) =>
          previous.map((message) =>
            message.id === assistantMessageId
              ? {
                  ...message,

                  content: message.content + chunk,
                }
              : message,
          ),
        );
      }

      // ------------------------------------------
      // FLUSH DECODER
      // ------------------------------------------

      const finalChunk = decoder.decode();

      if (finalChunk) {
        setMessages((previous) =>
          previous.map((message) =>
            message.id === assistantMessageId
              ? {
                  ...message,

                  content: message.content + finalChunk,
                }
              : message,
          ),
        );
      }

      // ------------------------------------------
      // REFRESH SIDEBAR
      // ------------------------------------------

      const updatedConversations = await loadConversations();

      setConversations(updatedConversations);
    } catch (error) {
      console.error("Streaming error:", error);

      setMessages((previous) => [
        ...previous,

        {
          id: `${Date.now()}-error`,

          role: "assistant",

          content:
            "Sorry, I couldn't connect to the AI service. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // COPY MESSAGE
  // ==========================================================

  const copyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (error) {
      console.error("Failed to copy message:", error);
    }
  };

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout = () => {
    stopSpeaking();

    logout();

    router.push("/login");
  };

  // ==========================================================
  // FILTER CONVERSATIONS
  // ==========================================================

  const filteredConversations = conversations.filter((conversation) =>
    conversation.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="flex h-screen overflow-hidden bg-white text-gray-900">
      {/* ================================================== */}
      {/* MOBILE OVERLAY */}
      {/* ================================================== */}

      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-black/20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ================================================== */}
      {/* SIDEBAR */}
      {/* ================================================== */}

      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          flex w-[280px] flex-col
          border-r border-gray-200
          bg-[#f8f9fa]
          transition-transform duration-200
          md:relative md:translate-x-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}>
        {/* SIDEBAR HEADER */}

        <div className="flex items-center justify-between px-4 py-4">
          <button
            onClick={newChat}
            className="flex flex-1 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition hover:bg-gray-200">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-white">
              <Sparkles size={16} />
            </div>

            <span>AI Workspace</span>
          </button>

          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-2 rounded-lg p-2 hover:bg-gray-200 md:hidden">
            <X size={18} />
          </button>
        </div>

        {/* NEW CHAT */}

        <div className="px-3 pb-3">
          <button
            onClick={newChat}
            className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium shadow-sm transition hover:bg-gray-50">
            <Plus size={18} />
            New chat
          </button>
        </div>

        {/* SEARCH */}

        <div className="px-3 pb-4">
          <div className="flex items-center gap-2 rounded-xl bg-gray-200/70 px-3 py-2.5">
            <Search size={17} className="text-gray-500" />

            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search conversations"
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500"
            />
          </div>
        </div>

        {/* CONVERSATIONS */}

        <div className="flex-1 overflow-y-auto px-3">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
            Recent
          </p>

          {filteredConversations.length === 0 ? (
            <div className="px-3 py-6 text-center">
              <MessageSquare size={22} className="mx-auto mb-2 text-gray-300" />

              <p className="text-xs text-gray-400">
                {searchQuery
                  ? "No conversations found."
                  : "Your conversations will appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredConversations.map((conversation) => (
                <button
                  key={conversation.conversation_id}
                  onClick={() => openConversation(conversation.conversation_id)}
                  className={`
                      flex w-full items-center
                      gap-3 rounded-lg
                      px-3 py-2.5
                      text-left text-sm
                      transition
                      ${
                        conversation.conversation_id === conversationId
                          ? "bg-gray-200"
                          : "hover:bg-gray-200"
                      }
                    `}>
                  <MessageSquare size={16} className="shrink-0 text-gray-500" />

                  <span className="truncate">{conversation.title}</span>
                </button>
              ))}
            </div>
          )}

          {accessToken && (
            <div className="border-t border-gray-200 py-4">
              <DocumentsPanel token={accessToken} />
            </div>
          )}
        </div>

        {/* USER */}

        <div className="relative border-t border-gray-200 p-3">
          {showUserMenu && (
            <div className="absolute bottom-[72px] left-3 right-3 rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
              <div className="border-b border-gray-100 px-3 py-2">
                <p className="truncate text-sm font-medium">{user.email}</p>

                <p className="text-xs text-gray-500">Account</p>
              </div>

              <button
                onClick={handleLogout}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                <LogOut size={16} />
                Sign out
              </button>
            </div>
          )}

          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 hover:bg-gray-200">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-900 text-white">
              <User size={17} />
            </div>

            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-medium">{user.email}</p>

              <p className="text-xs text-gray-500">Free plan</p>
            </div>

            <MoreHorizontal size={18} className="text-gray-500" />
          </button>
        </div>
      </aside>

      {/* ================================================== */}
      {/* MAIN */}
      {/* ================================================== */}

      <main className="flex min-w-0 flex-1 flex-col">
        {/* HEADER */}

        <header className="flex h-14 items-center justify-between border-b border-gray-100 px-4 md:px-6">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-gray-100 md:hidden">
              <Menu size={20} />
            </button>

            <button className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium hover:bg-gray-100">
              AI Workspace
              <ChevronDown size={15} />
            </button>
          </div>

          <div className="flex items-center gap-1">
            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                title="Stop speaking"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100">
                <VolumeX size={18} />

                <span className="hidden sm:inline">Stop</span>
              </button>
            )}

            <button className="rounded-lg p-2 hover:bg-gray-100">
              <MoreHorizontal size={20} />
            </button>
          </div>
        </header>

        {/* CHAT */}

        <section className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <EmptyState onPrompt={sendMessage} />
          ) : (
            <div className="mx-auto w-full max-w-3xl px-4 py-8 md:px-6">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onCopy={copyMessage}
                  onSpeak={speakText}
                />
              ))}

              {loading && (
                <div className="mt-6 flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-white">
                    <Sparkles size={15} />
                  </div>

                  <div className="flex items-center gap-1 pt-2">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" />

                    <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:100ms]" />

                    <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:200ms]" />
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* INPUT */}

        <div className="px-4 pb-5 pt-2 md:px-6">
          <div className="mx-auto max-w-3xl">
            <div className="relative rounded-2xl border border-gray-300 bg-white shadow-sm transition focus-within:border-gray-400 focus-within:shadow-md">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") {
                    return;
                  }

                  if (event.shiftKey) {
                    return;
                  }

                  event.preventDefault();

                  const value = event.currentTarget.value.trim();

                  if (!value || loading) {
                    return;
                  }

                  sendMessage();
                }}
                rows={1}
                placeholder={
                  transcribing
                    ? "Transcribing..."
                    : isRecording
                      ? "Listening..."
                      : "Message AI Workspace..."
                }
                disabled={transcribing}
                className="min-h-[54px] w-full resize-none bg-transparent px-4 pb-12 pt-4 text-[15px] outline-none placeholder:text-gray-400"
              />

              {/* COMPOSER */}

              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Attach file"
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900">
                    <Paperclip size={18} />
                  </button>

                  {/* MICROPHONE */}

                  <button
                    type="button"
                    title={isRecording ? "Stop recording" : "Voice input"}
                    onClick={toggleRecording}
                    disabled={transcribing || loading}
                    className={`
                      rounded-lg p-2 transition

                      ${
                        isRecording
                          ? "bg-red-100 text-red-600"
                          : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                      }

                      ${transcribing ? "cursor-not-allowed opacity-50" : ""}
                    `}>
                    <Mic
                      size={18}
                      className={isRecording ? "animate-pulse" : ""}
                    />
                  </button>

                  {/* TRANSCRIBING */}

                  {transcribing && (
                    <span className="ml-1 text-xs text-gray-500">
                      Transcribing...
                    </span>
                  )}

                  {/* SPEAKING */}

                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      title="Stop AI speech"
                      className="ml-1 flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-gray-600 hover:bg-gray-100">
                      <Volume2 size={14} className="animate-pulse" />
                      Speaking
                    </button>
                  )}
                </div>

                {/* SEND */}

                <button
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || loading}
                  title="Send message"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-black text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400">
                  <ArrowUp size={18} />
                </button>
              </div>
            </div>

            <p className="mt-2 text-center text-[11px] text-gray-400">
              AI Workspace can make mistakes. Check important information.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ onPrompt }: { onPrompt: (prompt: string) => void }) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col items-center justify-center px-5 py-16">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-white shadow-sm">
        <Sparkles size={25} />
      </div>

      <h2 className="text-center text-3xl font-semibold tracking-tight md:text-4xl">
        How can I help you?
      </h2>

      <p className="mt-3 max-w-xl text-center text-sm leading-6 text-gray-500 md:text-base">
        Ask questions, create content, write code, analyze information, or
        explore ideas with your AI assistant.
      </p>

      <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
        {suggestions.map((suggestion) => {
          const Icon = suggestion.icon;

          return (
            <button
              key={suggestion.title}
              onClick={() => onPrompt(suggestion.prompt)}
              className="group rounded-2xl border border-gray-200 bg-white p-4 text-left transition hover:border-gray-300 hover:shadow-sm">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 group-hover:bg-gray-200">
                <Icon size={18} />
              </div>

              <p className="text-sm font-medium">{suggestion.title}</p>

              <p className="mt-1 text-xs leading-5 text-gray-500">
                {suggestion.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// MESSAGE BUBBLE
// ============================================================

function MessageBubble({
  message,
  onCopy,
  onSpeak,
}: {
  message: Message;

  onCopy: (content: string) => void;

  onSpeak: (content: string) => void;
}) {
  const isUser = message.role === "user";

  return (
    <div className="group mb-8">
      <div className="flex gap-3">
        {/* AVATAR */}

        <div
          className={`
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-full

            ${isUser ? "bg-gray-200 text-gray-700" : "bg-black text-white"}
          `}>
          {isUser ? <User size={15} /> : <Sparkles size={15} />}
        </div>

        {/* CONTENT */}

        <div className="min-w-0 flex-1">
          <div className="mb-1 text-xs font-semibold text-gray-500">
            {isUser ? "You" : "AI Workspace"}
          </div>

          <div className="whitespace-pre-wrap text-[15px] leading-7 text-gray-800">
            {message.content}
          </div>

          {/* ACTIONS */}

          {!isUser && message.content && (
            <div className="mt-3 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
              {/* COPY */}

              <button
                title="Copy"
                onClick={() => onCopy(message.content)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900">
                <Copy size={15} />
              </button>

              {/* SPEAK */}

              <button
                title="Read aloud"
                onClick={() => onSpeak(message.content)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900">
                <Volume2 size={15} />
              </button>

              {/* REGENERATE */}

              <button
                title="Regenerate"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900">
                <RefreshCw size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
