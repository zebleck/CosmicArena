import seedrandom from 'seedrandom';

/**
 * Deterministic RNG wrapper for reproducible game state.
 * All randomness in the game should go through this.
 */
export class GameRNG {
  private rng: seedrandom.PRNG;
  private callCount: number = 0;

  constructor(seed: string) {
    this.rng = seedrandom(seed);
  }

  /**
   * Get a random float between 0 and 1
   */
  random(): number {
    this.callCount++;
    return this.rng();
  }

  /**
   * Get a random integer between min (inclusive) and max (inclusive)
   */
  randomInt(min: number, max: number): number {
    return Math.floor(this.random() * (max - min + 1)) + min;
  }

  /**
   * Roll a six-sided die
   */
  rollD6(): number {
    return this.randomInt(1, 6);
  }

  /**
   * Shuffle an array in place (Fisher-Yates)
   */
  shuffle<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /**
   * Pick a random element from an array
   */
  pick<T>(array: T[]): T {
    return array[Math.floor(this.random() * array.length)];
  }

  /**
   * Get the current call count (for debugging/replay)
   */
  getCallCount(): number {
    return this.callCount;
  }
}
