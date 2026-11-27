import { useState } from 'react';
import { leadTime, leadTimeLabel, urgencyRank } from '../lib/leadtime';
import { TaskDetail } from './TaskDetail';
import type { ChecklistItem, Clip, Task } from '../types/domain';

/**
 * 期限だけ見ていると「まだ3日ある」と思ったまま詰む。
 * 見積もりと期限から着手期限を逆算して、手遅れになる前に前へ出す。
 *
 * 行は開ける。メモ・手順・投稿文案（ルーティンが送ってきた本文）は詳細の中に置き、
 * 一覧そのものは1行1タスクのまま保つ。
 */
export function TaskList({
  tasks,
  now,
  timezone,
  today,
  checklistByTask,
  clipsByTask,
  onFinishNow,
  onEstimate,
  onToggleChecklist,
  onMarkPosted,
  onDragHandleDown,
  onChangeWindow,
  onChangeSchedule,
  onShowDay,
}: {
  tasks: Task[];
  now: string;
  timezone: string;
  /** 今日の日付 'YYYY-MM-DD'。期限切れの表示に使う */
  today: string;
  checklistByTask: Map<string, ChecklistItem[]>;
  clipsByTask: Map<string, Clip[]>;
  onFinishNow: (t: Task) => void;
  onEstimate: (t: Task, min: number) => void;
  onToggleChecklist: (item: ChecklistItem) => void;
  onMarkPosted: (clip: Clip, posted: boolean) => void;
  /** ハンドルを掴んだ瞬間に発火。開いている日の時間割へドラッグして配置できるようにする */
  onDragHandleDown: (t: Task, e: React.PointerEvent) => void;
  onChangeWindow: (t: Task, windowStart: string | null, dueDate: string | null) => void;
  onChangeSchedule: (t: Task, startIso: string | null, endIso: string | null) => void;
  onShowDay: (day: string) => void;
}) {
  const [opened, setOpened] = useState<Set<string>>(new Set());

  const toggle = (id: string) => setOpened((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  if (tasks.length === 0) return <div className="empty">タスクは空。気持ちいい</div>;

  return (
    <div>
      {tasks.map((t) => {
        const lead = leadTime({
          estimateMin: t.estimateMin, dueAt: t.dueAt, now, timezone,
        });
        const note = leadTimeLabel(lead);
        const hard = urgencyRank(lead.urgency) >= urgencyRank('impossible');
        const checklist = checklistByTask.get(t.id) ?? [];
        const clips = clipsByTask.get(t.id) ?? [];
        const hasDetail = Boolean(t.notes) || checklist.length > 0 || clips.length > 0;
        const isOpen = opened.has(t.id);

        return (
          <div key={t.id} className="task-item">
            <div className="task-row">
              <span
                className="task-drag-handle"
                title="ドラッグして時間割に置く"
                aria-label={`${t.title} を時間割に置く`}
                onPointerDown={(e) => onDragHandleDown(t, e)}
              >
                ⠿
              </span>
              <input
                type="checkbox"
                checked={t.status === 'done'}
                onChange={() => onFinishNow(t)}
                aria-label={`${t.title} を完了`}
              />
              <button
                className="task-open"
                aria-expanded={isOpen}
                onClick={() => toggle(t.id)}
              >
                <span className={`task-title ${t.status === 'done' ? 'done' : ''}`}>{t.title}</span>
                {note && <div className={`lead-note ${hard ? 'hard' : ''}`}>{note}</div>}
              </button>
              {note && <span className={`badge lead ${hard ? 'hard' : ''}`}>
                {lead.urgency === 'overdue' ? '期限切れ'
                  : lead.urgency === 'impossible' ? '間に合わない'
                  : lead.urgency === 'today' ? '今日着手'
                  : `あと${lead.daysUntilStart}日`}
              </span>}
              {t.importance === 'high' && <span className="badge high">高</span>}
              {t.source === 'line' && <span className="badge line">LINE</span>}
              {t.source === 'template' && <span className="badge">定常</span>}
              {t.source === 'routine' && <span className="badge">部署</span>}
              <button
                className={`badge ${t.estimateIsInferred ? 'inferred' : ''}`}
                title={t.estimateIsInferred ? '推定値。押すと直せる' : '見積もり'}
                onClick={() => {
                  const v = window.prompt('見積もり（分）', String(t.estimateMin));
                  const n = Number(v);
                  if (Number.isFinite(n) && n > 0) onEstimate(t, Math.round(n));
                }}
              >
                {t.estimateMin}分{t.estimateIsInferred ? '?' : ''}
              </button>
              {/* タイトル側でも開けるが、印が無いと開けることに気づけない。
                  幅が最優先なので文字は入れず、中身がある行だけ色を付ける */}
              <button
                className={`badge disclose ${hasDetail ? 'has' : ''}`}
                aria-expanded={isOpen}
                aria-label={`${t.title} の詳細`}
                title={hasDetail ? '詳細（メモ・手順・投稿文）' : '詳細'}
                onClick={() => toggle(t.id)}
              >
                {isOpen ? '▲' : '▼'}
              </button>
            </div>
            {isOpen && (
              <TaskDetail
                task={t}
                checklist={checklist}
                clips={clips}
                tz={timezone}
                onToggleChecklist={onToggleChecklist}
                onMarkPosted={onMarkPosted}
                today={today}
                onChangeWindow={onChangeWindow}
                onChangeSchedule={onChangeSchedule}
                onShowDay={onShowDay}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
