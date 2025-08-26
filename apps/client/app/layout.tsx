'use client';
import './globals.css';
import { Inter } from 'next/font/google';
import { useEffect, useState } from 'react';
import Image from 'next/image';

const inter = Inter({ subsets: ['latin'] });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [email, setEmail] = useState('');

  useEffect(() => {
    try {
      setEmail(localStorage.getItem('email') || '');
    } catch {}
  }, []);

  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} h-full text-white antialiased`}>
        <header className="sticky top-0 z-30 h-16 border-b border-[hsl(var(--giki-blue)/0.2)] bg-black/80 backdrop-blur">
          <div className="mx-auto max-w-[1440px] h-full flex items-center justify-between px-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 relative">
                <Image 
                  src="/gikilogo.png" 
                  alt="GIKI Logo" 
                  width={48} 
                  height  ={48}
                  className="rounded-full"
                />
              </div>
              <div className="text-sm">
                <span className="font-bold text-[hsl(var(--giki-light-blue))]">GIKI Assistant</span>
                <span className="text-[hsl(var(--giki-light-gray))] ml-2">— All-in-One Student Portal</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* suppress the unavoidable SSR->client change */}
              <span className="text-sm text-[hsl(var(--giki-light-gray))]" suppressHydrationWarning>{email}</span>
              <button
                onClick={() => { localStorage.clear(); location.href = '/login'; }}
                className="giki-btn-secondary"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] h-[calc(100vh-64px)] p-4">{children}</main>
      </body>
    </html>
  );
}
