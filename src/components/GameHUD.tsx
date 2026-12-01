import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Heart,
  Home,
  Moon,
  Shield,
  Sun,
  Sword,
  Utensils,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { FloatingCry, HudState, WeaponType } from '../types/game';

interface GameHUDProps {
  hud: HudState;
  cries: FloatingCry[];
  toast: string | null;
  hasDialogue: boolean;
  onSelectWeapon: (w: WeaponType) => void;
  onUpgradeStick: () => void;
  onToggleMute: () => void;
  onResume: () => void;
  onRestart: () => void;
  onLockPointer: () => void;
  onOpenGallery: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  cries,
  toast,
  hasDialogue,
  onSelectWeapon,
  onUpgradeStick,
  onToggleMute,
  onResume,
  onRestart,
  onLockPointer,
  onOpenGallery,
}) => {
  const [questOpen, setQuestOpen] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') setQuestOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hungerPct = Math.max(0, Math.min(100, (hud.hunger / hud.maxHunger) * 100));
  const staminaPct = Math.max(0, Math.min(100, hud.stamina));
  const upgradeCost = hud.stickLevel;
  const canUpgrade = hud.materials >= upgradeCost;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Screen-edge Damage / Heal Feedback Tint */}
      {hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none border-8 border-red-500/70 bg-red-600/20"
          style={{ opacity: Math.min(1, hud.damageFlash) }}
        />
      )}
      {hud.healFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none border-4 border-emerald-400/50 bg-emerald-500/10"
          style={{ opacity: Math.min(1, hud.healFlash) }}
        />
      )}

      {/* Top Row: Vitals (Left) | Day/Night & Compass (Center) | Quest Tracker (Right) */}
      <div className="flex items-start justify-between gap-4 p-4">
        {/* Top-Left Vitals */}
        <div className="w-60 rounded-xl bg-[#151a14]/90 border border-[#f5e7c4]/15 p-3 shadow-lg pointer-events-auto">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 font-medium text-[#ffd0d6]">
              <Heart className="w-3.5 h-3.5 text-[#ff5c77]" />
              <span>체력</span>
            </span>
            <span className="font-mono-num text-[#f8f5ec]">
              {hud.hp} / {hud.maxHp}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#293127] overflow-hidden mb-2.5">
            <div
              className="h-full bg-[#ef536f] transition-all duration-150"
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 font-medium text-[#ffe3a3]">
              <Utensils className="w-3.5 h-3.5 text-[#f7b538]" />
              <span>허기</span>
            </span>
            <span className="font-mono-num text-[#f8f5ec]">{hud.hunger}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#293127] overflow-hidden mb-2.5">
            <div
              className="h-full bg-[#f5b73b] transition-all duration-150"
              style={{ width: `${hungerPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#b8c4b2] mb-1">
            <span>기력</span>
            <span className="font-mono-num">{hud.stamina}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-[#293127] overflow-hidden mb-2.5">
            <div
              className="h-full bg-[#6ec49c] transition-all duration-100"
              style={{ width: `${staminaPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#f5e7c4]/10 text-xs text-[#dfd8c2]">
            <span>강화 재료 {hud.materials}개</span>
            <span aria-hidden="true">·</span>
            <span>상자 {hud.chestsOpened}/{hud.totalChests}</span>
          </div>
        </div>

        {/* Top-Center: Day/Night & Compass Strip */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-3 rounded-xl bg-[#151a14]/90 border border-[#f5e7c4]/15 px-4 py-2 shadow-lg">
            {hud.isNight ? (
              <Moon className="w-4 h-4 text-[#9cb8ff]" />
            ) : (
              <Sun className="w-4 h-4 text-[#ffd15c]" />
            )}
            <span className="font-mono-num text-sm font-bold text-[#fff8dc]">
              DAY {hud.dayCount}
            </span>
            <span className="text-[#8d9686]" aria-hidden="true">·</span>
            <span
              className={`text-sm font-medium ${
                hud.isNight ? 'text-[#a8c0ff]' : 'text-[#ffe082]'
              }`}
            >
              {hud.clockLabel}
            </span>
            {hud.inSafeHut && (
              <>
                <span className="text-[#8d9686]" aria-hidden="true">·</span>
                <span className="flex items-center gap-1 text-xs text-[#8de0a8] font-semibold">
                  <Home className="w-3.5 h-3.5" />
                  <span>오두막 안전지대</span>
                </span>
              </>
            )}
          </div>

          {/* Directional Compass Strip */}
          <div className="relative w-80 sm:w-96 h-8 rounded-lg bg-[#151a14]/88 border border-[#f5e7c4]/15 overflow-hidden flex items-center justify-center">
            <Compass className="w-3.5 h-3.5 text-[#7f8a78] mr-1.5 shrink-0" />
            <div className="relative flex-1 h-full overflow-hidden">
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#f5e7c4]/25" />
              {hud.compassMarkers.map((m) => {
                // Clamp visible range to +-85 deg
                const clamped = Math.max(-85, Math.min(85, m.angleDeg));
                const leftPct = 50 + (clamped / 85) * 44;
                const colorClass =
                  m.kind === 'boss'
                    ? 'text-[#ff7088]'
                    : m.kind === 'hut'
                    ? 'text-[#87dba4]'
                    : 'text-[#ffe07d]';
                return (
                  <div
                    key={m.id}
                    className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-[11px] font-medium whitespace-nowrap ${colorClass}`}
                    style={{ left: `${leftPct}%` }}
                  >
                    {m.label} {m.distance}m
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top-Right: Collapsible Quest Tracker + Audio Toggle */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenGallery}
              className="px-3 py-2 rounded-lg bg-[#151a14]/90 border border-[#f5e7c4]/15 text-xs font-medium text-[#efe8d2] hover:bg-[#222a20] cursor-pointer whitespace-nowrap"
            >
              동료 시트
            </button>
            <button
              onClick={onToggleMute}
              title={hud.muted ? '소리 켜기 (M)' : '음소거 (M)'}
              className="p-2 rounded-lg bg-[#151a14]/90 border border-[#f5e7c4]/15 text-[#efe8d2] hover:bg-[#222a20] cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setQuestOpen((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151a14]/90 border border-[#f5e7c4]/15 text-xs font-medium text-[#efe8d2] hover:bg-[#222a20] cursor-pointer whitespace-nowrap"
            >
              <span>목표</span>
              {questOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {questOpen && (
            <div className="w-64 rounded-xl bg-[#151a14]/90 border border-[#f5e7c4]/15 p-3.5 shadow-lg">
              <div className="text-xs font-bold text-[#ffe28a] mb-1">
                {hud.objectiveTitle}
              </div>
              <p className="text-xs text-[#d6cfba] leading-relaxed mb-2.5">
                {hud.objectiveDetail}
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-2 border-t border-[#f5e7c4]/10 text-[11px]">
                <span className={hud.rescuedChiikawa ? 'text-[#8de0a8]' : 'text-[#9aa394]'}>
                  치이카와 {hud.rescuedChiikawa ? '완료' : '대기'}
                </span>
                <span className="text-[#5e6659]" aria-hidden="true">·</span>
                <span className={hud.rescuedShisa ? 'text-[#8de0a8]' : 'text-[#9aa394]'}>
                  시사 {hud.rescuedShisa ? '완료' : '대기'}
                </span>
                <span className="text-[#5e6659]" aria-hidden="true">·</span>
                <span className={hud.hasSword ? 'text-[#8de0a8]' : 'text-[#9aa394]'}>
                  랏코의 검 {hud.hasSword ? '획득' : '대기'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Boss HP Bar */}
      {hud.bossActive && (
        <div
          className={`fixed top-24 left-1/2 -translate-x-1/2 w-[min(460px,90vw)] rounded-xl px-4 py-2.5 shadow-xl border ${
            hud.bossPhase === 2
              ? 'bg-[#1a0d14]/94 border-[#ff2e55]/65'
              : 'bg-[#1b1218]/92 border-[#ff5274]/40'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm text-[#ff8fa3]">
                {hud.bossPhase === 2 ? '각성한 심연의 괴물' : '심연의 거대 괴물'}
              </span>
              {hud.bossPhase === 2 && (
                <span className="text-[11px] font-bold text-[#ff4d6d]">2페이즈 각성</span>
              )}
              {hud.bossInvulnerable && (
                <span className="text-[11px] font-bold text-[#ffe082]">무적 상태</span>
              )}
            </div>
            <span className="font-mono-num text-[#ffd6de]">
              {hud.bossInvulnerable ? '무적' : `${hud.bossHp} / ${hud.bossMaxHp}`}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#331a24] overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                hud.bossInvulnerable
                  ? 'bg-[#ffd166]'
                  : hud.bossPhase === 2
                  ? 'bg-[#ff1e42]'
                  : 'bg-[#ff3b63]'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%` }}
            />
          </div>
          {hud.bossTailTelegraph && (
            <div className="mt-1.5 text-center text-xs font-bold text-[#ff7a8a]">
              경고: 전방 꼬리 광역 공격이 다가옵니다! 좌우 또는 뒤로 피하세요!
            </div>
          )}
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 rounded-xl bg-[#192017]/95 border border-[#ffe082]/40 px-4 py-2 text-xs sm:text-sm font-medium text-[#fff3c4] shadow-xl whitespace-nowrap ${
            hud.bossActive ? 'top-44' : 'top-28'
          }`}
        >
          {toast}
        </div>
      )}

      {/* Center Crosshair */}
      {!hasDialogue && hud.phase === 'playing' && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="w-2 h-2 rounded-full border border-white/80 bg-white/30" />
        </div>
      )}

      {/* Floating Usagi Battle Cries & Combat Popups */}
      {cries.map((c) => (
        <div
          key={c.id}
          className={`fixed animate-cry font-display font-bold pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] ${
            c.tone === 'usagi'
              ? 'text-2xl sm:text-3xl text-[#ffe46b]'
              : c.tone === 'critical'
              ? 'text-2xl text-[#80e5ff]'
              : c.tone === 'heal'
              ? 'text-xl text-[#85f2a6]'
              : 'text-xl text-[#ff6b82]'
          }`}
          style={{ left: `${c.xPercent}%`, top: `${c.yPercent}%` }}
        >
          {c.text}
        </div>
      ))}

      {/* Interact Prompt */}
      {!hasDialogue && hud.interactPrompt && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 rounded-xl bg-[#151a14]/95 border border-[#ffe28a]/50 px-5 py-2.5 text-center shadow-xl">
          <div className="text-sm font-bold text-[#fff3c4]">
            [E] {hud.interactPrompt.label}
          </div>
          {hud.interactPrompt.sublabel && (
            <div className="text-xs text-[#cfc8b4] mt-0.5">{hud.interactPrompt.sublabel}</div>
          )}
        </div>
      )}

      {/* Bottom Weapon & Action Dock */}
      {!hasDialogue && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-2 rounded-xl bg-[#151a14]/90 border border-[#f5e7c4]/15 p-1.5 shadow-xl">
            <button
              onClick={() => onSelectWeapon('stick')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                hud.weapon === 'stick'
                  ? 'bg-[#f5cc4c] text-[#1c170e] font-bold'
                  : 'text-[#dfd8c2] hover:bg-[#262f24]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>[1] 토벌봉 Lv.{hud.stickLevel}</span>
            </button>

            <button
              onClick={() => onSelectWeapon('sword')}
              disabled={!hud.hasSword}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                !hud.hasSword
                  ? 'text-[#6c7567] cursor-not-allowed'
                  : hud.weapon === 'sword'
                  ? 'bg-[#73c2ff] text-[#0c1a29] font-bold cursor-pointer'
                  : 'text-[#dfd8c2] hover:bg-[#262f24] cursor-pointer'
              }`}
            >
              <Sword className="w-3.5 h-3.5" />
              <span>{hud.hasSword ? '[2] 랏코의 검' : '[2] 랏코의 검 (미획득)'}</span>
            </button>

            <div className="w-px h-5 bg-[#f5e7c4]/15 mx-0.5" />

            <button
              onClick={onUpgradeStick}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                canUpgrade
                  ? 'bg-[#354b32] hover:bg-[#446040] text-[#b9f6ca] border border-[#7ce098]/30'
                  : 'bg-[#20261e] text-[#8d9686]'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>[U] 강화 ({upgradeCost})</span>
            </button>
          </div>

          <div className="text-[11px] text-[#ccc5b0]/90 flex items-center gap-2.5 bg-[#121611]/75 px-3 py-1 rounded-lg">
            <span>좌클릭: 공격</span>
            <span aria-hidden="true">·</span>
            <span>Q: 기합</span>
            <span aria-hidden="true">·</span>
            <span>E: 상호작용</span>
            <span aria-hidden="true">·</span>
            {!hud.pointerLocked && (
              <button
                onClick={onLockPointer}
                className="text-[#ffe28a] underline cursor-pointer"
              >
                화면 클릭해 시점 고정
              </button>
            )}
            {hud.pointerLocked && <span>ESC: 커서 해제</span>}
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 pointer-events-auto">
          <div className="w-80 rounded-2xl bg-[#181f17] border border-[#f5e7c4]/20 p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl text-[#fff8dc] mb-2">일시 정지</h2>
            <p className="text-xs text-[#c7c0ab] mb-5">
              숲속 탐험이 잠시 멈췄습니다.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={onResume}
                className="w-full py-2.5 rounded-xl bg-[#f5cc4c] hover:bg-[#ffd866] text-[#1c170e] font-bold text-sm cursor-pointer"
              >
                계속하기
              </button>
              <button
                onClick={onOpenGallery}
                className="w-full py-2.5 rounded-xl bg-[#273025] hover:bg-[#333f30] text-[#efe8d2] text-sm cursor-pointer"
              >
                동료 캐릭터 시트 보기
              </button>
              <button
                onClick={onRestart}
                className="w-full py-2.5 rounded-xl bg-[#273025] hover:bg-[#333f30] text-[#efe8d2] text-sm cursor-pointer"
              >
                처음부터 다시 시작
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
