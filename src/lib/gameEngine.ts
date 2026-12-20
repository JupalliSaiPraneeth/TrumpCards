import {
  ATTRIBUTE_LIST,
  CHARACTER_CARDS,
  getCardTotalScore,
  normalizeAttributeValue,
} from "@/data/characters";
import type {
  AttributeKey,
  CharacterCard,
  GameState,
  PlayedEntry,
  Player,
  PlayerConfig,
  RoundResult,
} from "@/types/game";

export const MAX_CONSECUTIVE_TIES = 3;

const COMIC_WORDS: RoundResult["comicWord"][] = [
  "POW!",
  "BOOM!",
  "WOW!",
  "ZAP!",
  "EPIC!",
];

/** Fisher-Yates unbiased shuffle returning a new array. */
export function shuffleCards<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Distributes shuffled cards equally among players, leaving remainder out of play. */
export function distributeCards(
  deck: CharacterCard[],
  playerCount: number
): { hands: CharacterCard[][]; leftover: CharacterCard[] } {
  const safeCount = Math.max(1, playerCount);
  const perPlayer = Math.floor(deck.length / safeCount);
  const hands: CharacterCard[][] = Array.from({ length: safeCount }, () => []);

  for (let i = 0; i < perPlayer * safeCount; i += 1) {
    hands[i % safeCount].push(deck[i]);
  }

  const leftover = deck.slice(perPlayer * safeCount);
  return { hands, leftover };
}

export function getActivePlayers(players: Player[]): Player[] {
  return players.filter((p) => !p.eliminated && p.deck.length > 0);
}

/** Finds the next non-eliminated player in clockwise order after currentPlayerId. */
export function getNextActivePlayerId(
  players: Player[],
  currentPlayerId: string
): string {
  if (players.length === 0) return currentPlayerId;
  const startIndex = Math.max(
    0,
    players.findIndex((p) => p.id === currentPlayerId)
  );
  for (let offset = 1; offset <= players.length; offset += 1) {
    const candidate = players[(startIndex + offset) % players.length];
    if (!candidate.eliminated && candidate.deck.length > 0) {
      return candidate.id;
    }
  }
  return currentPlayerId;
}

/** Chooses a category for an AI player based on difficulty and card strengths. */
export function selectAICategory(
  card: CharacterCard,
  difficulty: "easy" | "normal" | "smart" = "normal",
  rng: () => number = Math.random
): AttributeKey {
  const scored = ATTRIBUTE_LIST.map((attr) => ({
    key: attr.key,
    norm: normalizeAttributeValue(attr.key, card.attributes[attr.key]),
  })).sort((a, b) => b.norm - a.norm);

  if (difficulty === "easy") {
    // Picks randomly among top 5 attributes so humans can easily outplay.
    const pool = scored.slice(0, 5);
    return pool[Math.floor(rng() * pool.length)].key;
  }

  if (difficulty === "normal") {
    // Picks best 60% of the time, 2nd best 30%, 3rd best 10%.
    const roll = rng();
    if (roll < 0.6) return scored[0].key;
    if (roll < 0.9) return scored[1].key;
    return scored[2].key;
  }

  // Smart: picks best 85% of the time, 2nd best 15%.
  return rng() < 0.85 ? scored[0].key : scored[1].key;
}

export function createInitialHomeState(): GameState {
  return {
    screen: "home",
    mode: "single",
    players: [],
    activePlayerId: "",
    round: 1,
    phase: "dealing",
    selectedCategory: null,
    playedCards: {},
    pot: [],
    consecutiveTies: 0,
    leftoverCards: [],
    totalCardsInPlay: 0,
    lastResult: null,
    winnerId: null,
    eliminatedOrder: [],
    history: [],
    aiDifficulty: "normal",
  };
}

export function createMatchState(
  configs: PlayerConfig[],
  mode: "single" | "multi",
  aiDifficulty: "easy" | "normal" | "smart" = "normal",
  rng: () => number = Math.random
): GameState {
  const shuffledDeck = shuffleCards(CHARACTER_CARDS, rng);
  const { hands, leftover } = distributeCards(shuffledDeck, configs.length);

  const players: Player[] = configs.map((cfg, index) => ({
    ...cfg,
    seatIndex: index,
    deck: hands[index],
    eliminated: hands[index].length === 0,
    roundsWon: 0,
    cardsCollected: 0,
    streak: 0,
    bestStreak: 0,
  }));

  const starterIndex = Math.floor(rng() * players.length);
  const totalCardsInPlay = hands.reduce((sum, h) => sum + h.length, 0);

  return {
    screen: "battle",
    mode,
    players,
    activePlayerId: players[starterIndex].id,
    round: 1,
    phase: "dealing",
    selectedCategory: null,
    playedCards: {},
    pot: [],
    consecutiveTies: 0,
    leftoverCards: leftover,
    totalCardsInPlay,
    lastResult: null,
    winnerId: null,
    eliminatedOrder: [],
    history: [],
    aiDifficulty,
  };
}

/** Pulls the top card from every active player and locks the selected category. */
export function startRoundReveal(
  state: GameState,
  category: AttributeKey
): GameState {
  const playedCards: Record<string, CharacterCard> = {};
  const nextPlayers = state.players.map((player) => {
    if (player.eliminated || player.deck.length === 0) return player;
    const [topCard, ...rest] = player.deck;
    playedCards[player.id] = topCard;
    return { ...player, deck: rest };
  });

  return {
    ...state,
    players: nextPlayers,
    selectedCategory: category,
    playedCards,
    phase: "countdown",
    lastResult: null,
  };
}

/** Evaluates all played cards, handles ties/pot/sudden-death, updates decks & eliminations. */
export function evaluateRound(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (!state.selectedCategory) return state;
  const category = state.selectedCategory;

  const entries: PlayedEntry[] = state.players
    .filter((p) => Boolean(state.playedCards[p.id]))
    .map((p) => {
      const card = state.playedCards[p.id];
      const value = card.attributes[category];
      return {
        playerId: p.id,
        card,
        value,
        normalizedValue: normalizeAttributeValue(category, value),
        totalScore: getCardTotalScore(card),
      };
    });

  if (entries.length === 0) return state;

  const highestValue = Math.max(...entries.map((e) => e.value));
  const tiedTop = entries.filter((e) => e.value === highestValue);

  const cardsPlayedThisRound = entries.map((e) => e.card);
  const allPotCards = [...state.pot, ...cardsPlayedThisRound];

  let winnerId: string | null = null;
  let tiedPlayerIds: string[] = [];
  let usedSuddenDeath = false;
  let isTie = false;

  if (tiedTop.length === 1) {
    winnerId = tiedTop[0].playerId;
  } else {
    isTie = true;
    tiedPlayerIds = tiedTop.map((e) => e.playerId);

    // Check if everyone remaining would have 0 cards (impossible to play next round) OR hit tie limit.
    const playersWithCardsLeft = state.players.filter(
      (p) => !p.eliminated && p.deck.length > 0
    );
    const shouldBreakTie =
      state.consecutiveTies + 1 >= MAX_CONSECUTIVE_TIES ||
      playersWithCardsLeft.length <= 1;

    if (shouldBreakTie) {
      usedSuddenDeath = true;
      isTie = false;
      // Sudden-death tie-breaker: highest total normalized score, then power, intelligence, speed, then RNG.
      const sorted = [...tiedTop].sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        if (b.card.attributes.power !== a.card.attributes.power) {
          return b.card.attributes.power - a.card.attributes.power;
        }
        if (b.card.attributes.intelligence !== a.card.attributes.intelligence) {
          return b.card.attributes.intelligence - a.card.attributes.intelligence;
        }
        if (b.card.attributes.speed !== a.card.attributes.speed) {
          return b.card.attributes.speed - a.card.attributes.speed;
        }
        return rng() - 0.5;
      });
      winnerId = sorted[0].playerId;
    }
  }

  let potAfter = 0;
  let potAwarded = 0;
  let nextPot: CharacterCard[] = [];
  let nextConsecutiveTies = 0;

  let nextPlayers = state.players.map((p) => ({ ...p }));

  if (winnerId) {
    // Shuffle won cards subtly so decks don't cycle in identical order forever.
    const winnings = shuffleCards(allPotCards, rng);
    potAwarded = state.pot.length;
    nextPot = [];
    potAfter = 0;
    nextConsecutiveTies = 0;

    nextPlayers = nextPlayers.map((p) => {
      if (p.id === winnerId) {
        const nextStreak = p.streak + 1;
        return {
          ...p,
          deck: [...p.deck, ...winnings],
          roundsWon: p.roundsWon + 1,
          cardsCollected: p.cardsCollected + winnings.length - (state.playedCards[p.id] ? 1 : 0),
          streak: nextStreak,
          bestStreak: Math.max(p.bestStreak, nextStreak),
        };
      }
      return { ...p, streak: 0 };
    });
  } else {
    // Unresolved tie: place all played cards in central pot!
    nextPot = allPotCards;
    potAfter = nextPot.length;
    nextConsecutiveTies = state.consecutiveTies + 1;
    nextPlayers = nextPlayers.map((p) => ({ ...p, streak: 0 }));
  }

  // Eliminate players with 0 cards left.
  const newlyEliminatedIds: string[] = [];
  nextPlayers = nextPlayers.map((p) => {
    if (!p.eliminated && p.deck.length === 0) {
      newlyEliminatedIds.push(p.id);
      return {
        ...p,
        eliminated: true,
        eliminatedAtRound: state.round,
      };
    }
    return p;
  });

  const comicWord: RoundResult["comicWord"] = isTie
    ? "CLASH!"
    : usedSuddenDeath
    ? "ZAP!"
    : potAwarded > 0
    ? "EPIC!"
    : highestValue >= 90
    ? "BOOM!"
    : COMIC_WORDS[Math.floor(rng() * 3)];

  const result: RoundResult = {
    round: state.round,
    category,
    entries,
    winnerId,
    tiedPlayerIds,
    isTie,
    usedSuddenDeath,
    potAwarded,
    potAfter,
    newlyEliminatedIds,
    highestValue,
    comicWord,
  };

  return {
    ...state,
    players: nextPlayers,
    pot: nextPot,
    consecutiveTies: nextConsecutiveTies,
    lastResult: result,
    eliminatedOrder: [...state.eliminatedOrder, ...newlyEliminatedIds],
    history: [...state.history, result],
    phase: "reveal",
  };
}

/** Checks whether any human (non-AI) player is still active in the match. */
export function hasActiveHumanPlayer(players: Player[]): boolean {
  return getActivePlayers(players).some((p) => !p.isAI);
}

/**
 * Fast-forwards all remaining AI-only rounds using authentic game rules
 * (AI category selection, tie-pots, sudden-death, eliminations) until 1 champion remains.
 */
export function simulateRemainingAIRounds(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  let sim = state;
  let simulated = 0;
  const startRound = state.round;
  const SAFETY_CAP = 2000;

  while (simulated < SAFETY_CAP) {
    const active = getActivePlayers(sim.players);
    if (active.length <= 1) break;

    const nextActiveId = getNextActivePlayerId(sim.players, sim.activePlayerId);
    const activePlayer = sim.players.find((p) => p.id === nextActiveId);
    if (!activePlayer || activePlayer.deck.length === 0) break;

    const chosenCategory = selectAICategory(
      activePlayer.deck[0],
      sim.aiDifficulty,
      rng
    );

    sim = {
      ...sim,
      activePlayerId: nextActiveId,
      round: sim.round + 1,
      selectedCategory: null,
      playedCards: {},
      lastResult: null,
    };
    sim = startRoundReveal(sim, chosenCategory);
    sim = evaluateRound(sim, rng);
    simulated += 1;

    const remainingAfter = getActivePlayers(sim.players);
    if (remainingAfter.length <= 1) break;
  }

  const remaining = getActivePlayers(sim.players);
  const championId =
    remaining.length === 1
      ? remaining[0].id
      : [...remaining].sort((a, b) => b.deck.length - a.deck.length)[0]?.id ??
        sim.lastResult?.winnerId ??
        sim.players[0]?.id ??
        null;

  const finalPlayers =
    championId && sim.pot.length > 0
      ? sim.players.map((p) =>
          p.id === championId ? { ...p, deck: [...p.deck, ...sim.pot] } : p
        )
      : sim.players;

  const finalRound = sim.round > startRound ? sim.round : startRound;

  return {
    ...sim,
    players: finalPlayers,
    pot: [],
    round: finalRound,
    winnerId: championId,
    screen: "gameover",
    phase: "game_over_transition",
    autoSimulatedRounds: simulated,
  };
}

/** Transitions from reveal -> collecting animation -> next turn or gameover. */
export function advanceAfterReveal(state: GameState): GameState {
  const active = getActivePlayers(state.players);

  // Victory check: 1 or 0 players remaining with cards.
  if (active.length <= 1) {
    const championId =
      active[0]?.id ??
      state.lastResult?.winnerId ??
      state.players[0]?.id ??
      null;

    // Award any stranded pot cards to champion for clean deck count.
    const nextPlayers =
      championId && state.pot.length > 0
        ? state.players.map((p) =>
            p.id === championId ? { ...p, deck: [...p.deck, ...state.pot] } : p
          )
        : state.players;

    return {
      ...state,
      players: nextPlayers,
      pot: [],
      winnerId: championId,
      screen: "gameover",
      phase: "game_over_transition",
    };
  }

  // If all human players are eliminated and only AI bots remain, skip watching AI rounds
  // and immediately simulate the real outcome to declare the AI champion!
  if (!hasActiveHumanPlayer(state.players)) {
    return simulateRemainingAIRounds(state);
  }

  // Rotate clockwise from current active player (skipping eliminated players).
  const nextActivePlayerId = getNextActivePlayerId(
    state.players,
    state.activePlayerId
  );
  const nextPlayer = state.players.find((p) => p.id === nextActivePlayerId);

  const nextPhase = nextPlayer?.isAI ? "ai_thinking" : "turn_intro";

  return {
    ...state,
    activePlayerId: nextActivePlayerId,
    round: state.round + 1,
    selectedCategory: null,
    playedCards: {},
    lastResult: null,
    phase: nextPhase,
  };
}

export function getFirstTurnPhase(state: GameState): GameState {
  const active = state.players.find((p) => p.id === state.activePlayerId);
  if (!active) return state;
  const nextPhase = active.isAI ? "ai_thinking" : "turn_intro";
  return { ...state, phase: nextPhase };
}

/** Computes final ranked standings (champion first, then reverse elimination order). */
export function getFinalStandings(state: GameState): Player[] {
  return [...state.players].sort((a, b) => {
    if (a.id === state.winnerId) return -1;
    if (b.id === state.winnerId) return 1;
    if (a.deck.length !== b.deck.length) return b.deck.length - a.deck.length;
    const roundA = a.eliminatedAtRound ?? 9999;
    const roundB = b.eliminatedAtRound ?? 9999;
    if (roundB !== roundA) return roundB - roundA;
    return b.roundsWon - a.roundsWon;
  });
}
