import { RotateCcw, Trash2, Coins } from 'lucide-react';
import {
  CHIPS,
  formatCoins,
  getNumberColor,
  type BetMap,
  type ChipValue,
} from '../types/roulette';

interface BettingTableProps {
  bets: BetMap;
  selectedChip: ChipValue;
  availableBalance: number;
  totalWager: number;
  isSpinning: boolean;
  canUndo: boolean;
  canRebet: boolean;
  winningKeys: string[];
  onSelectChip: (chip: ChipValue) => void;
  onPlaceBet: (key: string) => void;
  onUndo: () => void;
  onClear: () => void;
  onRebet: () => void;
  onDouble: () => void;
  onSpin: () => void;
}

const TABLE_ROWS = [
  [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36],
  [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
  [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
] as const;

const COLUMN_KEYS = ['col3', 'col2', 'col1'] as const;

function formatChipCompact(amount: number): string {
  if (amount >= 10000) return `${Math.round(amount / 1000)}K`;
  if (amount >= 1000 && amount % 1000 === 0) return `${amount / 1000}K`;
  return String(amount);
}

function getChipBadgeColor(amount: number): string {
  if (amount >= 1000) return '#B45309';
  if (amount >= 500) return '#6D28D9';
  if (amount >= 100) return '#18181B';
  if (amount >= 25) return '#1D4ED8';
  return '#B91C1C';
}

export function BettingTable({
  bets,
  selectedChip,
  availableBalance,
  totalWager,
  isSpinning,
  canUndo,
  canRebet,
  winningKeys,
  onSelectChip,
  onPlaceBet,
  onUndo,
  onClear,
  onRebet,
  onDouble,
  onSpin,
}: BettingTableProps) {
  const winningSet = new Set(winningKeys);

  const renderBetBadge = (key: string) => {
    const amount = bets[key];
    if (!amount) return null;
    return (
      <span
        className="pointer-events-none absolute -top-2 -right-1.5 z-10 min-w-[24px] h-6 px-1.5 rounded-full flex items-center justify-center text-[11px] font-mono font-bold text-[#F4EFE6] border-2 border-dashed border-[#F4EFE6]/80 shadow-md tabular-nums"
        style={{ backgroundColor: getChipBadgeColor(amount) }}
      >
        {formatChipCompact(amount)}
      </span>
    );
  };

  return (
    <div className="rounded-xl bg-[#171C20] border border-white/10 p-5 flex flex-col justify-between gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
            Betting Table
          </h2>
          <p className="text-xs text-[#A39E93] mt-0.5">
            Select a chip below, then click numbers, dozens, columns, or outside bets.
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-[#A39E93]">Table Wager</div>
          <div className="font-mono text-base font-semibold text-[#D9A441] tabular-nums">
            {formatCoins(totalWager)} coins
          </div>
        </div>
      </div>

      {/* Classic European Baize Felt Grid */}
      <div className="rounded-xl bg-[#0E4D32] border border-[#D9A441]/40 p-3 sm:p-4 overflow-x-auto">
        <div className="min-w-[580px] select-none">
          <div className="grid grid-cols-[54px_repeat(12,minmax(36px,1fr))_54px] gap-1.5">
            {/* Zero spans 3 rows on the left */}
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('n0')}
              aria-label="Bet on 0 Green, pays 35 to 1"
              className={`relative row-span-3 rounded-md border border-[#F4EFE6]/35 bg-[#126842] hover:bg-[#177E51] text-[#F4EFE6] font-mono text-base font-bold flex items-center justify-center transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('n0') ? 'animate-win-cell' : ''
              }`}
            >
              0
              {renderBetBadge('n0')}
            </button>

            {/* 3 rows x 12 columns + 2:1 column bets */}
            {TABLE_ROWS.map((row, rowIdx) => (
              <div key={rowIdx} className="contents">
                {row.map((num) => {
                  const color = getNumberColor(num);
                  const key = `n${num}`;
                  const isWin = winningSet.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={isSpinning}
                      onClick={() => onPlaceBet(key)}
                      aria-label={`Bet on ${num} ${color}, pays 35 to 1`}
                      className={`relative min-h-[46px] rounded-md border border-[#F4EFE6]/30 font-mono text-sm font-bold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                        color === 'red'
                          ? 'bg-[#B82323] hover:bg-[#CD2B2B]'
                          : 'bg-[#17191E] hover:bg-[#23272F]'
                      } ${isWin ? 'animate-win-cell' : ''}`}
                    >
                      {num}
                      {renderBetBadge(key)}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => onPlaceBet(COLUMN_KEYS[rowIdx])}
                  aria-label={`Bet on row ${rowIdx + 1} column, pays 2 to 1`}
                  className={`relative min-h-[46px] rounded-md border border-[#F4EFE6]/35 bg-[#0B3F29] hover:bg-[#125B3C] text-xs font-semibold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap ${
                    winningSet.has(COLUMN_KEYS[rowIdx]) ? 'animate-win-cell' : ''
                  }`}
                >
                  2:1
                  {renderBetBadge(COLUMN_KEYS[rowIdx])}
                </button>
              </div>
            ))}

            {/* Dozens Row aligned beneath the 12 number columns */}
            <div aria-hidden="true" />
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('d1')}
              className={`relative col-span-4 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#0B3F29] hover:bg-[#125B3C] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('d1') ? 'animate-win-cell' : ''
              }`}
            >
              1st 12
              {renderBetBadge('d1')}
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('d2')}
              className={`relative col-span-4 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#0B3F29] hover:bg-[#125B3C] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('d2') ? 'animate-win-cell' : ''
              }`}
            >
              2nd 12
              {renderBetBadge('d2')}
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('d3')}
              className={`relative col-span-4 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#0B3F29] hover:bg-[#125B3C] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('d3') ? 'animate-win-cell' : ''
              }`}
            >
              3rd 12
              {renderBetBadge('d3')}
            </button>
            <div aria-hidden="true" />

            {/* Outside Even-Money Bets Row */}
            <div aria-hidden="true" />
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('low')}
              className={`relative col-span-2 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#0B3F29] hover:bg-[#125B3C] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('low') ? 'animate-win-cell' : ''
              }`}
            >
              1–18
              {renderBetBadge('low')}
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('even')}
              className={`relative col-span-2 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#0B3F29] hover:bg-[#125B3C] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('even') ? 'animate-win-cell' : ''
              }`}
            >
              Even
              {renderBetBadge('even')}
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('red')}
              aria-label="Bet on Red, pays 1 to 1"
              className={`relative col-span-2 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#B82323] hover:bg-[#CD2B2B] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center gap-1.5 transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('red') ? 'animate-win-cell' : ''
              }`}
            >
              <span className="w-2.5 h-2.5 rotate-45 bg-[#F4EFE6]/90 inline-block shrink-0" aria-hidden="true" />
              Red
              {renderBetBadge('red')}
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('black')}
              aria-label="Bet on Black, pays 1 to 1"
              className={`relative col-span-2 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#17191E] hover:bg-[#23272F] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center gap-1.5 transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('black') ? 'animate-win-cell' : ''
              }`}
            >
              <span className="w-2.5 h-2.5 rotate-45 bg-[#F4EFE6]/90 inline-block shrink-0" aria-hidden="true" />
              Black
              {renderBetBadge('black')}
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('odd')}
              className={`relative col-span-2 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#0B3F29] hover:bg-[#125B3C] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('odd') ? 'animate-win-cell' : ''
              }`}
            >
              Odd
              {renderBetBadge('odd')}
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => onPlaceBet('high')}
              className={`relative col-span-2 min-h-[44px] rounded-md border border-[#F4EFE6]/35 bg-[#0B3F29] hover:bg-[#125B3C] text-sm font-semibold text-[#F4EFE6] flex items-center justify-center transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                winningSet.has('high') ? 'animate-win-cell' : ''
              }`}
            >
              19–36
              {renderBetBadge('high')}
            </button>
            <div aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Chip Selector & Table Actions */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap" role="group" aria-label="Select chip value">
            {CHIPS.map((chip) => {
              const isSelected = selectedChip === chip.value;
              const isAffordable = availableBalance >= chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  disabled={isSpinning}
                  aria-pressed={isSelected}
                  onClick={() => onSelectChip(chip.value)}
                  className={`w-12 h-12 rounded-full font-mono text-xs font-bold flex items-center justify-center transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D9A441] disabled:opacity-50 ${
                    isSelected
                      ? 'scale-110 ring-3 ring-[#D9A441] ring-offset-2 ring-offset-[#171C20]'
                      : 'hover:scale-105 opacity-90 hover:opacity-100'
                  } ${!isAffordable && !isSelected ? 'opacity-45' : ''}`}
                  style={{
                    backgroundColor: chip.bg,
                    color: chip.text,
                    border: `3px dashed ${chip.ring}`,
                  }}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-[#A39E93] tabular-nums">
            Available: <span className="font-mono text-[#F4EFE6] font-semibold">{formatCoins(availableBalance)}</span> coins
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSpinning || !canUndo}
              onClick={onUndo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium bg-[#1F252A] text-[#F4EFE6] border border-white/10 hover:bg-[#283037] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              disabled={isSpinning || !canRebet || totalWager > 0}
              onClick={onRebet}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium bg-[#1F252A] text-[#F4EFE6] border border-white/10 hover:bg-[#283037] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              <Coins className="w-4 h-4" aria-hidden="true" />
              Rebet
            </button>
            <button
              type="button"
              disabled={isSpinning || totalWager === 0 || availableBalance < totalWager}
              onClick={onDouble}
              className="px-3.5 py-2.5 rounded-lg text-sm font-medium bg-[#1F252A] text-[#F4EFE6] border border-white/10 hover:bg-[#283037] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              2× Double
            </button>
            <button
              type="button"
              disabled={isSpinning || totalWager === 0}
              onClick={onClear}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium bg-[#1F252A] text-[#F4EFE6] border border-white/10 hover:bg-[#283037] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear
            </button>
          </div>

          <button
            type="button"
            disabled={isSpinning || totalWager === 0}
            onClick={onSpin}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold bg-[#D9A441] text-[#14110B] hover:bg-[#E4B456] active:scale-[0.98] transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
          >
            {isSpinning ? 'Spinning…' : 'Spin Wheel'}
          </button>
        </div>

        <p className="text-xs text-[#9C978C]">
          Payouts: Straight-up 35:1 · Dozens & Columns 2:1 · Red/Black, Odd/Even, High/Low 1:1. Virtual coins only.
        </p>
      </div>
    </div>
  );
}
