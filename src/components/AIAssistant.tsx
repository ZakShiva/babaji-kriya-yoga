import { FormEvent, useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { AI_FUNCTION_NAME, supabase } from '../lib/supabase';
import { AiMessage, Profile } from '../types';

interface AIAssistantProps {
  profile: Profile;
  open: boolean;
  onClose: () => void;
}

export function AIAssistant({ profile, open, onClose }: AIAssistantProps) {
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      role: 'assistant',
      content: 'AI assistant stub ready. Ask about practice, schedule, or study.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim()) return;

    const userMessage: AiMessage = { role: 'user', content: input.trim() };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    const { data, error } = await supabase.functions.invoke(AI_FUNCTION_NAME, {
      body: {
        messages: nextMessages,
        profile: {
          language: profile.language,
          initiation_level: profile.initiation_level,
        },
      },
    });

    const content =
      error?.message ||
      data?.reply ||
      `Edge Function stub response. No deployed function returned a payload for ${AI_FUNCTION_NAME}.`;

    setMessages((current) => [...current, { role: 'assistant', content }]);
    setLoading(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/20 p-4">
      <div className="flex h-[75vh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-gold/25 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-ink px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <Bot className="text-gold" size={20} />
            <div>
              <div className="font-semibold">AI Assistant</div>
              <div className="text-xs text-stone-300">Supabase Edge Function stub</div>
            </div>
          </div>
          <button type="button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto bg-cream/55 p-4">
          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm ${
                message.role === 'assistant'
                  ? 'bg-white text-stone-700'
                  : 'ml-auto bg-magenta text-white'
              }`}
            >
              {message.content}
            </div>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="border-t border-sand p-4">
          <div className="flex gap-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              className="flex-1 rounded-2xl border border-sand bg-cream/60 px-4 py-3 outline-none focus:border-gold"
              placeholder="Ask for a practice suggestion..."
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-gold px-4 py-3 font-semibold text-white disabled:opacity-70"
            >
              <Send size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
