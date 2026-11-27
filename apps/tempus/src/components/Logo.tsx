// アプリアイコンのマーク（角丸の四角＋チェック）。色は currentColor で受ける。
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3.5" y="4.5" width="25" height="23" rx="6" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M10.5 16.5l4 4 7.5-8" fill="none" stroke="currentColor" strokeWidth="3.2"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ sub }: { sub?: string }) {
  return (
    <header className="brand">
      <LogoMark className="brand-mark" />
      <span className="brand-name">Tempus</span>
      {sub && <span className="brand-sub">{sub}</span>}
    </header>
  );
}
