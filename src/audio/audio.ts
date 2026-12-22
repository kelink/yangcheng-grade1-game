import type { AudioSettings, BattleTheme, Rarity, SaveDataV7 } from '../types/index.ts';

let cachedVoices: SpeechSynthesisVoice[] = [];

export function refreshVoices(): SpeechSynthesisVoice[] {
  try {
    if (typeof window === 'undefined' || typeof window.speechSynthesis === 'undefined') return [];
    const list = window.speechSynthesis.getVoices() || [];
    if (list.length) cachedVoices = list;
    return cachedVoices;
  } catch {
    return [];
  }
}

const ZH_PREFERRED = [
  /xiaoxiao/i, /xiaoyi/i, /yunxi/i, /xiaobei/i, /yunyang/i,
  /ting[\s-]?ting/i, /mei[\s-]?jia/i, /google\s*普通话/i, /neural/i, /natural/i,
  /online/i, /sin[\s-]?ji/i, /yu[\s-]?shu/i,
];
const EN_PREFERRED = [
  /jenny/i, /aria/i, /ana/i, /ava/i, /zoe/i, /samantha/i,
  /google\s*us\s*english/i, /neural/i, /natural/i, /online/i, /allison/i, /karen/i,
];

function scoreVoice(v: SpeechSynthesisVoice, isZh: boolean): number {
  const lang = (v.lang || '').toLowerCase();
  const name = v.name || '';
  let score = 0;
  if (isZh) {
    if (lang === 'zh-cn' || lang === 'zh_cn') score += 40;
    else if (lang.startsWith('zh-hans') || lang.startsWith('cmn')) score += 35;
    else if (lang.startsWith('zh')) score += 18;
    else return -1;
    ZH_PREFERRED.forEach((re, i) => {
      if (re.test(name)) score += (ZH_PREFERRED.length - i) * 6;
    });
  } else {
    if (lang === 'en-us' || lang === 'en_us') score += 40;
    else if (lang.startsWith('en-gb') || lang.startsWith('en-au')) score += 26;
    else if (lang.startsWith('en')) score += 15;
    else return -1;
    EN_PREFERRED.forEach((re, i) => {
      if (re.test(name)) score += (EN_PREFERRED.length - i) * 6;
    });
  }
  if (/espeak|festival|compact/i.test(name)) score -= 35;
  if (v.localService === false) score += 6;
  return score;
}

export function rankVoices(isZh: boolean): SpeechSynthesisVoice[] {
  return refreshVoices()
    .map((v) => ({ voice: v, score: scoreVoice(v, isZh) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.voice);
}

export function pickVoice(lang: string, settings: Partial<AudioSettings>): SpeechSynthesisVoice | null {
  const isZh = (lang || 'zh-CN').toLowerCase().startsWith('zh');
  const wantedURI = isZh ? settings.zhVoiceURI : settings.enVoiceURI;
  const all = refreshVoices();
  if (wantedURI) {
    const exact = all.find((v) => v.voiceURI === wantedURI);
    if (exact) return exact;
  }
  return rankVoices(isZh)[0] || null;
}

function getSpeedRate(speed: string, isZh: boolean, forceSlow?: boolean): number {
  if (forceSlow) return isZh ? 0.78 : 0.72;
  if (speed === 'slow') return isZh ? 0.8 : 0.74;
  if (speed === 'brisk') return isZh ? 1.14 : 1.04;
  return isZh ? 1.06 : 0.96;
}

export interface AudioController {
  speak: (text: string, lang?: string, force?: boolean, forceSlow?: boolean) => void;
  speakAndWait: (text: string, lang?: string) => Promise<void>;
  speakQueued: (text: string, lang?: string) => void;
  cancelSpeech: () => void;
  sfxTap: () => void;
  sfxLaserCharge: () => void;
  sfxSpeedWhoosh: () => void;
  sfxBeamSlash: () => void;
  sfxBeamClash: () => void;
  sfxUltimateKO: () => void;
  sfxShieldBlock: () => void;
  sfxCorrect: (streak: number) => void;
  sfxWrong: () => void;
  sfxFanfare: () => void;
  sfxPackRiser: () => void;
  sfxFoilRip: () => void;
  sfxCardFlip: () => void;
  sfxDuplicate: () => void;
  sfxReveal: (rarity: Rarity | string) => void;
  sfxArcade: (
    event:
      | 'lane'
      | 'fire'
      | 'gate_ok'
      | 'gate_bad'
      | 'crystal'
      | 'boost'
      | 'shield'
      | 'combo'
      | 'finish',
    combo?: number
  ) => void;
  syncBgm: () => void;
  onVoicesChanged: (cb: () => void) => void;
  unlock: () => void;
}

export function createAudioController(getProgress: () => SaveDataV7): AudioController {
  let audioCtx: AudioContext | null = null;
  let bgmTimer: number | null = null;
  let bgmStep = 0;
  let finishWaitingSpeech: (() => void) | null = null;

  refreshVoices();

  function onVoicesChanged(cb: () => void) {
    if (
      typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof window.speechSynthesis.addEventListener === 'function'
    ) {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        refreshVoices();
        cb();
      });
    }
  }

  function getAudio(ignoreMute = false): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!ignoreMute && !getProgress().soundOn) return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    peak = 0.12,
    slideTo?: number
  ) {
    const ctx = getAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  function playNoiseBurst(
    duration: number,
    freqCenter = 1800,
    delay = 0,
    peak = 0.14,
    q = 2.2
  ) {
    const ctx = getAudio();
    if (!ctx) return;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freqCenter, ctx.currentTime + delay);
    filter.Q.setValueAtTime(q, ctx.currentTime + delay);
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  function makeUtterance(text: string, lang?: string, forceSlow?: boolean): SpeechSynthesisUtterance | null {
    const p = getProgress();
    const a = p.audioSettings || ({} as AudioSettings);
    if (!text || typeof window === 'undefined' || typeof window.speechSynthesis === 'undefined') return null;
    try {
      const isZh = (lang || 'zh-CN').toLowerCase().startsWith('zh');
      const u = new SpeechSynthesisUtterance(text);
      const voice = pickVoice(lang || 'zh-CN', a);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang || (isZh ? 'zh-CN' : 'en-US');
      } else {
        u.lang = isZh ? 'zh-CN' : 'en-US';
      }
      u.rate = getSpeedRate(a.speed || 'normal', isZh, forceSlow);
      u.pitch = isZh ? 1.08 : 1.05;
      return u;
    } catch {
      return null;
    }
  }

  function speechEnabled() {
    const p = getProgress();
    return Boolean(p.speechOn && p.audioSettings?.speechOn !== false);
  }

  function speak(text: string, lang?: string, force?: boolean, forceSlow?: boolean) {
    if (!force && !speechEnabled()) return;
    const utterance = makeUtterance(text, lang, forceSlow);
    if (!utterance) return;
    cancelSpeech();
    window.speechSynthesis.speak(utterance);
  }

  function speakAndWait(text: string, lang?: string): Promise<void> {
    if (!speechEnabled()) return Promise.resolve();
    const utterance = makeUtterance(text, lang);
    if (!utterance) return Promise.resolve();

    cancelSpeech();
    return new Promise((resolve) => {
      let done = false;
      let timeout = 0;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timeout);
        if (finishWaitingSpeech === finish) finishWaitingSpeech = null;
        resolve();
      };
      finishWaitingSpeech = finish;
      utterance.onend = finish;
      utterance.onerror = finish;
      // Some browser/OS speech engines never dispatch an end event. Keep the
      // intro from trapping play forever while allowing normal speech to finish.
      timeout = window.setTimeout(finish, Math.min(30000, Math.max(5000, text.length * 300)));
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        finish();
      }
    });
  }

  function speakQueued(text: string, lang?: string) {
    if (!speechEnabled()) return;
    const utterance = makeUtterance(text, lang);
    if (utterance) window.speechSynthesis.speak(utterance);
  }

  function cancelSpeech() {
    if (typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined') {
      window.speechSynthesis.cancel();
    }
    finishWaitingSpeech?.();
  }

  const sfxTap = () => playTone(560, 0.06, 'sine', 0, 0.07, 820);
  const sfxLaserCharge = () => {
    playTone(180, 0.36, 'sawtooth', 0, 0.045, 760);
    playTone(360, 0.36, 'triangle', 0.04, 0.06, 1180);
  };
  const sfxSpeedWhoosh = () => {
    playNoiseBurst(0.24, 1500, 0, 0.12, 1.4);
    playTone(420, 0.18, 'triangle', 0, 0.07, 1080);
  };
  const sfxBeamSlash = () => {
    playNoiseBurst(0.16, 2800, 0, 0.11, 2.5);
    playTone(980, 0.18, 'sawtooth', 0, 0.055, 280);
    playTone(659.25, 0.16, 'triangle', 0.05, 0.11, 987.77);
  };
  const sfxBeamClash = () => {
    playTone(140, 0.35, 'sawtooth', 0, 0.09, 62);
    playNoiseBurst(0.32, 950, 0, 0.14, 1.2);
    playTone(523.25, 0.22, 'triangle', 0.06, 0.1, 1046.5);
    playTone(1318.5, 0.24, 'sine', 0.14, 0.09);
  };
  const sfxUltimateKO = () => {
    playTone(110, 0.65, 'sine', 0, 0.18, 38);
    playNoiseBurst(0.45, 650, 0, 0.18, 0.9);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      playTone(f, 0.36, 'triangle', 0.08 + i * 0.06, 0.11);
    });
  };
  const sfxShieldBlock = () => {
    playTone(460, 0.18, 'triangle', 0, 0.1, 310);
    playTone(880, 0.24, 'sine', 0.03, 0.06, 620);
  };

  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  function sfxCorrect(streak: number) {
    const th: BattleTheme = getProgress().battleTheme || 'titan';
    if (streak >= 5) {
      sfxUltimateKO();
      return;
    }
    if (streak >= 3) {
      sfxBeamClash();
      return;
    }
    if (th === 'delta') {
      playNoiseBurst(0.08, 3200, 0, 0.14, 3);
      playTone(1320, 0.08, 'square', 0, 0.04, 880);
      playTone(1760, 0.12, 'sine', 0.06, 0.08);
    } else if (th === 'eggy') {
      playTone(480, 0.1, 'sine', 0, 0.11, 960);
      playTone(720, 0.12, 'triangle', 0.06, 0.11, 1280);
    } else if (th === 'pvz') {
      playTone(420, 0.07, 'triangle', 0, 0.12, 180);
      playTone(680, 0.12, 'sine', 0.05, 0.1, 1040);
    } else {
      sfxBeamSlash();
    }
    const idx = Math.min(PENTA.length - 3, Math.max(0, (streak || 1) - 1));
    playTone(PENTA[idx + 1], 0.14, 'triangle', 0.08, 0.09);
    playTone(PENTA[idx + 2], 0.22, 'sine', 0.14, 0.11);
  }

  const sfxWrong = () => sfxShieldBlock();
  const sfxFanfare = () => {
    sfxUltimateKO();
    playTone(1567.98, 0.4, 'sine', 0.36, 0.1);
  };
  const sfxPackRiser = () => {
    playTone(220, 0.55, 'triangle', 0, 0.09, 680);
    playTone(440, 0.55, 'sine', 0.05, 0.05, 1120);
  };
  const sfxFoilRip = () => {
    playNoiseBurst(0.22, 2400, 0, 0.16);
    playNoiseBurst(0.14, 4200, 0.06, 0.1);
    playTone(680, 0.12, 'triangle', 0.12, 0.08, 1200);
  };
  const sfxCardFlip = () => {
    playNoiseBurst(0.08, 1400, 0, 0.07);
    playTone(520, 0.1, 'sine', 0.02, 0.06, 860);
  };
  const sfxDuplicate = () => {
    playTone(987.77, 0.1, 'sine', 0, 0.09);
    playTone(1318.5, 0.16, 'sine', 0.08, 0.09);
  };

  function sfxReveal(rarity: Rarity | string) {
    if (rarity === 'UR') {
      [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98].forEach((f, i) =>
        playTone(f, 0.36, i % 2 === 0 ? 'triangle' : 'sine', i * 0.065, 0.13)
      );
    } else if (rarity === 'SSR') {
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) =>
        playTone(f, 0.3, 'triangle', i * 0.07, 0.12)
      );
    } else if (rarity === 'SR') {
      playTone(523.25, 0.16, 'triangle', 0, 0.11);
      playTone(659.25, 0.18, 'triangle', 0.08, 0.11);
      playTone(987.77, 0.28, 'sine', 0.16, 0.12);
    } else {
      playTone(659.25, 0.14, 'sine', 0, 0.09);
      playTone(880, 0.2, 'sine', 0.09, 0.09);
    }
  }

  function sfxArcade(
    event:
      | 'lane'
      | 'fire'
      | 'gate_ok'
      | 'gate_bad'
      | 'crystal'
      | 'boost'
      | 'shield'
      | 'combo'
      | 'finish',
    combo = 0
  ) {
    switch (event) {
      case 'lane':
        playTone(340, 0.07, 'triangle', 0, 0.06, 560);
        break;
      case 'fire':
        playTone(760, 0.1, 'sawtooth', 0, 0.06, 220);
        playTone(1240, 0.08, 'triangle', 0.01, 0.05, 520);
        break;
      case 'crystal':
        playTone(987.77, 0.08, 'sine', 0, 0.08, 1318.5);
        playTone(1567.98, 0.14, 'triangle', 0.05, 0.07);
        break;
      case 'boost':
        playNoiseBurst(0.28, 2200, 0, 0.12, 1.3);
        playTone(260, 0.28, 'sawtooth', 0, 0.05, 980);
        break;
      case 'gate_ok': {
        const boost = Math.min(4, Math.max(0, combo - 1));
        playNoiseBurst(0.14, 2900, 0, 0.1, 2.0);
        playTone(PENTA[boost], 0.16, 'triangle', 0, 0.11, PENTA[boost + 1] || 1174);
        playTone(PENTA[Math.min(5, boost + 2)], 0.24, 'sine', 0.06, 0.12);
        break;
      }
      case 'gate_bad':
      case 'shield':
        sfxShieldBlock();
        break;
      case 'combo':
        sfxBeamClash();
        break;
      case 'finish':
        sfxFanfare();
        break;
    }
  }

  const BGM_MELODY = [
    523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 0, 440.0, 0, 523.25, 659.25, 783.99, 0, 659.25, 0,
  ];
  const BGM_BASS = [
    130.81, 0, 0, 0, 146.83, 0, 0, 0, 164.81, 0, 0, 0, 130.81, 0, 0, 0,
  ];

  function syncBgm() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const p = getProgress();
    const shouldPlay = Boolean(p.audioSettings?.bgmOn && p.soundOn && !document.hidden);
    if (shouldPlay && !bgmTimer) {
      bgmTimer = window.setInterval(() => {
        const ctx = getAudio();
        if (!ctx) return;
        const note = BGM_MELODY[bgmStep % BGM_MELODY.length];
        const bass = BGM_BASS[bgmStep % BGM_BASS.length];
        if (note) playTone(note, 0.18, 'sine', 0, 0.022);
        if (bass) playTone(bass, 0.34, 'triangle', 0, 0.028);
        bgmStep += 1;
      }, 280);
    } else if (!shouldPlay && bgmTimer) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', syncBgm);
  }

  return {
    speak,
    speakAndWait,
    speakQueued,
    cancelSpeech,
    sfxTap,
    sfxLaserCharge,
    sfxSpeedWhoosh,
    sfxBeamSlash,
    sfxBeamClash,
    sfxUltimateKO,
    sfxShieldBlock,
    sfxCorrect,
    sfxWrong,
    sfxFanfare,
    sfxPackRiser,
    sfxFoilRip,
    sfxCardFlip,
    sfxDuplicate,
    sfxReveal,
    sfxArcade,
    syncBgm,
    onVoicesChanged,
    unlock: () => {
      const ctx = getAudio(false);
      if (!ctx || ctx.state === 'running') return;
      try {
        ctx.resume().catch(() => {});
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // ignore unlock errors on restricted webviews
      }
    },
  };
}
