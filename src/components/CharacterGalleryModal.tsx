import React, { useState } from 'react';
import { X } from 'lucide-react';
import { NpcId } from '../types/game';
import hachiwareSheet from '../assets/images/hachiware_character_sheet_1794891996829.jpg';
import chiikawaSheet from '../assets/images/chiikawa_character_sheet_1794891997744.jpg';
import shisaSheet from '../assets/images/shisa_character_sheet_1794891998399.jpg';
import rakkoSheet from '../assets/images/rakko_character_sheet_1794891999249.jpg';

interface CharacterGalleryModalProps {
  onClose: () => void;
}

interface SheetEntry {
  id: NpcId;
  name: string;
  role: string;
  imageSrc: string;
  traits: string;
}

const SHEETS: SheetEntry[] = [
  {
    id: 'hachiware',
    name: '하치와레',
    role: '길잡이 & 튜토리얼 동료',
    imageSrc: hachiwareSheet,
    traits: '하늘색 V자 가르마 앞머리와 뾰족한 고양이 귀, 사선 스트랩 포셰트, 다양한 감정 표현',
  },
  {
    id: 'chiikawa',
    name: '치이카와',
    role: '산딸기 숲의 겁 많은 친구',
    imageSrc: chiikawaSheet,
    traits: '순백색 둥근 몸체, 핑크 곰돌이 포셰트, 겁에 질려 우는 표정부터 안도하는 미소까지',
  },
  {
    id: 'shisa',
    name: '시사',
    role: '라멘 사당의 수호자',
    imageSrc: shisaSheet,
    traits: '연노란 털과 3단 살구빛 갈기, 하트 모양 눈썹, 하늘색 뚜껑의 라멘 도시락',
  },
  {
    id: 'rakko',
    name: '랏코',
    role: '전설의 검을 지닌 최강 전사',
    imageSrc: rakkoSheet,
    traits: '눈 위 4각 별 흉터, 결연한 표정, 검정 단추 망토와 등에 멘 랏코의 검',
  },
];

export const CharacterGalleryModal: React.FC<CharacterGalleryModalProps> = ({ onClose }) => {
  const [selectedId, setSelectedId] = useState<NpcId>('hachiware');
  const current = SHEETS.find((s) => s.id === selectedId) ?? SHEETS[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-black/75 pointer-events-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-[#181f17] border border-[#f5e7c4]/20 p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#f5e7c4]/15">
          <div>
            <h2 className="font-display text-2xl text-[#fff8dc]">동료 캐릭터 시트 &amp; 표정 스프라이트</h2>
            <p className="text-xs text-[#bfb8a2] mt-0.5">
              3D 숲속 모험에 등장하는 동료들의 전후좌우 및 표정 시트입니다.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="p-2 rounded-lg bg-[#252e23] hover:bg-[#313d2f] text-[#f5eed8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 my-4">
          {SHEETS.map((sheet) => (
            <button
              key={sheet.id}
              onClick={() => setSelectedId(sheet.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedId === sheet.id
                  ? 'bg-[#f5cc4c] text-[#1c170e] font-bold'
                  : 'bg-[#232c20] text-[#dfd8c2] hover:bg-[#2f3a2c]'
              }`}
            >
              {sheet.name}
            </button>
          ))}
        </div>

        <div className="rounded-xl overflow-hidden bg-[#f6f4ef] border border-[#f5e7c4]/20">
          <img
            src={current.imageSrc}
            alt={`${current.name} 캐릭터 시트 및 표정 스프라이트`}
            referrerPolicy="no-referrer"
            className="w-full aspect-video object-contain bg-[#f6f4ef]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-4 text-xs sm:text-sm">
          <div>
            <span className="font-bold text-[#ffe28a]">{current.name}</span>
            <span className="mx-2 text-[#7c8576]" aria-hidden="true">·</span>
            <span className="text-[#dcd5c0]">{current.role}</span>
          </div>
          <p className="text-xs text-[#b8b19c]">{current.traits}</p>
        </div>
      </div>
    </div>
  );
};
