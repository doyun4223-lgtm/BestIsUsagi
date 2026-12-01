import { DialogueState, NpcId, QuestStage } from '../types/game';

export function buildNpcDialogue(
  npcId: NpcId,
  stepIndex: number,
  context: {
    questStage: QuestStage;
    rescuedChiikawa: boolean;
    rescuedShisa: boolean;
    hasSword: boolean;
    preparedSupplies: boolean;
  }
): DialogueState {
  if (npcId === 'hachiware') {
    if (context.questStage === 'tutorial_hachiware' || stepIndex <= 3) {
      if (stepIndex === 0) {
        return {
          npcId: 'hachiware',
          speaker: '하치와레',
          mood: 'tearful',
          stepIndex: 0,
          text:
            '우사기쨩...! 다행이야, 무사했구나! 지금 세상이 너무 위험해졌어... 치이카와랑 시사, 그리고 랏코 씨가 뿔뿔이 흩어졌지 뭐야. 특히 랏코 씨의 "검"이 없으면 이 숲의 거대한 괴물들을 절대 쓰러뜨릴 수 없어!',
          choices: [
            { label: '조작법 & 생존 안내 듣기', action: 'tutorial_step', nextStep: 1 },
            { label: '바로 준비하러 가기 (야하!)', action: 'close' },
          ],
        };
      }
      if (stepIndex === 1) {
        return {
          npcId: 'hachiware',
          speaker: '하치와레',
          mood: 'determined',
          stepIndex: 1,
          text:
            '[낮과 밤 생존] 낮에는 괴물들이 숨어 있으니 숲을 탐험하고 파밍해야 해! 하지만 해가 지고 밤이 오면 숲 전체가 어두워지면서 무서운 괴물들이 사방에서 나타나. 위험할 땐 "안전 오두막" 안으로 들어가 침대에서 밤을 보낼 수 있어!',
          choices: [
            { label: '다음: 밥솥 & 보물상자 설명', action: 'tutorial_step', nextStep: 2 },
            { label: '알겠어! (우라!)', action: 'close' },
          ],
        };
      }
      if (stepIndex === 2) {
        return {
          npcId: 'hachiware',
          speaker: '하치와레',
          mood: 'cheerful',
          stepIndex: 2,
          text:
            '[밥솥 & 상자] 캠프나 숲속에 놓인 "밥솥" 앞에서 [E] 키를 누르면 따뜻한 흰쌀밥으로 허기와 체력을 회복해! "보물상자"를 열면 회복약과 무기 강화 재료를 얻을 수 있으니 꼭 챙겨!',
          choices: [
            { label: '다음: 토벌봉 전투 설명', action: 'tutorial_step', nextStep: 3 },
          ],
        };
      }
      return {
        npcId: 'hachiware',
        speaker: '하치와레',
        mood: 'determined',
        stepIndex: 3,
        text:
          '[토벌봉 전투] 마우스 좌클릭으로 우사기쨩 특유의 토벌봉을 휘두르고, [U] 키로 재료를 써서 토벌봉을 강화할 수 있어! 먼저 바로 옆 오두막과 밥솥, 상자에서 보급품을 챙긴 뒤 치이카와랑 시사를 찾으러 가자!',
        choices: [{ label: '야하! 출발하자!', action: 'close' }],
      };
    }

    if (context.questStage === 'stage1_prepare') {
      return {
        npcId: 'hachiware',
        speaker: '하치와레',
        mood: 'determined',
        stepIndex: 0,
        text:
          '먼저 주변에 있는 보물상자나 밥솥을 확인하고, 오두막 위치도 익혀두자! 준비가 끝나면 치이카와와 시사가 있는 숲으로 향하는 거야!',
        choices: [
          { label: '생존 팁 다시 듣기', action: 'tutorial_step', nextStep: 1 },
          { label: '알겠어!', action: 'close' },
        ],
      };
    }

    if (context.questStage === 'stage2_companions') {
      return {
        npcId: 'hachiware',
        speaker: '하치와레',
        mood: 'tearful',
        stepIndex: 0,
        text: `우사기쨩, 조심해! ${
          !context.rescuedChiikawa ? '서남쪽 산딸기 숲 근처에서 치이카와 울음소리가 들렸어. ' : ''
        }${
          !context.rescuedShisa ? '동남쪽 라멘 사당 쪽엔 시사가 혼자 버티고 있을 거야!' : ''
        } 나침반 표시를 보고 꼭 구해줘!`,
        choices: [{ label: '금방 데려올게! (우캬!)', action: 'close' }],
      };
    }

    if (context.questStage === 'stage3_rakko') {
      return {
        npcId: 'hachiware',
        speaker: '하치와레',
        mood: 'cheerful',
        stepIndex: 0,
        text:
          '치이카와랑 시사 모두 무사히 돌아왔어! 이제 북쪽 안개 언덕에 계신 최강의 전사 랏코 씨를 만나서 "랏코의 검"을 받아와야 해!',
        choices: [{ label: '랏코 씨에게 가보자!', action: 'close' }],
      };
    }

    return {
      npcId: 'hachiware',
      speaker: '하치와레',
      mood: 'determined',
      stepIndex: 0,
      text:
        '랏코 씨의 검을 손에 넣었구나...! 남쪽 깊은 숲 제단에 있는 최종 괴물만 쓰러뜨리면 모두 예전처럼 평화롭게 라멘을 먹을 수 있을 거야. 힘내, 우사기쨩!',
      choices: [{ label: '야하!! 맡겨둬!', action: 'close' }],
    };
  }

  if (npcId === 'chiikawa') {
    if (!context.rescuedChiikawa) {
      return {
        npcId: 'chiikawa',
        speaker: '치이카와',
        mood: 'scared',
        stepIndex: 0,
        text:
          '우, 우사기...!! 흐앙... 괴물들이 너무 무서워서 계속 숨어 있었어... 혼자선 한 발짝도 못 움직이겠어... 같이 오두막으로 돌아가자! (치이카와의 용기 버프: 최대 체력 +30 & 체력 회복!)',
        choices: [{ label: '우라! 걱정 마, 같이 가자!', action: 'heal' }],
      };
    }
    return {
      npcId: 'chiikawa',
      speaker: '치이카와',
      mood: 'cheerful',
      stepIndex: 0,
      text:
        '우사기! 하치와레랑 같이 안전하게 기다리고 있을게...! 다치지 말고 꼭 조심해서 싸워야 해...!',
      choices: [{ label: '야하! (토닥토닥)', action: 'close' }],
    };
  }

  if (npcId === 'shisa') {
    if (!context.rescuedShisa) {
      return {
        npcId: 'shisa',
        speaker: '시사',
        mood: 'determined',
        stepIndex: 0,
        text:
          '오오! 우사기 선배님! 밤마다 괴물들이 몰려와서 사당을 지키느라 정신이 없었사와요! 선배님 덕분에 살았사와요! 이 특제 라멘 육수 기운 받으시고 캠프로 합류하겠사와요! (공격력 +8 & 스태미나 회복!)',
        choices: [{ label: '우캬! 라멘 파워!', action: 'heal' }],
      };
    }
    return {
      npcId: 'shisa',
      speaker: '시사',
      mood: 'cheerful',
      stepIndex: 0,
      text:
        '우사기 선배님, 언제든 캠프에서 쉬었다 가시와요! 모두 함께라면 거대한 괴물도 문제없사와요!',
      choices: [{ label: '야하!', action: 'close' }],
    };
  }

  // Rakko
  if (!context.hasSword) {
    if (!context.rescuedChiikawa || !context.rescuedShisa) {
      return {
        npcId: 'rakko',
        speaker: '랏코',
        mood: 'determined',
        stepIndex: 0,
        text:
          '우사기인가. 아직 치이카와와 시사가 숲에 고립되어 있다더군. 동료들을 먼저 안전한 곳으로 구출한 뒤 다시 날 찾아오도록 해. 그때 내 검을 맡기겠다.',
        choices: [{ label: '치이카와와 시사부터 구하자!', action: 'close' }],
      };
    }
    return {
      npcId: 'rakko',
      speaker: '랏코',
      mood: 'determined',
      stepIndex: 0,
      text:
        '훌륭하다, 우사기. 동료들을 모두 구해낸 네 담력과 토벌 실력이라면 이 검을 다룰 자격이 충분해. 자, 내 검 "랏코의 검"을 받아라! 남쪽 심연의 제단에 도사린 거대 괴물을 토벌해 줘!',
      choices: [{ label: '랏코의 검 장착하기! (야하!!)', action: 'claim_sword' }],
    };
  }

  return {
    npcId: 'rakko',
    speaker: '랏코',
    mood: 'determined',
    stepIndex: 0,
    text:
      '내 검이 빛을 발하고 있군. 숫자 [2] 키로 언제든 검을 쥘 수 있다. 남쪽 깊은 숲의 제단에서 거대 괴물의 숨통을 끊고 오너라!',
    choices: [{ label: '하아!! 바로 가자!', action: 'close' }],
  };
}
