/**
 * Calm, rate-limited hands-free Voice Coach powered by the native Web Speech API.
 * Strictly enforces a 4-second minimum cooldown so cues never overlap or feel chatty.
 */

const MIN_SPEECH_GAP_MS = 4000;

class VoiceCoachEngine {
  private lastSpokenAtMs = 0;

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  private pickCalmVoice(): SpeechSynthesisVoice | null {
    if (!this.isSupported()) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const preferredNames = [
      'samantha',
      'karen',
      'moira',
      'daniel',
      'google uk english female',
      'google us english',
      'aria',
      'jenny',
    ];
    for (const pref of preferredNames) {
      const match = voices.find((v) => v.name.toLowerCase().includes(pref));
      if (match) return match;
    }
    return voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? null;
  }

  /**
   * Speaks a concise coaching cue if Voice Coach cooldown (4s) permits.
   * Returns true if the cue was queued, false if suppressed or unsupported.
   */
  speak(text: string, options?: { bypassCooldown?: boolean }): boolean {
    if (!this.isSupported()) return false;
    const clean = text.trim();
    if (!clean) return false;

    const now = Date.now();
    if (!options?.bypassCooldown) {
      if (window.speechSynthesis.speaking) return false;
      if (now - this.lastSpokenAtMs < MIN_SPEECH_GAP_MS) return false;
    } else {
      window.speechSynthesis.cancel();
    }

    try {
      const utterance = new SpeechSynthesisUtterance(clean);
      const voice = this.pickCalmVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = 'en-US';
      utterance.rate = 0.94; // calm, unhurried pace
      utterance.pitch = 0.96; // slightly warm, grounded pitch
      utterance.volume = 0.85;

      this.lastSpokenAtMs = now;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  cancel(): void {
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech errors gracefully
    }
  }

  getCooldownRemainingSec(): number {
    const remaining = MIN_SPEECH_GAP_MS - (Date.now() - this.lastSpokenAtMs);
    return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }
}

export const voiceCoach = new VoiceCoachEngine();
