import React from 'react';
import { Sword, Sun, Moon, Shield } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  onOpenGallery: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onOpenGallery }) => {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-6 bg-black/45">
      <div className="w-full max-w-2xl rounded-2xl bg-[#192017]/95 border border-[#e8dec3]/20 p-8 shadow-2xl">
        <div className="flex items-center gap-2 text-xs text-[#d6ceb4] tracking-wide mb-3">
          <span>1인칭 액션 서바이벌 어드벤처</span>
          <span aria-hidden="true">·</span>
          <span>우사기 시점</span>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl text-[#fff8dc] leading-tight mb-4">
          우사기의 숲속 토벌 대모험
        </h1>

        <p className="text-sm sm:text-base text-[#dcd5c0] leading-relaxed mb-6">
          기괴하면서도 아기자기한 숲속에 밤의 위협이 드리웠습니다. 낮에는 숲을 탐험하며
          <strong className="text-[#ffe28a] font-semibold"> 보물상자</strong>와
          <strong className="text-[#ffe28a] font-semibold"> 밥솥</strong>을 찾고, 밤에는
          <strong className="text-[#ffe28a] font-semibold"> 안전 오두막</strong>에서 버티거나 토벌봉으로 괴물을 물리치세요.
          흩어진 치이카와, 시사, 랏코를 찾아내고 <strong className="text-[#ffe28a] font-semibold">랏코의 검</strong>으로 최종 괴물을 토벌해야 합니다!
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-7 text-xs text-[#e8e1cc]">
          <div className="rounded-xl bg-[#232c20] border border-[#e8dec3]/10 p-3.5">
            <div className="flex items-center gap-2 font-semibold text-[#ffe28a] mb-1">
              <Sun className="w-4 h-4" />
              <span>낮 파밍 &amp; 밤 생존</span>
            </div>
            <p className="text-[#bfb8a2] leading-relaxed">
              낮에 상자와 밥솥을 열고, 밤엔 오두막 침대에서 휴식하거나 전투하세요.
            </p>
          </div>
          <div className="rounded-xl bg-[#232c20] border border-[#e8dec3]/10 p-3.5">
            <div className="flex items-center gap-2 font-semibold text-[#ffe28a] mb-1">
              <Sword className="w-4 h-4" />
              <span>토벌봉 &amp; 기합 액션</span>
            </div>
            <p className="text-[#bfb8a2] leading-relaxed">
              좌클릭으로 토벌봉 공격! &quot;야하!&quot; &quot;우라!&quot; 기합과 [U] 강화 지원.
            </p>
          </div>
          <div className="rounded-xl bg-[#232c20] border border-[#e8dec3]/10 p-3.5">
            <div className="flex items-center gap-2 font-semibold text-[#ffe28a] mb-1">
              <Shield className="w-4 h-4" />
              <span>동료 구출 &amp; 보스 토벌</span>
            </div>
            <p className="text-[#bfb8a2] leading-relaxed">
              치이카와 · 시사를 구해 힘을 모으고 랏코의 검을 받아 최종 보스를 쓰러뜨리세요.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#e8dec3]/15">
          <div className="text-xs text-[#bfb8a2] flex flex-wrap gap-x-3 gap-y-1">
            <span><strong className="text-[#f5eed8]">WASD</strong> 이동</span>
            <span><strong className="text-[#f5eed8]">마우스</strong> 시점 · 공격</span>
            <span><strong className="text-[#f5eed8]">E</strong> 대화 · 상자 · 밥솥</span>
            <span><strong className="text-[#f5eed8]">Q</strong> 기합</span>
            <span><strong className="text-[#f5eed8]">Shift</strong> 달리기</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onOpenGallery}
              className="px-4 py-3 rounded-xl bg-[#252e23] hover:bg-[#313d2e] text-[#efe8d2] border border-[#e8dec3]/15 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              동료 캐릭터 시트
            </button>
            <button
              onClick={onStart}
              className="px-7 py-3 rounded-xl bg-[#f5cc4c] hover:bg-[#ffd866] active:scale-95 text-[#1f1a10] font-display text-lg font-bold transition-transform cursor-pointer whitespace-nowrap shrink-0"
            >
              모험 시작하기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
