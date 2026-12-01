import React from 'react';
import { HudState } from '../types/game';

interface EndScreenProps {
  hud: HudState;
  onRestart: () => void;
}

export const EndScreen: React.FC<EndScreenProps> = ({ hud, onRestart }) => {
  const isVictory = hud.phase === 'victory';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-black/70">
      <div className="w-full max-w-lg rounded-2xl bg-[#181f17]/95 border border-[#f5e7c4]/25 p-8 text-center shadow-2xl">
        <div className="text-xs font-medium text-[#cfc8b4] mb-2">
          {isVictory ? '최종 토벌 완료' : '탐험 실패'}
        </div>

        <h2
          className={`font-display text-4xl mb-3 ${
            isVictory ? 'text-[#ffe478]' : 'text-[#ff7d92]'
          }`}
        >
          {isVictory ? '야하!! 최종 괴물 토벌 성공!' : '숲의 밤을 버티지 못했습니다'}
        </h2>

        <p className="text-sm text-[#dbd4be] leading-relaxed mb-6">
          {isVictory
            ? '우사기가 랏코의 검으로 심연의 거대 괴물을 쓰러뜨렸습니다! 치이카와, 하치와레, 시사, 랏코 모두 무사히 재회해 숲에 다시 평화가 찾아왔습니다!'
            : '밤의 괴물들이나 배고픔에 의해 쓰러졌습니다. 낮 동안 보물상자와 밥솥을 충분히 챙기고 안전 오두막을 활용해 다시 도전해 보세요!'}
        </p>

        <div className="grid grid-cols-3 gap-3 mb-7 text-center">
          <div className="rounded-xl bg-[#232b21] p-3">
            <div className="text-[11px] text-[#aab2a3] mb-1">생존 일수</div>
            <div className="font-mono-num text-lg font-bold text-[#fff8dc]">
              {hud.dayCount}일
            </div>
          </div>
          <div className="rounded-xl bg-[#232b21] p-3">
            <div className="text-[11px] text-[#aab2a3] mb-1">토벌한 괴물</div>
            <div className="font-mono-num text-lg font-bold text-[#fff8dc]">
              {hud.monstersDefeated}마리
            </div>
          </div>
          <div className="rounded-xl bg-[#232b21] p-3">
            <div className="text-[11px] text-[#aab2a3] mb-1">열은 보물상자</div>
            <div className="font-mono-num text-lg font-bold text-[#fff8dc]">
              {hud.chestsOpened}/{hud.totalChests}
            </div>
          </div>
        </div>

        <button
          onClick={onRestart}
          className="px-8 py-3 rounded-xl bg-[#f5cc4c] hover:bg-[#ffd866] text-[#1c170e] font-display text-lg font-bold cursor-pointer"
        >
          다시 모험하기
        </button>
      </div>
    </div>
  );
};
