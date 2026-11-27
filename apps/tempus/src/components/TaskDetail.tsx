import { useState } from 'react';
import { fmtTime, zonedTimeToUtc } from '../lib/dates';
import { dayLabel, localDay } from '../lib/calendar';
import type { ChecklistItem, Clip, Task } from '../types/domain';
import { clipPostText, notesDuplicateClip } from '../lib/xPost';

const SOURCE_LABEL: Record<Task['source'], string> = {
  app: 'アプリ', line: 'LINE', shortcut: 'ショートカット',
  template: '定常作業', routine: 'ルーティン',
};

/**
 * タスク行を開いた時の中身。
 *
 * X投稿のように「実際に貼る文字列」がある作業は、タイトルだけ見ても何も進まない。
 * 本文をここに置いて、コピーして投稿するところまでを画面の中で終わらせる。
 */
export function TaskDetail({
  task, checklist, clips, tz, today, onToggleChecklist, onMarkPosted, onChangeWindow,
  onChangeSchedule, onShowDay,
}: {
  task: Task;
  checklist: ChecklistItem[];
  clips: Clip[];
  tz: string;
  /** 今日の日付 'YYYY-MM-DD'。期限切れの赤表示に使う */
  today: string;
  onToggleChecklist: (item: ChecklistItem) => void;
  onMarkPosted: (clip: Clip, posted: boolean) => void;
  /** 着手可能日・期限日を変えた時に呼ぶ。空欄に戻すとその項目はnullになる */
  onChangeWindow: (task: Task, windowStart: string | null, dueDate: string | null) => void;
  /** 時間割に置く日時を変えた時に呼ぶ。null なら時間割から外す */
  onChangeSchedule: (task: Task, startIso: string | null, endIso: string | null) => void;
  /** その日の時間割を開く */
  onShowDay: (day: string) => void;
}) {
  // メモが投稿文と同じ文面なら、下の文案と同じものが2回並ぶだけなので出さない
  const showNotes = !!task.notes && !notesDuplicateClip(task.notes, clips);
  const empty = !showNotes && checklist.length === 0 && clips.length === 0;
  const dueDate = task.dueAt ? task.dueAt.slice(0, 10) : null;
  const overdue = dueDate !== null && dueDate < today && task.status !== 'done';

  return (
    <div className="task-detail">
      <div className="detail-block">
        <div className="detail-label">期間<span className="detail-hint">カレンダーに点線で出る</span></div>
        <div className="detail-window">
          <label>
            開始
            <input
              type="date"
              value={task.windowStart ?? ''}
              onChange={(e) => onChangeWindow(
                task,
                e.target.value || null,
                dueDate,
              )}
            />
          </label>
          <label className={overdue ? 'overdue' : ''}>
            期限{overdue && '（過ぎている）'}
            <input
              type="date"
              className={overdue ? 'overdue' : ''}
              value={dueDate ?? ''}
              onChange={(e) => onChangeWindow(task, task.windowStart, e.target.value || null)}
            />
          </label>
        </div>
      </div>

      <ScheduleBlock
        task={task} tz={tz} today={today}
        onChange={(s, e) => onChangeSchedule(task, s, e)}
        onShowDay={onShowDay}
      />

      {showNotes && (
        <div className="detail-block">
          <div className="detail-label">メモ</div>
          <div className="detail-text">{task.notes}</div>
        </div>
      )}

      {checklist.length > 0 && (
        <div className="detail-block">
          <div className="detail-label">手順（{checklist.filter((c) => c.done).length}/{checklist.length}）</div>
          {checklist.map((item) => (
            <label key={item.id} className="detail-check">
              <input type="checkbox" checked={item.done} onChange={() => onToggleChecklist(item)} />
              <span className={item.done ? 'done' : ''}>{item.label}</span>
            </label>
          ))}
        </div>
      )}

      {clips.map((clip) => (
        <ClipBlock key={clip.id} clip={clip} onMarkPosted={onMarkPosted} />
      ))}

      {empty && <div className="detail-empty">詳細は入っていない</div>}

      <div className="detail-meta">
        起票: {SOURCE_LABEL[task.source]}
        {task.dueAt && ` ／ 期限 ${task.dueAt.slice(0, 10)} ${fmtTime(task.dueAt, tz)}`}
        {task.actualMin !== null && ` ／ 実績 ${task.actualMin}分`}
      </div>
    </div>
  );
}

export function ClipBlock({
  clip, onMarkPosted,
}: {
  clip: Clip;
  onMarkPosted: (clip: Clip, posted: boolean) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  // クリップボードAPIは権限や非HTTPSで黙って失敗する。押したのにコピーされて
  // いない状態が一番困るので、失敗したことを画面に出して手で選べる形に倒す。
  // URLが本文に含まれていない場合は、貼るだけで済むように末尾に足してコピーする。
  const copyText = clipPostText(clip);
  // 参考メモ（秘書が部署資料から抜き出した文）は投稿しないので、コピーだけ出す
  const isPost = clip.kind === 'x_post';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopyError(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <div className={`detail-block clip ${clip.postedAt ? 'posted' : ''}`}>
      <div className="detail-label">
        {clip.label}
        {isPost && clip.postedAt && <span className="badge">投稿済み</span>}
      </div>
      <div className="detail-text selectable">{clip.text}</div>
      {/* 投稿文の中にURLが入っているのが普通なので、同じものを2回出さない */}
      {clip.url && !clip.text.includes(clip.url) && (
        <a className="detail-url" href={clip.url} target="_blank" rel="noreferrer">{clip.url}</a>
      )}
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn tonal" onClick={() => void copy()}>
          {copied ? 'コピーした' : '本文をコピー'}
        </button>
        {isPost && (
          // タスクに付いた投稿文では、押すとタスクも完了になる（App.tsx の markPosted）
          <button className={`btn ${clip.postedAt ? '' : 'filled'}`} onClick={() => onMarkPosted(clip, !clip.postedAt)}>
            {clip.postedAt ? '投稿済みを取り消す' : '投稿した'}
          </button>
        )}
      </div>
      {copyError && <div className="detail-meta warn">コピーできなかった。本文を長押しして選んで。</div>}
    </div>
  );
}

/**
 * 時間割に置く日時。時間割でドラッグ・伸縮した結果がここに出て、ここで変えれば時間割と
 * カレンダーが動く（同じ scheduled_start / scheduled_end を見ている）。
 */
function ScheduleBlock({
  task, tz, today, onChange, onShowDay,
}: {
  task: Task;
  tz: string;
  today: string;
  onChange: (startIso: string | null, endIso: string | null) => void;
  onShowDay: (day: string) => void;
}) {
  const scheduled = !!(task.scheduledStart && task.scheduledEnd);
  const savedDay = scheduled ? localDay(task.scheduledStart!, tz) : '';
  const savedStart = scheduled ? fmtTime(task.scheduledStart!, tz) : '';
  const savedEnd = scheduled ? fmtTime(task.scheduledEnd!, tz) : '';

  // 入力途中は下書きに持つ。3つそろって終わりが始まりより後になった時だけ保存する
  const [day, setDay] = useState(savedDay || task.windowStart || today);
  const [start, setStart] = useState(savedStart);
  const [end, setEnd] = useState(savedEnd);
  const [synced, setSynced] = useState(`${savedDay}|${savedStart}|${savedEnd}`);
  // 時間割でドラッグして変わった時は、保存済みの値で下書きを置き換える
  const now = `${savedDay}|${savedStart}|${savedEnd}`;
  if (now !== synced) {
    setSynced(now);
    if (scheduled) { setDay(savedDay); setStart(savedStart); setEnd(savedEnd); }
  }

  const addMin = (hhmm: string, min: number) => {
    const [h, m] = hhmm.split(':').map(Number);
    const t = Math.min(24 * 60 - 1, h * 60 + m + min);
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  };

  const save = (d: string, s: string, e: string) => {
    if (!d || !s || !e || e <= s) return;
    onChange(zonedTimeToUtc(d, s, tz).toISOString(), zonedTimeToUtc(d, e, tz).toISOString());
  };

  const invalid = !!(start && end && end <= start);

  return (
    <div className="detail-block">
      <div className="detail-label">
        時間割
        <span className="detail-hint">{scheduled ? `${dayLabel(savedDay)} ${savedStart}〜${savedEnd}` : 'まだ置いていない'}</span>
      </div>
      <div className="detail-window">
        <label>
          日付
          <input type="date" value={day} onChange={(ev) => {
            setDay(ev.target.value);
            save(ev.target.value, start, end);
          }} />
        </label>
        <label>
          開始
          <input type="time" step={900} value={start} onChange={(ev) => {
            const s = ev.target.value;
            // 終わりが空なら見積もり分を足して埋める（時間割にドラッグした時と同じ長さ）
            const e = end && end > s ? end : (s ? addMin(s, task.estimateMin) : '');
            setStart(s); setEnd(e);
            save(day, s, e);
          }} />
        </label>
        <label className={invalid ? 'overdue' : ''}>
          終了
          <input type="time" step={900} value={end} className={invalid ? 'overdue' : ''} onChange={(ev) => {
            setEnd(ev.target.value);
            save(day, start, ev.target.value);
          }} />
        </label>
      </div>
      {invalid && <div className="detail-meta warn">終了は開始より後にする</div>}
      <div className="row" style={{ marginTop: 10 }}>
        {scheduled && (
          <>
            <button className="btn tonal" onClick={() => onShowDay(savedDay)}>この日の時間割を見る</button>
            <button className="btn" onClick={() => { setStart(''); setEnd(''); onChange(null, null); }}>時間割から外す</button>
          </>
        )}
        {!scheduled && <span className="detail-meta">開始の時刻を入れると、その日の時間割とカレンダーに出る</span>}
      </div>
    </div>
  );
}
