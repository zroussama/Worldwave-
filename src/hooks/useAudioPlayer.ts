import { useEffect, useState } from 'react';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import type { PlayerState } from '../types/radio.ts';

export function useAudioPlayer(): PlayerState {
  const [state, setState] = useState<PlayerState>(() => audioPlayerService.getState());

  useEffect(() => {
    return audioPlayerService.subscribe(setState);
  }, []);

  return state;
}
