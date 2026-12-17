'use client';

import { useState } from 'react';
import { Mail, MapPin, ShieldAlert } from 'lucide-react';
import { supportTicketSchema } from '@rythumarket/validation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

export default function ContactPage() {
  const { user } = useApp();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<'order' | 'payment' | 'delivery' | 'farmer_verification' | 'account' | 'other'>('other');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);

    const parsed = supportTicketSchema.safeParse({ subject, category, description });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please fill all fields.');
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      setError('Please sign in to submit a tracked support or grievance ticket.');
      return;
    }

    const { data: created, error: dbErr } = await supabase
      .from('support_tickets')
      .insert({
        user_id: user.id,
        subject: parsed.data.subject,
        category: parsed.data.category,
        description: parsed.data.description,
      })
      .select('id')
      .single();

    if (dbErr) {
      setError(dbErr.message);
      return;
    }

    // Trigger email notification with user details to rythumarket07@gmail.com
    const { data: fnData } = await supabase.functions.invoke('notify-support-ticket', {
      body: {
        ticket_id: created?.id,
        subject: parsed.data.subject,
        category: parsed.data.category,
        description: parsed.data.description,
      },
    });

    setSubject('');
    setDescription('');
    if (fnData?.sent) {
      setStatus(
        'Support ticket saved and email notification delivered to rythumarket07@gmail.com!'
      );
    } else {
      setStatus(
        'Support ticket saved in Supabase. To deliver emails to rythumarket07@gmail.com, add RESEND_API_KEY in Supabase Edge Function secrets.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
        Contact & Grievance Support
      </h1>
      <p className="mt-2 text-sm text-ink/70 dark:text-gray-300">
        Have a question about an order, farmer verification, delivery, or refund? Submit a ticket directly to our support queue.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-forest/15 bg-white p-5 shadow-sm dark:bg-[#102117]">
            <Mail className="h-5 w-5 text-forest" />
            <h2 className="mt-2 font-heading font-bold">Support Email</h2>
            <p className="text-sm text-ink/70">rythumarket07@gmail.com</p>
          </div>
          <div className="rounded-2xl border border-forest/15 bg-white p-5 shadow-sm dark:bg-[#102117]">
            <MapPin className="h-5 w-5 text-forest" />
            <h2 className="mt-2 font-heading font-bold">Service Region</h2>
            <p className="text-sm text-ink/70">All 33 Districts of Telangana, India</p>
          </div>
          <div className="rounded-2xl border border-forest/15 bg-white p-5 shadow-sm dark:bg-[#102117]">
            <ShieldAlert className="h-5 w-5 text-harvest" />
            <h2 className="mt-2 font-heading font-bold">Grievance Officer (Draft)</h2>
            <p className="text-xs text-ink/70">
              In compliance with Indian Consumer Protection (E-Commerce) Rules, grievance redressal officer details must be finalized by legal counsel before production launch.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-forest/15 bg-white p-7 shadow-card lg:col-span-7 dark:bg-[#102117]"
        >
          <div>
            <label className="text-xs font-semibold">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
            >
              <option value="order">Order Issue</option>
              <option value="payment">Payment / Refund</option>
              <option value="delivery">Delivery Tracking</option>
              <option value="farmer_verification">Farmer Verification</option>
              <option value="account">Account & Privacy</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Description</label>
            <textarea
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
            />
          </div>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          {status && <p className="text-xs font-semibold text-forest">{status}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-forest py-3 text-sm font-bold text-white hover:bg-forest-dark"
          >
            Submit Support Ticket
          </button>
        </form>
      </div>
    </div>
  );
}
