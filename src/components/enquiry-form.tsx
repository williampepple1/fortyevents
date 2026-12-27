'use client';
import { FormEvent, useState } from 'react';
import { ArrowUpRight, CheckCircle2, LoaderCircle } from 'lucide-react';
import { whatsapp } from '@/lib/content';
import { calendarDate } from '@/lib/dates';
export default function EnquiryForm({ whatsappUrl = whatsapp }: { whatsappUrl?: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'success'>('idle');
  const [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setState('sending');
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(form), consent: form.get('consent') === 'on' }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error); setState('success');
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); setState('idle'); }
  }
  if (state === 'success') return <div className="form-success" role="status"><CheckCircle2 size={40}/><h3>Your next chapter starts here.</h3><p>Thank you for telling us about your celebration. Your enquiry is safely with our team.</p><a className="text-link" href={whatsappUrl} target="_blank" rel="noreferrer">Continue on WhatsApp <ArrowUpRight size={18}/></a><button className="text-link" onClick={() => setState('idle')}>Send another enquiry</button></div>;
  return <form className="enquiry-form" onSubmit={submit}><div className="form-grid">
    <label>Your name<input autoComplete="name" name="name" placeholder="How should we call you?" minLength={2} maxLength={100} required/></label>
    <label>Email address<input autoComplete="email" type="email" name="email" placeholder="you@example.com" maxLength={254} required/></label>
    <label>Phone / WhatsApp<input autoComplete="tel" type="tel" name="phone" placeholder="+234" minLength={7} maxLength={30} required/></label>
    <label>What are we celebrating?<select name="type" required defaultValue=""><option value="" disabled>Select event type</option>{['Weddings','Corporate','Social','Proposals','Other'].map(t => <option key={t}>{t}</option>)}</select></label>
    <label>Event date<input aria-label="Event date" name="date" type="date" min={calendarDate()} required/></label>
    <label>Expected guests<input type="number" name="guests" placeholder="e.g. 200" min={1} max={100000} required/></label>
    <label>Location<input name="location" placeholder="City or venue" minLength={2} maxLength={200} required/></label>
    <label>Budget range (optional)<select name="budget" defaultValue=""><option value="">Let’s discuss</option><option>Under ₦5 million</option><option>₦5–10 million</option><option>₦10–20 million</option><option>₦20 million+</option></select></label>
    <label className="span-2">Tell us a little about your vision<textarea name="message" rows={3} placeholder="The feeling, the details, the things you’re dreaming of…" minLength={10} maxLength={4000} required/></label>
  </div><div className="honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
  <label className="checkbox-label"><input type="checkbox" name="consent" required/><span>I agree to be contacted about this enquiry and have read the <a href="/privacy">privacy notice</a>.</span></label>
  {error && <p className="form-error" role="alert">{error}</p>}
  <button className="button" type="submit" disabled={state === 'sending'}>{state === 'sending' ? <>Sending <LoaderCircle className="spin" size={18}/></> : <>Send your enquiry <ArrowUpRight size={18}/></>}</button>
  <p className="form-note">Every beautiful event begins with a conversation.</p></form>;
}
