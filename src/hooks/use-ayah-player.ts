import { useCallback, useEffect, useRef, useState } from "react";
import { ayahAudioUrl } from "@/lib/quran";

export interface PlayOptions {
  qari?: string;
  rate?: number;
  /** berapa kali rentang diulang */
  repeat?: number;
}

/** Memutar murottal per ayat secara berurutan, dengan pengulangan rentang. */
export function useAyahPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stateRef = useRef({ keys: [] as string[], index: 0, loopsLeft: 0, qari: undefined as string | undefined, rate: 1 });
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    setPlaying(false);
    setCurrent(null);
  }, []);

  const playIndex = useCallback((i: number) => {
    const st = stateRef.current;
    const key = st.keys[i];
    const audio = audioRef.current;
    if (!key || !audio) return;
    st.index = i;
    audio.src = ayahAudioUrl(key, st.qari);
    audio.playbackRate = st.rate;
    setCurrent(key);
    setPlaying(true);
    void audio.play().catch(() => setPlaying(false));
  }, []);

  const play = useCallback(
    (keys: string[], opts: PlayOptions = {}) => {
      if (!keys.length) return;
      if (!audioRef.current) {
        const a = new Audio();
        a.addEventListener("ended", () => {
          const st = stateRef.current;
          if (st.index + 1 < st.keys.length) playIndex(st.index + 1);
          else if (st.loopsLeft > 1) {
            st.loopsLeft -= 1;
            playIndex(0);
          } else {
            setPlaying(false);
            setCurrent(null);
          }
        });
        a.addEventListener("error", () => {
          setPlaying(false);
          setCurrent(null);
        });
        audioRef.current = a;
      }
      stateRef.current = { keys, index: 0, loopsLeft: opts.repeat ?? 1, qari: opts.qari, rate: opts.rate ?? 1 };
      playIndex(0);
    },
    [playIndex],
  );

  const setRate = useCallback((rate: number) => {
    stateRef.current.rate = rate;
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, []);

  useEffect(() => () => audioRef.current?.pause(), []);

  return { play, stop, setRate, current, playing };
}
