import React, { useState } from 'react';
import { NpcId } from '../types/game';

interface CharacterPortraitProps {
  npcId: NpcId;
  mood: 'tearful' | 'scared' | 'cheerful' | 'determined';
}

const NPC_AVATAR_MAP: Record<NpcId, { src: string; alt: string }> = {
  hachiware: {
    src: './assets/aistudio/3_b93ad8cf.jfif',
    alt: '하치와레 프로필',
  },
  chiikawa: {
    src: './assets/aistudio/12412414_4991cf5f.jfif',
    alt: '치이카와 프로필',
  },
  shisa: {
    src: './assets/aistudio/1243_50251f1b.jfif',
    alt: '시사 프로필',
  },
  rakko: {
    src: './assets/aistudio/2134_de25b98f.jfif',
    alt: '랏코 프로필',
  },
};

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({ npcId }) => {
  const [failed, setFailed] = useState(false);
  const avatar = NPC_AVATAR_MAP[npcId];

  if (failed) {
    return (
      <div className="w-20 h-20 shrink-0 rounded-xl bg-[#273025] border border-[#f5e7c4]/25 flex items-center justify-center font-display text-sm text-[#ffe28a]">
        {avatar.alt.split(' ')[0]}
      </div>
    );
  }

  return (
    <img
      src={avatar.src}
      alt={avatar.alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-20 h-20 shrink-0 rounded-xl object-cover bg-white border-2 border-[#f5e7c4]/40 shadow-md"
    />
  );
};
