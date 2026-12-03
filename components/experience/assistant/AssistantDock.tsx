"use client";

import { useEffect, useRef, useState } from "react";
import { X, RotateCcw, Send } from "lucide-react";
import { queryPortfolioKnowledge } from "@/data/knowledge-base";
import { projectsData } from "@/data/projects";
import type { ChatMessage } from "@/types";

const WELCOME: ChatMessage = {
  id: "welcome",
  sender: "assistant",
  text: "Ask me about Prasanna's projects, skills, experience or how to get in touch. I only answer from this portfolio.",
  timestamp: "",
  suggestions: ["Tell me about Prasannaraj", "Show me his AI projects", "What is TRUST-CV?", "What is his experience?"],
};

/** Projects an answer mentions — offered as "open the case study" shortcuts. */
function mentioned(text: string) {
  const t = text.toLowerCase();
  return projectsData.filter((p) => t.includes(p.title.split(/[\s—/]+/)[0].toLowerCase())).slice(0, 3);
}

/**
 * Prasanna AI, redesigned as a ship's console. The knowledge engine is the
 * existing queryPortfolioKnowledge() (unchanged guardrails, no API keys).
 * Other components can open it with a question: dispatch "assistant:ask".
 */
export function AssistantDock() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  const ask = (q: string) => {
    const query = q.trim();
    if (!query) return;
    setMessages((m) => [...m, { id: `u-${Date.now()}`, sender: "user", text: query, timestamp: "" }]);
    setInput("");
    setThinking(true);
    window.setTimeout(() => {
      const r = queryPortfolioKnowledge(query);
      setMessages((m) => [
        ...m,
        { id: `a-${Date.now()}`, sender: "assistant", text: r.answer, timestamp: "", sources: r.sources, suggestions: r.suggestions },
      ]);
      setThinking(false);
    }, 380);
  };

  useEffect(() => {
    const onAsk = (e: Event) => {
      setOpen(true);
      const q = (e as CustomEvent<string | undefined>).detail;
      if (typeof q === "string" && q) ask(q);
    };
    window.addEventListener("assistant:ask", onAsk);
    return () => window.removeEventListener("assistant:ask", onAsk);
  }, []);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 120);
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        openerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const last = messages[messages.length - 1];

  return (
    <>
      <button
        ref={openerRef}
        type="button"
        className="assistant-fab"
        aria-expanded={open}
        aria-controls="assistant-panel"
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden className="af-dot" />
        Ask Prasanna AI
      </button>

      <section id="assistant-panel" className="assistant" aria-label="Prasanna AI" hidden={!open}>
        <header className="as-head">
          <p className="as-name">
            <span aria-hidden className="af-dot" /> Prasanna AI
          </p>
          <p className="as-scope">Portfolio data only</p>
          <div className="as-tools">
            <button type="button" aria-label="Clear conversation" onClick={() => setMessages([WELCOME])}>
              <RotateCcw aria-hidden className="size-4" />
            </button>
            <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}>
              <X aria-hidden className="size-4" />
            </button>
          </div>
        </header>

        <div ref={logRef} className="as-log" role="log" aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`as-msg as-${m.sender}`}>
              <p>{m.text}</p>
              {m.sender === "assistant" && m.sources && m.sources.length > 0 && (
                <p className="as-src">Source · {m.sources.join(" · ")}</p>
              )}
              {m.sender === "assistant" && m.id !== "welcome" && mentioned(m.text).length > 0 && (
                <div className="as-links">
                  {mentioned(m.text).map((p) => (
                    <a key={p.id} href={`?project=${p.id}`} data-case-study={p.id}>
                      Open {p.title} →
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
          {thinking && <p className="as-thinking">Tuning in…</p>}
        </div>

        {last?.suggestions && last.suggestions.length > 0 && !thinking && (
          <div className="as-suggest">
            {last.suggestions.slice(0, 4).map((s) => (
              <button key={s} type="button" onClick={() => ask(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          className="as-input"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <label htmlFor="as-q" className="sr-only">
            Ask about projects, skills or experience
          </label>
          <span aria-hidden>&gt;</span>
          <input
            id="as-q"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about projects, skills, experience…"
            autoComplete="off"
          />
          <button type="submit" aria-label="Send">
            <Send aria-hidden className="size-4" />
          </button>
        </form>
      </section>
    </>
  );
}
