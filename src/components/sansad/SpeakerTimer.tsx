import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import type { SpeakerState } from '@/types/sansad';

export function SpeakerTimer({
  speaker,
  serverTime,
}: {
  speaker: SpeakerState | null | undefined;
  serverTime: number;
}) {
  const [nowMs, setNowMs] = useState(serverTime);
  const running = speaker?.status === 'SPEAKING';
  useEffect(() => {
    const received = performance.now();
    const tick = () => setNowMs(serverTime + performance.now() - received);
    tick();
    if (!running) return;
    const interval = window.setInterval(tick, 200);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [serverTime, running]);

  if (!speaker) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#243a2d]/8 border border-[#243a2d]/15 text-xs text-[#526052]">
        <Clock size={14} /> 00:00
      </div>
    );
  }

  let remaining = 0;
  if (speaker.status === 'PAUSED') {
    remaining = speaker.remainingSecOnPause ?? speaker.durationSec;
  } else if (speaker.status === 'ENDED') {
    remaining = 0;
  } else {
    const authoritativeNow = nowMs;
    const elapsed = Math.max(0, Math.floor((authoritativeNow - speaker.startedAtMs) / 1000));
    remaining = Math.max(0, speaker.durationSec - elapsed);
  }

  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  const isWarning = speaker.status === 'SPEAKING' && remaining > 0 && remaining <= 30;
  const isExpired = speaker.status === 'SPEAKING' && remaining === 0;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border font-mono text-sm font-semibold ${
        isExpired
          ? 'bg-rose-500/15 border-rose-500/35 text-rose-800'
          : isWarning
            ? 'bg-amber-500/20 border-amber-600/40 text-amber-900'
            : speaker.status === 'PAUSED'
              ? 'bg-slate-500/15 border-slate-500/35 text-slate-700'
              : 'bg-[#1f5c3e]/15 border-[#1f5c3e]/35 text-[#1f5c3e]'
      }`}
    >
      <Clock size={15} />
      <span>
        {mins}:{secs}
      </span>
      {speaker.status === 'PAUSED' && <span className="text-[10px] uppercase">Paused</span>}
      {isExpired && <span className="text-[10px] uppercase">Time Up</span>}
    </div>
  );
}
