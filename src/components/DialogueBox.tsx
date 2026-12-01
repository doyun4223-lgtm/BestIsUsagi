import React from 'react';
import { DialogueChoice, DialogueState } from '../types/game';
import { CharacterPortrait } from './CharacterPortrait';

interface DialogueBoxProps {
  dialogue: DialogueState;
  onChoice: (choice: DialogueChoice) => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({ dialogue, onChoice }) => {
  return (
    <div className="fixed inset-x-0 bottom-6 z-30 flex justify-center px-4 pointer-events-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-[#191e18]/95 border border-[#f5e7c4]/25 p-5 shadow-2xl">
        <div className="flex items-start gap-4">
          <CharacterPortrait npcId={dialogue.npcId} mood={dialogue.mood} />

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-display text-lg text-[#ffe28a]">{dialogue.speaker}</span>
              <span className="text-xs text-[#a9a28d]">[E] 또는 버튼 클릭</span>
            </div>

            <p className="text-sm sm:text-base text-[#f6f1e2] leading-relaxed mb-4">
              {dialogue.text}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              {dialogue.choices.map((choice, idx) => (
                <button
                  key={idx}
                  onClick={() => onChoice(choice)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    idx === 0
                      ? 'bg-[#f5cc4c] hover:bg-[#ffd966] text-[#1c170e] font-bold'
                      : 'bg-[#2a3327] hover:bg-[#374233] text-[#efe8d2] border border-[#f5e7c4]/15'
                  }`}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
