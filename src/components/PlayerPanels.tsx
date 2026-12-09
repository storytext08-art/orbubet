import { useState } from 'react';
import {
  DAILY_REWARD_COINS,
  STARTING_BALANCE,
  formatCoins,
  getColorLabel,
  type LeaderboardEntry,
  type PocketColor,
  type SpinHistoryEntry,
} from '../types/roulette';

interface PlayerPanelsProps {
  playerName: string;
  balance: number;
  spins: number;
  wins: number;
  biggestWin: number;
  netProfit: number;
  currentStreak: number;
  bestStreak: number;
  history: SpinHistoryEntry[];
  leaderboard: LeaderboardEntry[];
  dailyClaimedToday: boolean;
  isSpinning: boolean;
  onPlayerNameChange: (name: string) => void;
  onClaimDaily: () => void;
  onResetBalance: () => void;
  onClearHistory: () => void;
}

function getSwatchColor(color: PocketColor): string {
  if (color === 'red') return '#B82323';
  if (color === 'black') return '#181A1F';
  return '#11613B';
}

export function PlayerPanels({
  playerName,
  balance,
  spins,
  wins,
  biggestWin,
  netProfit,
  currentStreak,
  bestStreak,
  history,
  leaderboard,
  dailyClaimedToday,
  isSpinning,
  onPlayerNameChange,
  onClaimDaily,
  onResetBalance,
  onClearHistory,
}: PlayerPanelsProps) {
  const [draftName, setDraftName] = useState(playerName);
  const winRate = spins > 0 ? Math.round((wins / spins) * 100) : 0;

  const commitName = () => {
    const cleaned = draftName.trim().slice(0, 18) || 'Guest Player';
    setDraftName(cleaned);
    onPlayerNameChange(cleaned);
  };

  const sortedLeaderboard = [...leaderboard]
    .sort((a, b) => b.bestBalance - a.bestBalance)
    .slice(0, 8);

  return (
    <div className="space-y-8">
      {/* Row 1: Player Stats + Device Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Statistics & Daily Reward */}
        <section
          id="stats"
          className="rounded-xl bg-[#171C20] border border-white/10 p-6 flex flex-col justify-between gap-6"
        >
          <div>
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
                Player Statistics
              </h2>
              <span className="text-xs text-[#B3ADA0] tabular-nums">
                Starting stack {formatCoins(STARTING_BALANCE)}
              </span>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 pt-5">
              <div>
                <dt className="text-xs text-[#B3ADA0]">Current Balance</dt>
                <dd className="mt-1 font-mono text-lg font-bold text-[#D9A441] tabular-nums">
                  {formatCoins(balance)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#B3ADA0]">Total Spins</dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-[#F4EFE6] tabular-nums">
                  {formatCoins(spins)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#B3ADA0]">Win Rate</dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-[#F4EFE6] tabular-nums">
                  {winRate}% ({wins})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#B3ADA0]">Biggest Net Win</dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-[#F4EFE6] tabular-nums">
                  {formatCoins(biggestWin)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#B3ADA0]">Best Win Streak</dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-[#F4EFE6] tabular-nums">
                  {bestStreak} (now {currentStreak})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#B3ADA0]">Net Result</dt>
                <dd
                  className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                    netProfit > 0
                      ? 'text-[#34D399]'
                      : netProfit < 0
                        ? 'text-[#F87171]'
                        : 'text-[#F4EFE6]'
                  }`}
                >
                  {netProfit > 0 ? `+${formatCoins(netProfit)}` : formatCoins(netProfit)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={dailyClaimedToday}
              onClick={onClaimDaily}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#D9A441] text-[#14110B] hover:bg-[#E4B456] transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              {dailyClaimedToday
                ? 'Daily Reward Claimed'
                : `Claim +${DAILY_REWARD_COINS} Daily Coins`}
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={onResetBalance}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1F252A] text-[#F4EFE6] border border-white/10 hover:bg-[#283037] transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              Reset Balance to {formatCoins(STARTING_BALANCE)}
            </button>
          </div>
        </section>

        {/* Device Leaderboard */}
        <section
          id="leaderboard"
          className="rounded-xl bg-[#171C20] border border-white/10 p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
                  Leaderboard
                </h2>
                <p className="text-xs text-[#B3ADA0] mt-0.5">
                  Peak virtual coin balances saved on this device
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitName();
                }}
                className="flex items-center gap-2"
              >
                <label htmlFor="player-name-input" className="sr-only">
                  Player Name
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={18}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={commitName}
                  placeholder="Your name"
                  className="w-36 px-3 py-1.5 rounded-lg text-sm bg-[#0F1215] text-[#F4EFE6] border border-white/15 focus:outline-none focus:border-[#D9A441]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1F252A] text-[#F4EFE6] border border-white/10 hover:bg-[#283037] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Save
                </button>
              </form>
            </div>

            {sortedLeaderboard.length === 0 ? (
              <p className="pt-6 text-sm text-[#B3ADA0]">
                Spin the wheel or claim your daily bonus to post your first score.
              </p>
            ) : (
              <div className="pt-3 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-xs text-[#B3ADA0] border-b border-white/10">
                      <th className="py-2 font-medium w-10">Rank</th>
                      <th className="py-2 font-medium">Player</th>
                      <th className="py-2 font-medium text-right">Spins</th>
                      <th className="py-2 font-medium text-right">Peak Coins</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-sm">
                    {sortedLeaderboard.map((entry, idx) => {
                      const isCurrent =
                        entry.name.toLowerCase() === playerName.trim().toLowerCase();
                      return (
                        <tr
                          key={entry.name}
                          className={isCurrent ? 'text-[#D9A441]' : 'text-[#F4EFE6]'}
                        >
                          <td className="py-2.5 font-mono text-xs tabular-nums text-[#B3ADA0]">
                            #{idx + 1}
                          </td>
                          <td className="py-2.5 font-medium truncate max-w-[160px]">
                            {entry.name}
                          </td>
                          <td className="py-2.5 font-mono text-xs text-right tabular-nums text-[#B3ADA0]">
                            {entry.spins}
                          </td>
                          <td className="py-2.5 font-mono font-semibold text-right tabular-nums">
                            {formatCoins(entry.bestBalance)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-xs text-[#9C978C] pt-3 border-t border-white/10">
            Change your player name above to pass and play with friends on the same browser.
          </p>
        </section>
      </div>

      {/* Row 2: Win / Loss History + Rules & Payout Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section
          id="history"
          className="lg:col-span-2 rounded-xl bg-[#171C20] border border-white/10 p-6"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
                Win / Loss History
              </h2>
              <p className="text-xs text-[#B3ADA0] mt-0.5">
                Last {history.length} recorded spins
              </p>
            </div>
            {history.length > 0 ? (
              <button
                type="button"
                onClick={onClearHistory}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1F252A] text-[#F4EFE6] border border-white/10 hover:bg-[#283037] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear Log
              </button>
            ) : null}
          </div>

          {history.length === 0 ? (
            <p className="py-8 text-sm text-[#B3ADA0]">
              No spins recorded yet. Place a wager on the betting table and press Spin Wheel.
            </p>
          ) : (
            <div className="mt-2 max-h-[320px] overflow-y-auto overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-xs text-[#B3ADA0] border-b border-white/10">
                    <th className="py-2.5 font-medium">Spin</th>
                    <th className="py-2.5 font-medium">Result</th>
                    <th className="py-2.5 font-medium text-right">Wager</th>
                    <th className="py-2.5 font-medium text-right">Payout</th>
                    <th className="py-2.5 font-medium text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 font-mono text-xs text-[#B3ADA0] tabular-nums">
                        #{item.spinNumber}
                      </td>
                      <td className="py-2.5">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-mono font-bold text-[#F4EFE6] border border-white/20 tabular-nums"
                            style={{ backgroundColor: getSwatchColor(item.color) }}
                          >
                            {item.winningNumber}
                          </span>
                          <span className="text-[#F4EFE6]">
                            {getColorLabel(item.color)}
                          </span>
                        </span>
                      </td>
                      <td className="py-2.5 font-mono text-right text-[#D6D0C4] tabular-nums">
                        {formatCoins(item.stake)}
                      </td>
                      <td className="py-2.5 font-mono text-right text-[#D6D0C4] tabular-nums">
                        {formatCoins(item.payout)}
                      </td>
                      <td
                        className={`py-2.5 font-mono font-semibold text-right tabular-nums ${
                          item.net > 0
                            ? 'text-[#34D399]'
                            : item.net < 0
                              ? 'text-[#F87171]'
                              : 'text-[#B3ADA0]'
                        }`}
                      >
                        {item.net > 0
                          ? `+${formatCoins(item.net)}`
                          : formatCoins(item.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section
          id="rules"
          className="rounded-xl bg-[#171C20] border border-white/10 p-6 space-y-4"
        >
          <div className="pb-4 border-b border-white/10">
            <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
              Rules & Payouts
            </h2>
            <p className="text-xs text-[#B3ADA0] mt-0.5">
              Friendly virtual-coin European roulette
            </p>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#D6D0C4]">Straight Up (0–36)</dt>
              <dd className="font-mono font-semibold text-[#D9A441] tabular-nums">
                35 : 1
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#D6D0C4]">Dozens (1st, 2nd, 3rd 12)</dt>
              <dd className="font-mono font-semibold text-[#D9A441] tabular-nums">
                2 : 1
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#D6D0C4]">Columns (2 to 1 rows)</dt>
              <dd className="font-mono font-semibold text-[#D9A441] tabular-nums">
                2 : 1
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#D6D0C4]">Red / Black, Odd / Even, 1–18 / 19–36</dt>
              <dd className="font-mono font-semibold text-[#D9A441] tabular-nums">
                1 : 1
              </dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-[#B3ADA0] leading-relaxed">
            <p>
              Orbubet uses a single-zero European wheel (numbers 0–36) powered by browser cryptographic randomness.
            </p>
            <p>
              All chips and balances are virtual coins for entertainment only—no real money is wagered or awarded.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
