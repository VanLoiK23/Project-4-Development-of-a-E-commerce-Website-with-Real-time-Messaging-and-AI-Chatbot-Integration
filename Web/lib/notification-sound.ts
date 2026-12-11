let tingAudio: HTMLAudioElement | null = null;

export function playTingTingSound() {
    if (typeof window === "undefined") return;

    try {
        if (!tingAudio) {
            tingAudio = new Audio("/sounds/ting.mp3");
            tingAudio.volume = 0.8;
        }

        tingAudio.currentTime = 0;
        void tingAudio.play().catch(() => {
        });
    } catch {
    }
}