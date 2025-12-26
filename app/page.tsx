'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type Role = "user" | "assistant";

type VideoItem = {
  title: string;
  url: string;
  description?: string;
  thumbnail?: string;
};

type Message = {
  id: string;
  role: Role;
  content: string;
  videos?: VideoItem[];
};

const createId = () => crypto.randomUUID();

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: createId(),
      role: "assistant",
      content:
        "Hi! Tell me what videos you need, and I'll run the n8n workflow to grab them for you."
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMessage: Message = {
      id: createId(),
      role: "user",
      content: trimmed
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          conversation: messages.map(({ role, content }) => ({ role, content })).concat({ role: "user", content: trimmed })
        })
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const payload = (await response.json()) as {
        reply: string;
        videos?: VideoItem[];
      };

      const assistantMessage: Message = {
        id: createId(),
        role: "assistant",
        content: payload.reply ?? "Workflow complete.",
        videos: payload.videos?.length ? payload.videos : undefined
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const fallback: Message = {
        id: createId(),
        role: "assistant",
        content:
          error instanceof Error
            ? `I ran into a problem talking to n8n: ${error.message}`
            : "I could not reach the n8n workflow. Please try again."
      };
      setMessages((prev) => [...prev, fallback]);
    } finally {
      setIsLoading(false);
    }
  };

  const canSubmit = useMemo(
    () => Boolean(input.trim()) && !isLoading,
    [input, isLoading]
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-8">
        <header className="pb-6">
          <h1 className="text-3xl font-semibold sm:text-4xl">
            n8n Video Grabber Bot
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
            Describe the videos you want and I will trigger your n8n workflow to
            discover, collect, and deliver them back here with handy previews.
          </p>
        </header>

        <section className="flex flex-1 flex-col gap-6 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/50 shadow-xl backdrop-blur">
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-8">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="loading-dot" aria-label="Workflow running">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-800 bg-slate-900/60 p-6 shadow-inner"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="sr-only" htmlFor="message">
                Message
              </label>
              <textarea
                id="message"
                className="w-full resize-none rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 shadow focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40 sm:text-base"
                rows={3}
                placeholder="E.g. Find the latest drone footage of Tokyo at night..."
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center justify-center rounded-2xl bg-sky-500 px-6 py-3 text-sm font-medium text-white shadow transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-600"
              >
                {isLoading ? "Running..." : "Send"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <article
      className={`relative flex max-w-3xl flex-col gap-3 rounded-3xl border px-6 py-4 text-sm shadow-lg sm:text-base ${
        isUser
          ? "ml-auto border-sky-500/40 bg-sky-500/10 text-sky-100"
          : "border-slate-700 bg-slate-900/80 text-slate-100"
      }`}
    >
      <header className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-slate-400 sm:text-sm">
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
            isUser ? "bg-sky-500 text-white" : "bg-slate-700 text-slate-100"
          }`}
        >
          {isUser ? "You" : "Bot"}
        </span>
        <span>{isUser ? "Prompt" : "Workflow Response"}</span>
      </header>
      <p className="whitespace-pre-line leading-relaxed">{message.content}</p>
      {!!message.videos?.length && (
        <VideoGallery videos={message.videos} />
      )}
    </article>
  );
}

function VideoGallery({ videos }: { videos: VideoItem[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {videos.map((video) => (
        <a
          key={video.url}
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group overflow-hidden rounded-2xl border border-slate-700 bg-slate-950/60 shadow transition hover:border-sky-400/60 hover:shadow-sky-500/20"
        >
          <div className="aspect-video w-full overflow-hidden bg-slate-800">
            {video.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element -- Using native img keeps setup simple without Image config.
              <img
                src={video.thumbnail}
                alt={video.title}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-300">
                No thumbnail
              </div>
            )}
          </div>
          <div className="space-y-1 p-4">
            <h3 className="text-sm font-semibold text-slate-100 sm:text-base">
              {video.title}
            </h3>
            {video.description && (
              <p className="text-xs text-slate-300 sm:text-sm">
                {video.description}
              </p>
            )}
          </div>
        </a>
      ))}
    </div>
  );
}
