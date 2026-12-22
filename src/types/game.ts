export type AttributeKey =
  | "strength"
  | "height"
  | "weight"
  | "speed"
  | "intelligence"
  | "power"
  | "gadgets";

export interface AttributeMeta {
  key: AttributeKey;
  label: string;
  shortLabel: string;
  unit: string;
  maxValue: number;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  barClass: string;
  glowClass: string;
  description: string;
}

export type CardRarity = "Common" | "Rare" | "Epic" | "Legendary";

export type CharacterId =
  | "doraemon"
  | "nobita"
  | "shizuka"
  | "gian"
  | "suneo"
  | "dorami"
  | "dekisugi"
  | "mini-dora"
  | "sewashi"
  | "jaiko"
  | "tamako"
  | "nobisuke"
  | "sensei"
  | "gian-mom"
  | "kaminari"
  | "mii-chan"
  | "piisuke"
  | "grandma"
  | "sunekichi"
  | "peko"
  | "riruru"
  | "kibo"
  | "muku"
  | "mrs-honekawa"
  | "mrs-minamoto"
  | "toriho"
  | "abdil"
  | "cassim"
  | "genie-bottle"
  | "harun-al-rashid"
  | "genie-lamp"
  | "time-patrol"
  | "mikujin"
  | "emperor-odrom"
  | "dragon"
  | "desert-captain"
  | "coatl"
  | "kurt-hartmann"
  | "yaaku"
  | "dolmanstein"
  | "betty"
  | "kaito-dx"
  | "pippo"
  | "fuuko"
  | "gorado"
  | "dr-peppler"
  | "mr cash"
  | "black mask"
  | "uranda"
  | "mafuga"
  | "temujin"
  | "judo"
  | "popon"
  | "train-conductor"
  | "director fiks"
  | "kuku"
  | "ishumaru"
  | "sherlock-nobi"
  | "ginger"
  | "ledina"
  | "dr-clone"
  | "ruffin"
  | "captain-kidd"
  | "captain-colt"
  | "jack"
  | "daburanda"
  | "prof.nepogestra"
  | "guillermin"
  | "colonel dracori"
  | "leviathan"
  | "borgant"
  | "saber"
  | "chippo"
  | "general-gilmore"
  | "professor-kos"
  | "chamy"
  | "lopple-classic"
  | "trex-hunter"
  | "prince-kuntakku"
  | "space-alien"
  | "lopple"
  | "steel-scout"
  | "icarus"
  | "count-victorian";

export interface CharacterAttributes {
  strength: number;
  height: number; // cm
  weight: number; // kg
  speed: number;
  intelligence: number;
  power: number;
  gadgets: number;
}

export interface CharacterCard {
  id: CharacterId;
  code: string; // e.g., "#01"
  name: string;
  title: string;
  rarity: CardRarity;
  tagline: string;
  signatureItem: string;
  themeColor: string;
  accentColor: string;
  cardBg: string; // CSS gradient
  artBg: string; // CSS gradient for artwork panel
  imageUrl?: string;
  imagePosition?: string; // CSS object-position focal point (default "50% 18%")
  imageScale?: number;    // Optional gentle zoom to frame lower-positioned subjects
  imageFit?: "cover" | "contain"; // Use "contain" for tall portraits on solid backgrounds
  imageBg?: string;       // Solid seamless background hex for "contain" framing
  attributes: CharacterAttributes;
}

export interface AvatarPreset {
  id: string;
  label: string;
  characterId: CharacterId;
  color: string;
  bgClass: string;
}

export interface PlayerConfig {
  id: string;
  name: string;
  avatarId: string;
  isAI: boolean;
  aiDifficulty?: "easy" | "normal" | "smart";
}

export interface Player extends PlayerConfig {
  seatIndex: number;
  deck: CharacterCard[];
  eliminated: boolean;
  roundsWon: number;
  cardsCollected: number;
  streak: number;
  bestStreak: number;
  eliminatedAtRound?: number;
}

export type ScreenMode = "home" | "setup" | "battle" | "gameover";

export type BattlePhase =
  | "dealing"
  | "turn_intro"       // privacy gate for local multiplayer OR brief turn cue
  | "choosing"         // active human selects a category
  | "ai_thinking"      // active AI thinks before picking
  | "countdown"        // 3 - 2 - 1 reveal countdown
  | "reveal"           // simultaneous reveal & attribute comparison
  | "collecting"       // losing cards fly toward winner's deck (or pot on tie)
  | "game_over_transition";

export interface PlayedEntry {
  playerId: string;
  card: CharacterCard;
  value: number;
  normalizedValue: number;
  totalScore: number;
}

export interface RoundResult {
  round: number;
  category: AttributeKey;
  entries: PlayedEntry[];
  winnerId: string | null; // null if tie sent to pot
  tiedPlayerIds: string[];
  isTie: boolean;
  usedSuddenDeath: boolean;
  potAwarded: number;
  potAfter: number;
  newlyEliminatedIds: string[];
  highestValue: number;
  comicWord: "POW!" | "BOOM!" | "WOW!" | "ZAP!" | "CLASH!" | "EPIC!";
}

export type SiteTheme = "classic" | "mono";

export interface GameSettings {
  muted: boolean;
  theme: SiteTheme;
  lastPlayerCount: number;
  lastAiCount: number;
  lastDifficulty: "easy" | "normal" | "smart";
}

export interface GameState {
  screen: ScreenMode;
  mode: "single" | "multi";
  players: Player[];
  activePlayerId: string;
  round: number;
  phase: BattlePhase;
  selectedCategory: AttributeKey | null;
  playedCards: Record<string, CharacterCard>;
  pot: CharacterCard[];
  consecutiveTies: number;
  leftoverCards: CharacterCard[];
  totalCardsInPlay: number;
  lastResult: RoundResult | null;
  winnerId: string | null;
  eliminatedOrder: string[]; // earliest eliminated first
  history: RoundResult[];
  aiDifficulty: "easy" | "normal" | "smart";
  autoSimulatedRounds?: number; // Number of remaining AI-only rounds fast-forwarded after human elimination
}
