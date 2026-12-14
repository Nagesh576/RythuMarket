'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MessageSquare, Send } from 'lucide-react';
import type { Conversation, Message } from '@rythumarket/types';
import { subscribeToConversationMessages } from '@rythumarket/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

function MessagesContent() {
  const searchParams = useSearchParams();
  const { user } = useApp();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string>(searchParams.get('conversation') ?? '');
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [msgType, setMsgType] = useState<'text' | 'bulk_inquiry' | 'price_offer'>('text');

  const loadConversations = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('conversations')
      .select('*')
      .order('updated_at', { ascending: false });
    const list = (data ?? []) as Conversation[];
    setConversations(list);
    if (!activeId && list[0]) setActiveId(list[0].id);
  }, [user, activeId]);

  const loadMessages = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !activeId) return;
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', activeId)
      .order('created_at', { ascending: true });
    setMessages((data ?? []) as Message[]);
  }, [activeId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    loadMessages();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !activeId) return;
    const channel = subscribeToConversationMessages(supabase, activeId, (newMsg) => {
      setMessages((prev) => [...prev, newMsg as unknown as Message]);
    });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeId, loadMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeId || !user) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    await supabase.from('messages').insert({
      conversation_id: activeId,
      sender_id: user.id,
      content: draft.trim(),
      message_type: msgType,
    });
    setDraft('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
        Farmer &amp; Buyer Messages
      </h1>
      <p className="mt-1 text-sm text-ink/65">
        Secure real-time 1-on-1 conversations for product questions, bulk inquiries, and direct price negotiations.
      </p>

      <div className="mt-6 grid h-[560px] overflow-hidden rounded-3xl border border-forest/15 bg-white shadow-card md:grid-cols-12 dark:bg-[#102117]">
        {/* Sidebar */}
        <aside className="overflow-y-auto border-r border-forest/10 p-4 md:col-span-4">
          <p className="text-xs font-bold uppercase text-ink/50">Conversations</p>
          <div className="mt-3 space-y-2">
            {conversations.length === 0 ? (
              <p className="text-xs text-ink/60">
                No conversations yet. Visit any product page and click &ldquo;Message Farmer&rdquo; to start chatting.
              </p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`w-full rounded-xl p-3 text-left text-sm transition ${
                    activeId === c.id
                      ? 'bg-forest-soft font-semibold text-forest-dark'
                      : 'hover:bg-forest-soft/40'
                  }`}
                >
                  <p className="truncate">{c.subject || 'Direct Conversation'}</p>
                  <p className="mt-0.5 text-[11px] text-ink/50">
                    {new Date(c.updated_at).toLocaleDateString('en-IN')}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Thread */}
        <section className="flex flex-col md:col-span-8">
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {!activeId ? (
              <div className="flex h-full flex-col items-center justify-center text-ink/50">
                <MessageSquare className="h-10 w-10 text-forest/50" />
                <p className="mt-2 text-sm">Select a conversation to start messaging</p>
              </div>
            ) : (
              messages.map((m) => {
                const mine = m.sender_id === user?.id;
                return (
                  <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                        mine
                          ? 'bg-forest text-white'
                          : 'bg-forest-soft/60 text-ink dark:bg-forest/30 dark:text-white'
                      }`}
                    >
                      {m.message_type !== 'text' && (
                        <span className="mb-1 block text-[10px] font-bold uppercase opacity-80">
                          {m.message_type.replace('_', ' ')}
                        </span>
                      )}
                      <p>{m.content}</p>
                      <span className="mt-1 block text-[10px] opacity-65">
                        {new Date(m.created_at).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="flex flex-wrap items-center gap-2 border-t border-forest/10 p-3.5"
          >
            <select
              value={msgType}
              onChange={(e) => setMsgType(e.target.value as typeof msgType)}
              className="rounded-xl border border-forest/20 bg-cream px-2.5 py-2 text-xs font-semibold"
            >
              <option value="text">Message</option>
              <option value="bulk_inquiry">Bulk Inquiry</option>
              <option value="price_offer">Price Offer</option>
            </select>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 rounded-xl border border-forest/20 bg-cream px-3.5 py-2 text-sm outline-none focus:border-forest"
            />
            <button
              type="submit"
              disabled={!activeId}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-sm font-bold text-white hover:bg-forest-dark disabled:opacity-50"
            >
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12">Loading messages...</div>}>
      <MessagesContent />
    </Suspense>
  );
}
