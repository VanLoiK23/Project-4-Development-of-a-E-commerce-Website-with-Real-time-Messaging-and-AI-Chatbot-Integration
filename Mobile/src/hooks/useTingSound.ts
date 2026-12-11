import { useCallback } from "react";
import { useAudioPlayer } from "expo-audio";

const tingSource = require("../../assets/sounds/ting.mp3");

export function useTingSound() {
  const player = useAudioPlayer(tingSource);

  return useCallback(() => {
    try {
      void player.seekTo(0);
      player.play();
    } catch {
    }
  }, [player]);
}