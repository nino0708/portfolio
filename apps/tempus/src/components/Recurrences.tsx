import { useState } from 'react';
import { describeRule, isValidRule, type Recurrence } from '../lib/recurrence';
import { isSubmitEnter } from '../lib/keys';

const DOW = ['日', '月', '火', '水', '木', '金', '土'];

type Preset = 'daily' | 'weekdays' | 'weekly' | 'monthly';

/** 1行1手順のテキストを手順の配列にする。空行は捨てる */
const splitSteps = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean);

/**
 * 定常作業（毎日・毎週・毎月くり返す作業）の登録。X投稿のような作業を毎回手で書くのは
 * 起票コストそのものなので、ルールだけ登録して自動で起こす。
 */
export function Recurrences({
  items, onCreate, onToggle, onDelete, onSaveChecklist, busy,
}: {
  items: Recurrence[];
  onCreate: (v: { title: string; rule: string; estimateMin: number; checklist: string[] }) => void;
  onToggle: (id: string, active: boolean) => void;
  onDelete: (id: string) => void;
  /** 手順を書き換える。保存できたら true */
  onSaveChecklist: (id: string, checklist: string[]) => Promise<boolean>;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  // 手順を開いている定常作業。登録した手順は一覧では件数しか出ないので、開いて中身を見る
  const [expanded, setExpanded] = useState<string | null>(null);
  // 手順を編集中の定常作業と、その下書き（1行1手順）
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleExpand = (id: string) => {
    setExpanded(expanded === id ? null : id);
    setEditing(null);
  };
  const startEdit = (r: Recurrence) => {
    setEditing(r.id);
    setDraft(r.checklist.join('\n'));
  };
  const saveEdit = async (id: string) => {
    setSaving(true);
    const ok = await onSaveChecklist(id, splitSteps(draft));
    setSaving(false);
    if (ok) setEditing(null);
  };
  const [title, setTitle] = useState('');
  const [preset, setPreset] = useState<Preset>('daily');
  const [dows, setDows] = useState<number[]>([1]);
  const [dom, setDom] = useState(1);
  const [estimate, setEstimate] = useState(15);
  const [checklist, setChecklist] = useState('');

  const rule =
    preset === 'daily' ? 'daily'
    : preset === 'weekdays' ? 'weekdays'
    : preset === 'weekly' ? `weekly:${[...dows].sort().join(',')}`
    : `monthly:${dom}`;

  const canSubmit = title.trim().length > 0 && isValidRule(rule) && !busy;

  const submit = () => {
    if (!canSubmit) return;
    onCreate({
      title: title.trim(),
      rule,
      estimateMin: estimate,
      checklist: splitSteps(checklist),
    });
    setTitle('');
    setChecklist('');
    setOpen(false);
  };

  return (
    <div>
      {items.length === 0 && !open && (
        <div className="empty">定常作業はまだ無い</div>
      )}

      {items.map((r) => {
        const isOpen = expanded === r.id;
        const hasSteps = r.checklist.length > 0;
        return (
          <div key={r.id} className="task-item">
            <div className="task-row">
              <input
                type="checkbox"
                checked={r.active}
                onChange={() => onToggle(r.id, !r.active)}
                aria-label={`${r.title} を有効/停止`}
                title={r.active ? '有効（この作業が自動で起票される）' : '停止中'}
              />
              <button
                className="task-open"
                aria-expanded={isOpen}
                onClick={() => toggleExpand(r.id)}
              >
                <span className={`task-title ${r.active ? '' : 'done'}`}>{r.title}</span>
                <div className="slot-meta">
                  {describeRule(r.rule)} ／ {r.estimateMin}分
                  {hasSteps && ` ／ 手順${r.checklist.length}件`}
                </div>
              </button>
              <button className="badge" onClick={() => onDelete(r.id)} title="削除">削除</button>
              <button
                className={`badge disclose ${hasSteps ? 'has' : ''}`}
                aria-expanded={isOpen}
                aria-label={`${r.title} の手順`}
                title="手順を見る"
                onClick={() => toggleExpand(r.id)}
              >
                {isOpen ? '▲' : '▼'}
              </button>
            </div>
            {isOpen && (
              <div className="task-detail">
                <div className="detail-block">
                  <div className="detail-label">手順</div>
                  {editing === r.id ? (
                    <>
                      <textarea
                        className="rec-checklist"
                        style={{ marginTop: 0 }}
                        value={draft}
                        rows={Math.max(4, draft.split('\n').length + 1)}
                        placeholder="1行に1つずつ書く"
                        onChange={(e) => setDraft(e.target.value)}
                        autoFocus
                      />
                      <div className="detail-meta" style={{ marginTop: 6 }}>
                        次に起票される分から反映される（もう起票されたタスクの手順は変わらない）
                      </div>
                      <div className="row" style={{ marginTop: 10 }}>
                        <button className="btn filled" disabled={saving} onClick={() => void saveEdit(r.id)}>
                          {saving ? '保存中' : '保存'}
                        </button>
                        <button className="btn" disabled={saving} onClick={() => setEditing(null)}>やめる</button>
                      </div>
                    </>
                  ) : (
                    <>
                      {hasSteps ? (
                        <ol className="rec-steps">
                          {r.checklist.map((step, i) => <li key={i}>{step}</li>)}
                        </ol>
                      ) : (
                        <div className="detail-empty">手順は登録されていない</div>
                      )}
                      <button className="btn tonal" style={{ marginTop: 10 }} onClick={() => startEdit(r)}>
                        {hasSteps ? '手順を編集' : '手順を追加'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {!open ? (
        <button className="btn tonal" style={{ marginTop: 12 }} onClick={() => setOpen(true)}>
          定常作業を追加
        </button>
      ) : (
        <div className="rec-form">
          <input
            className="rec-title"
            value={title}
            placeholder="作業の名前（例: X投稿 Built Japan 朝）"
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => { if (isSubmitEnter(e)) submit(); }}
          />

          <div className="seg" style={{ marginTop: 10 }}>
            {([['daily', '毎日'], ['weekdays', '平日'], ['weekly', '曜日'], ['monthly', '毎月']] as const)
              .map(([v, label]) => (
                <button key={v} className={preset === v ? 'on' : ''} onClick={() => setPreset(v)}>
                  {label}
                </button>
              ))}
          </div>

          {preset === 'weekly' && (
            <div className="row" style={{ marginTop: 10 }}>
              {DOW.map((n, i) => (
                <button
                  key={n}
                  className={`badge ${dows.includes(i) ? 'line' : ''}`}
                  onClick={() => setDows((d) => d.includes(i) ? d.filter((x) => x !== i) : [...d, i])}
                >
                  {n}
                </button>
              ))}
            </div>
          )}

          {preset === 'monthly' && (
            <div className="row" style={{ marginTop: 10 }}>
              <label className="slot-meta">毎月</label>
              <input
                type="number" min={1} max={31} value={dom}
                onChange={(e) => setDom(Math.min(31, Math.max(1, Number(e.target.value) || 1)))}
                style={{ width: 64 }}
              />
              <span className="slot-meta">日（31日が無い月は月末に寄る）</span>
            </div>
          )}

          <div className="row" style={{ marginTop: 10 }}>
            <label className="slot-meta">見積もり</label>
            <input
              type="number" min={5} step={5} value={estimate}
              onChange={(e) => setEstimate(Math.max(1, Number(e.target.value) || 15))}
              style={{ width: 72 }}
            />
            <span className="slot-meta">分</span>
          </div>

          <textarea
            className="rec-checklist"
            value={checklist}
            placeholder="手順（1行1つ・任意）&#10;例:&#10;記事URLをコピー&#10;文案を確認&#10;Xに投稿"
            rows={4}
            onChange={(e) => setChecklist(e.target.value)}
          />

          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn filled" onClick={submit} disabled={!canSubmit}>
              追加（{describeRule(rule)}）
            </button>
            <button className="btn" onClick={() => setOpen(false)}>やめる</button>
          </div>
        </div>
      )}
    </div>
  );
}
