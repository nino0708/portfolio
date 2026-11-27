import { useEffect, useState, type ReactNode } from 'react';

const STORE_KEY = 'tempus.collapsed';

// 閉じた段落は端末ごとに覚えておく（開き直すたびに畳み直さなくて済むように）。
// 保存できない環境（プライベートブラウズ等）では毎回の既定に戻るだけ。
function readCollapsed(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

function writeCollapsed(id: string, collapsed: boolean) {
  try {
    const all = readCollapsed();
    all[id] = collapsed;
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  } catch {
    // 保存できなくても開閉そのものは効く
  }
}

/** 見出しを押すと開閉できる段落（カード）。項目が増えても一覧を見通せるようにする */
export function Section({
  id, title, count, defaultOpen = true, openSignal, children,
}: {
  /** 開閉状態を覚えるためのキー */
  id: string;
  title: string;
  /** 閉じている時に見出しの横へ出す件数 */
  count?: number;
  defaultOpen?: boolean;
  /** この値が変わったら開く（カレンダーの日付から時間割へ飛んだ時など） */
  openSignal?: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(() => {
    const saved = readCollapsed()[id];
    return saved === undefined ? defaultOpen : !saved;
  });
  useEffect(() => {
    if (openSignal) { setOpen(true); writeCollapsed(id, false); }
  }, [openSignal, id]);
  const toggle = () => {
    setOpen((v) => {
      writeCollapsed(id, v);
      return !v;
    });
  };

  return (
    <section id={`section-${id}`} className={`card section ${open ? '' : 'closed'}`}>
      <h2>
        <button className="section-toggle" aria-expanded={open} onClick={toggle}>
          <span className="section-title">{title}</span>
          {count !== undefined && <span className="section-count">{count}</span>}
          <span className="section-chevron" aria-hidden="true">▼</span>
        </button>
      </h2>
      {open && children}
    </section>
  );
}
