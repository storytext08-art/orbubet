export type PocketColor = 'red' | 'black' | 'green';

export const WHEEL_ORDER: readonly number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

export const RED_NUMBERS = new Set<number>([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function getNumberColor(n: number): PocketColor {
  if (n === 0) return 'green';
  return RED_NUMBERS.has(n) ? 'red' : 'black';
}

export function getColorLabel(color: PocketColor): string {
  if (color === 'red') return 'Red';
  if (color === 'black') return 'Black';
  return 'Green';
}

export type ChipValue = 5 | 25 | 100 | 500 | 1000;

export interface ChipSpec {
  value: ChipValue;
  label: string;
  bg: string;
  ring: string;
  text: string;
}

export const CHIPS: readonly ChipSpec[] = [
  { value: 5, label: '5', bg: '#B91C1C', ring: '#FCA5A5', text: '#FFFFFF' },
  { value: 25, label: '25', bg: '#1D4ED8', ring: '#93C5FD', text: '#FFFFFF' },
  { value: 100, label: '100', bg: '#18181B', ring: '#D9A441', text: '#F4EFE6' },
  { value: 500, label: '500', bg: '#6D28D9', ring: '#DDD6FE', text: '#FFFFFF' },
  { value: 1000, label: '1K', bg: '#B45309', ring: '#FDE68A', text: '#FFFFFF' },
];

export type BetMap = Record<string, number>;

export interface BetAction {
  key: string;
  amount: number;
}

export interface SpinHistoryEntry {
  id: string;
  spinNumber: number;
  winningNumber: number;
  color: PocketColor;
  stake: number;
  payout: number;
  net: number;
  timestamp: string;
}

export interface LeaderboardEntry {
  name: string;
  bestBalance: number;
  spins: number;
  wins: number;
  updatedAt: string;
}

export interface PlayerState {
  balance: number;
  playerName: string;
  recentNumbers: number[];
  history: SpinHistoryEntry[];
  spins: number;
  wins: number;
  biggestWin: number;
  netProfit: number;
  currentStreak: number;
  bestStreak: number;
  lastDailyClaimDate: string;
  leaderboard: LeaderboardEntry[];
  soundEnabled: boolean;
}

export const STARTING_BALANCE = 1000;
export const DAILY_REWARD_COINS = 250;

export function getLocalDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatCoins(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

export function getBetLabel(key: string): string {
  if (key.startsWith('n')) return `Number ${key.slice(1)}`;
  switch (key) {
    case 'd1':
      return '1st 12 (1–12)';
    case 'd2':
      return '2nd 12 (13–24)';
    case 'd3':
      return '3rd 12 (25–36)';
    case 'col1':
      return '1st Column (1–34)';
    case 'col2':
      return '2nd Column (2–35)';
    case 'col3':
      return '3rd Column (3–36)';
    case 'low':
      return '1 to 18';
    case 'high':
      return '19 to 36';
    case 'even':
      return 'Even';
    case 'odd':
      return 'Odd';
    case 'red':
      return 'Red';
    case 'black':
      return 'Black';
    default:
      return key;
  }
}

export function calculatePayout(
  winningNumber: number,
  bets: BetMap
): { totalPayout: number; winningKeys: string[] } {
  let totalPayout = 0;
  const winningKeys: string[] = [];

  const credit = (key: string, multiplier: number) => {
    const wager = bets[key];
    if (wager && wager > 0) {
      totalPayout += wager * (multiplier + 1);
      winningKeys.push(key);
    }
  };

  credit(`n${winningNumber}`, 35);

  if (winningNumber > 0) {
    if (RED_NUMBERS.has(winningNumber)) {
      credit('red', 1);
    } else {
      credit('black', 1);
    }

    credit(winningNumber % 2 === 0 ? 'even' : 'odd', 1);
    credit(winningNumber <= 18 ? 'low' : 'high', 1);

    if (winningNumber <= 12) credit('d1', 2);
    else if (winningNumber <= 24) credit('d2', 2);
    else credit('d3', 2);

    const mod3 = winningNumber % 3;
    if (mod3 === 0) credit('col3', 2);
    else if (mod3 === 2) credit('col2', 2);
    else credit('col1', 2);
  }

  return { totalPayout, winningKeys };
}

export function pickSecureWinningIndex(): number {
  const arr = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    return arr[0] % WHEEL_ORDER.length;
  }
  return Math.floor(Math.random() * WHEEL_ORDER.length);
}
