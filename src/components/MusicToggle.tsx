import { useEffect, useRef, useState } from "react";
import { Music } from "lucide-react";

/**
 * Light generative ambient background music built with the Web Audio API.
 * No external audio file needed: warm evolving pad chords + sparse soft bells.
 * The whole audio graph is created on play and fully closed on stop.
 * Starts only after a user gesture (browser autoplay policy).
 */
export function MusicToggle() {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const cleanupTimers = useRef<number[]>([]);

  const clearSchedulers = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    cleanupTimers.current.forEach((t) => window.clearTimeout(t));
    cleanupTimers.current = [];
  };

  const stop = () => {
    clearSchedulers();
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (ctx && master) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
      master.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    }
    window.setTimeout(() => {
      if (ctxRef.current) {
        void ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
        masterRef.current = null;
      }
    }, 600);
  };

  const start = () => {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;

    const ctx = new AC();
    ctxRef.current = ctx;
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    masterRef.current = master;
    void ctx.resume();

    // Gentle fade-in
    const t0 = ctx.currentTime;
    master.gain.exponentialRampToValueAtTime(0.05, t0 + 2.4);

    // Warm pad chord progression — calm Cmaj7 / Am7 / Fmaj7 / G6
    const chords: number[][] = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];

    const playPad = (freqs: number[]) => {
      if (ctx.state === "closed") return;
      const t = ctx.currentTime;
      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.0001, t);
      padGain.gain.linearRampToValueAtTime(0.15, t + 2.4);
      padGain.gain.linearRampToValueAtTime(0.0001, t + 7.6);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(850, t);
      filter.frequency.linearRampToValueAtTime(1350, t + 3.5);
      filter.Q.value = 0.6;

      padGain.connect(filter);
      filter.connect(master);

      freqs.forEach((f, i) => {
        [-4, 5].forEach((detune) => {
          const osc = ctx.createOscillator();
          osc.type = i % 2 === 0 ? "sine" : "triangle";
          osc.frequency.value = f;
          osc.detune.value = detune;
          const g = ctx.createGain();
          g.gain.value = detune < 0 ? 0.5 : 0.26;
          osc.connect(g);
          g.connect(padGain);
          osc.start(t);
          osc.stop(t + 8);
        });
      });
    };

    // Soft feedback delay space for the bells
    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.42;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(master);

    const bellScale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

    const playBell = () => {
      if (ctx.state === "closed" || Math.random() < 0.3) return;
      const t = ctx.currentTime;
      const f = bellScale[Math.floor(Math.random() * bellScale.length)];
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.085, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      osc.connect(g);
      g.connect(master);
      g.connect(delay);
      osc.start(t);
      osc.stop(t + 2);
    };

    let chordIdx = 0;
    playPad(chords[chordIdx]);
    timerRef.current = window.setInterval(() => {
      chordIdx = (chordIdx + 1) % chords.length;
      playPad(chords[chordIdx]);
      playBell();
    }, 4200);
    cleanupTimers.current.push(window.setTimeout(playBell, 1500));
  };

  const toggle = () => {
    if (playing) {
      stop();
      setPlaying(false);
    } else {
      start();
      setPlaying(true);
    }
  };

  useEffect(() => {
    return () => {
      clearSchedulers();
      if (ctxRef.current) void ctxRef.current.close().catch(() => {});
    };
  }, []);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      title={playing ? "إيقاف الموسيقى الخلفية" : "تشغيل موسيقى خلفية خفيفة"}
      className={`fixed bottom-4 left-4 z-40 flex cursor-pointer items-center gap-2.5 rounded-full border px-4 py-2.5 text-xs font-extrabold shadow-2xl backdrop-blur-md transition-all duration-300 sm:bottom-6 sm:left-6 ${
        playing
          ? "border-sky-400/50 bg-sky-500/20 text-sky-100 shadow-sky-500/20"
          : "border-white/15 bg-[#0d1420]/90 text-slate-200 shadow-black/60 hover:border-sky-400/40 hover:text-white"
      }`}
    >
      {playing ? (
        <span className="flex h-4 items-end gap-[3px]" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="w-[3px] rounded-full bg-sky-300"
              style={{
                height: "100%",
                animation: `music-eq 0.9s ease-in-out ${i * 0.15}s infinite`,
                transformOrigin: "bottom",
              }}
            />
          ))}
        </span>
      ) : (
        <Music className="h-4 w-4 text-sky-400" />
      )}
      <span>{playing ? "موسيقى تعمل" : "موسيقى خلفية"}</span>
      <style>{`
        @keyframes music-eq {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1); }
        }
      `}</style>
    </button>
  );
}
