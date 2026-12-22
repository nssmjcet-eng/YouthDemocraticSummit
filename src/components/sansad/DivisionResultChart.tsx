import type { DivisionTallyResult } from '@/services/sansad-divisions';

export function DivisionResultChart({
  title,
  motionCode,
  house,
  tally,
  declaredAt,
}: {
  title: string;
  motionCode: string;
  house: string;
  tally: DivisionTallyResult;
  declaredAt?: string | null;
}) {
  const total = Math.max(tally.eligibleCount, 1);
  const ayePct = (tally.aye / total) * 100;
  const noPct = (tally.no / total) * 100;
  const abstainPct = (tally.abstain / total) * 100;
  const notVotedPct = (tally.notVoted / total) * 100;

  const arcLen = Math.PI * 85;
  const ayeArc = (tally.aye / total) * arcLen;
  const noArc = (tally.no / total) * arcLen;
  const abstainArc = (tally.abstain / total) * arcLen;

  const outcomeBadge =
    tally.outcome === 'CARRIED'
      ? 'bg-[#1f5c3e]/15 text-[#1f5c3e] border-[#1f5c3e]/35'
      : tally.outcome === 'TIED'
        ? 'bg-amber-500/15 text-amber-800 border-amber-500/35'
        : 'bg-rose-500/15 text-rose-800 border-rose-500/35';

  return (
    <div className="sansad-glass-featured p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#73552d] font-bold">
            {motionCode} · {house.replace('_', ' ')}
          </span>
          <h4 className="text-base font-semibold text-[#1c2e22] mt-0.5">{title}</h4>
        </div>
        <span className={`text-xs font-bold px-3 py-1 rounded-full border ${outcomeBadge}`}>
          {tally.outcome === 'CARRIED'
            ? 'MOTION CARRIED'
            : tally.outcome === 'TIED'
              ? 'TIED'
              : tally.outcome==='QUORUM_NOT_MET'?'QUORUM NOT MET':'MOTION NEGATIVED'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 220 125" className="w-56 h-32" aria-label="Division Semicircle Tally">
            <path
              d="M 25 110 A 85 85 0 0 1 195 110"
              fill="none"
              stroke="rgba(36,58,45,0.12)"
              strokeWidth="16"
              strokeLinecap="butt"
            />
            {ayeArc > 0 && (
              <path
                d="M 25 110 A 85 85 0 0 1 195 110"
                fill="none"
                stroke="#1f5c3e"
                strokeWidth="16"
                strokeDasharray={`${ayeArc} ${arcLen}`}
                strokeDashoffset="0"
              />
            )}
            {noArc > 0 && (
              <path
                d="M 25 110 A 85 85 0 0 1 195 110"
                fill="none"
                stroke="#be123c"
                strokeWidth="16"
                strokeDasharray={`${noArc} ${arcLen}`}
                strokeDashoffset={-ayeArc}
              />
            )}
            {abstainArc > 0 && (
              <path
                d="M 25 110 A 85 85 0 0 1 195 110"
                fill="none"
                stroke="#d97706"
                strokeWidth="16"
                strokeDasharray={`${abstainArc} ${arcLen}`}
                strokeDashoffset={-(ayeArc + noArc)}
              />
            )}
            <text x="110" y="92" textAnchor="middle" fill="#1c2e22" fontSize="22" fontWeight="700">
              {tally.totalVotes}/{tally.eligibleCount}
            </text>
            <text x="110" y="109" textAnchor="middle" fill="#526052" fontSize="10">
              {tally.participationPct}% Participation
            </text>
          </svg>
        </div>

        <div className="space-y-2.5 text-xs">
          <div>
            <div className="flex justify-between text-[#1f5c3e] font-semibold mb-1">
              <span>AYE (In favour)</span>
              <span>{tally.aye}</span>
            </div>
            <div className="h-2 rounded-full bg-[#243a2d]/10 overflow-hidden">
              <div className="h-full bg-[#1f5c3e] transition-all duration-500" style={{ width: `${ayePct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[#be123c] font-semibold mb-1">
              <span>NO (Against)</span>
              <span>{tally.no}</span>
            </div>
            <div className="h-2 rounded-full bg-[#243a2d]/10 overflow-hidden">
              <div className="h-full bg-[#be123c] transition-all duration-500" style={{ width: `${noPct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-amber-800 font-semibold mb-1">
              <span>ABSTAIN</span>
              <span>{tally.abstain}</span>
            </div>
            <div className="h-2 rounded-full bg-[#243a2d]/10 overflow-hidden">
              <div className="h-full bg-amber-600 transition-all duration-500" style={{ width: `${abstainPct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[#526052] mb-1">
              <span>Did not vote</span>
              <span>{tally.notVoted}</span>
            </div>
            <div className="h-1.5 rounded-full bg-[#243a2d]/10 overflow-hidden">
              <div className="h-full bg-[#8b99a7]" style={{ width: `${notVotedPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#243a2d]/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526052]">
        <span>
          Present &amp; Voting: <strong className="text-[#1c2e22]">{tally.presentAndVoting}</strong> · Quorum:{' '}
          <strong className={tally.quorumSatisfied ? 'text-[#1f5c3e]' : 'text-amber-700'}>
            {tally.quorumSatisfied ? 'Satisfied' : 'Not Satisfied'}
          </strong>
        </span>
        {declaredAt && (
          <span>
            Declared:{' '}
            {new Date(declaredAt).toLocaleString('en-IN', {
              timeZone: 'Asia/Kolkata',
              dateStyle: 'medium',
              timeStyle: 'short',
            })}{' '}
            IST
          </span>
        )}
      </div>
    </div>
  );
}
