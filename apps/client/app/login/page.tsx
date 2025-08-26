'use client';
import { useState } from 'react';
import { API } from '@/lib/api';
import Image from 'next/image';

export default function Login() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ name, email })
    });
    if (!r.ok) { alert('Login failed (name+email must exactly match DB)'); return; }
    const j = await r.json();
    console.log('Login response token:', j.token);
    console.log('Token length:', j.token.length);
    localStorage.setItem('token', j.token);
    localStorage.setItem('email', email);
    console.log('Stored token in localStorage:', localStorage.getItem('token'));
    location.href = '/chat';
  }

  return (
    <div className="h-full grid place-items-center bg-gradient-to-br from-black via-[hsl(var(--giki-dark-blue))] to-black">
      <div className="giki-card w-full max-w-md p-8 space-y-6">
        <div className="text-center">
          <div className="w-32 h-32 mx-auto mb-4 relative">
            <Image 
              src="/gikilogo.png" 
              alt="GIKI Logo" 
              width={128} 
              height={128}
              className="rounded-full"
            />
          </div>
          <h1 className="text-2xl font-bold text-[hsl(var(--giki-light-blue))] mb-2">GIKI Assistant</h1>
          <p className="text-[hsl(var(--giki-light-gray))] text-sm">All-in-One Student Portal</p>
        </div>
        
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-[hsl(var(--giki-light-gray))] text-sm font-medium mb-2">Name</label>
            <input 
              className="giki-input w-full" 
              placeholder="Your name" 
              value={name} 
              onChange={e=>setName(e.target.value)} 
              required
            />
          </div>
          
          <div>
            <label className="block text-[hsl(var(--giki-light-gray))] text-sm font-medium mb-2">Email</label>
            <input 
              className="giki-input w-full" 
              type="email"
              placeholder="you@example.com" 
              value={email} 
              onChange={e=>setEmail(e.target.value)} 
              required
            />
          </div>
          
          <button className="giki-btn-primary w-full" type="submit">
            Sign In
          </button>
        </form>
        
        <div className="text-center">
          <p className="text-xs text-[hsl(var(--giki-gray))]">
            Exact match required (SQLite). Current seeded user is <code className="bg-[hsl(var(--giki-blue)/0.1)] px-1 rounded">Your Name</code> / <code className="bg-[hsl(var(--giki-blue)/0.1)] px-1 rounded">you@example.com</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
