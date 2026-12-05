import type { StartAttemptInput } from '@/types/api'

export type ShufflePrefs = Pick<StartAttemptInput, 'shuffle_questions' | 'shuffle_options'>

const PREFS_KEY = 'learnlang.quiz-shuffle'

/** Shuffle choices are remembered on this device only (a convenience, not progress). */
export function readShufflePrefs(): ShufflePrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<ShufflePrefs>
    return { shuffle_questions: !!saved.shuffle_questions, shuffle_options: !!saved.shuffle_options }
  } catch {
    return { shuffle_questions: false, shuffle_options: false }
  }
}

export function saveShufflePrefs(prefs: ShufflePrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    /* storage unavailable: defaults next time */
  }
}
