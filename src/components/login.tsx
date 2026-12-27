'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Flower2 } from 'lucide-react';
import { Wordmark } from './site-shell';
export default function Login() {
 const [error,setError]=useState(''); const [busy,setBusy]=useState(false); const router=useRouter();
 async function submit(e: FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const form=new FormData(e.currentTarget);const username=form.get('username');const password=form.get('password');try{const res=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});const data=await res.json();if(!res.ok)throw Error(data.error);router.replace('/admin');router.refresh();}catch(e){setError(e instanceof Error?e.message:'Unable to sign in.');setBusy(false);}}
 return <main id="main" className="login-page"><section className="login-brand"><Wordmark/><div><Flower2 size={45} strokeWidth={1}/><h1>Behind every<br/>beautiful moment.</h1><p>A thoughtful space to keep your business moving.</p></div><small>FORTY EVENTS · CLIENT DESK</small></section><section className="login-form-wrap"><form className="login-form" onSubmit={submit}><span className="eyebrow">WELCOME BACK</span><h2 style={{marginTop:20}}>Your client desk.</h2><p>Sign in to manage enquiries, explore your audience and curate your portfolio.</p><label>Username<input name="username" autoComplete="username" maxLength={80} required/></label><label>Admin password<input name="password" type="password" autoComplete="current-password" maxLength={256} required/></label>{error&&<p className="form-error" role="alert">{error}</p>}<button className="button" disabled={busy}>{busy?'Signing in…':<>Enter your desk <ArrowUpRight size={18}/></>}</button><a className="text-link" href="/">Back to the website ↗</a></form></section></main>;
}
