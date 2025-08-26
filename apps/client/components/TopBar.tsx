'use client';
export function TopBar() {
  const email = typeof window !== 'undefined' ? localStorage.getItem('email') : '';
  function signOut() {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    location.href = '/login';
  }
  return (
    <div className="sticky top-0 z-30 border-b border-[hsl(var(--giki-gold)/0.2)] bg-black/80 backdrop-blur">
      <div className="mx-auto max-w-[1400px] h-14 flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 bg-gradient-to-br from-[hsl(var(--giki-gold))] to-[hsl(var(--giki-gold-dark))] rounded-full flex items-center justify-center">
            <span className="text-black font-bold text-xs">G</span>
          </div>
          <div className="text-sm">
            <span className="font-bold text-[hsl(var(--giki-gold))]">GIKI Assistant</span>
            <span className="text-[hsl(var(--giki-gold)/0.6)] ml-2">— All-in-One Student Portal</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-[hsl(var(--giki-gold)/0.8)]">{email}</div>
          <button onClick={signOut} className="giki-btn-secondary">Sign out</button>
        </div>
      </div>
    </div>
  );
}
