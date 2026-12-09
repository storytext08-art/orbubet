import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { BettingTable } from './components/BettingTable';
import { PlayerPanels } from './components/PlayerPanels';
import { RouletteWheel, type SpinRequest } from './components/RouletteWheel';
import {
  DAILY_REWARD_COINS,
  STARTING_BALANCE,
  calculatePayout,
  formatCoins,
  getColorLabel,
  getLocalDateKey,
  getNumberColor,
  pickSecureWinningIndex,
  type BetAction,
  type BetMap,
  type ChipValue,
  type LeaderboardEntry,
  type PlayerState,
} from './types/roulette';
import { soundEngine } from './utils/sound';

const STORAGE_KEY = 'orbubet_state_v1';

function createInitialState(): PlayerState {
  const defaultState: PlayerState = {
    balance: STARTING_BALANCE,
    playerName: 'Guest Player',
    recentNumbers: [],
    history: [],
    spins: 0,
    wins: 0,
    biggestWin: 0,
    netProfit: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastDailyClaimDate: '',
    leaderboard: [],
    soundEnabled: true,
  };

  if (typeof window === 'undefined') return defaultState;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerState>;
      return { ...defaultState, ...parsed };
    }
  } catch {
    // Ignore malformed localStorage data
  }

  return defaultState;
}

function upsertLeaderboard(
  board: LeaderboardEntry[],
  playerName: string,
  balance: number,
  spins: number,
  wins: number
): LeaderboardEntry[] {
  const name = playerName.trim() || 'Guest Player';
  const now = new Date().toISOString();
  const existingIndex = board.findIndex(
    (entry) => entry.name.toLowerCase() === name.toLowerCase()
  );

  const next = [...board];
  if (existingIndex >= 0) {
    const prev = next[existingIndex];
    next[existingIndex] = {
      name,
      bestBalance: Math.max(prev.bestBalance, balance),
      spins: Math.max(prev.spins, spins),
      wins: Math.max(prev.wins, wins),
      updatedAt: now,
    };
  } else {
    next.push({
      name,
      bestBalance: Math.max(STARTING_BALANCE, balance),
      spins,
      wins,
      updatedAt: now,
    });
  }

  return next.sort((a, b) => b.bestBalance - a.bestBalance).slice(0, 15);
}

export default function App() {
  const [playerState, setPlayerState] = useState<PlayerState>(createInitialState);
  const [selectedChip, setSelectedChip] = useState<ChipValue>(25);
  const [bets, setBets] = useState<BetMap>({});
  const [betStack, setBetStack] = useState<BetAction[]>([]);
  const [lastBets, setLastBets] = useState<BetMap>({});
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinRequest, setSpinRequest] = useState<SpinRequest | null>(null);
  const [lastWinningNumber, setLastWinningNumber] = useState<number | null>(null);
  const [winningKeys, setWinningKeys] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Place your virtual chips on the felt and press Spin Wheel.'
  );

  const activeSpinRef = useRef<{
    stake: number;
    betsSnapshot: BetMap;
  } | null>(null);

  useEffect(() => {
    soundEngine.setEnabled(playerState.soundEnabled);
  }, [playerState.soundEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(playerState));
    } catch {
      // Ignore storage quota errors
    }
  }, [playerState]);

  const totalWager = useMemo(
    () => Object.values(bets).reduce((sum, amount) => sum + amount, 0),
    [bets]
  );

  const availableBalance = Math.max(0, playerState.balance - totalWager);
  const todayKey = getLocalDateKey();
  const dailyClaimedToday = playerState.lastDailyClaimDate === todayKey;

  const handlePlaceBet = (key: string) => {
    if (isSpinning) return;
    if (availableBalance < selectedChip) {
      setStatusMessage(
        `Not enough coins for a ${formatCoins(selectedChip)} chip. Lower your chip size or claim daily coins.`
      );
      return;
    }

    soundEngine.playChipPlace();
    setWinningKeys([]);
    setBets((prev) => ({
      ...prev,
      [key]: (prev[key] || 0) + selectedChip,
    }));
    setBetStack((prev) => [...prev, { key, amount: selectedChip }]);
    setStatusMessage('Chips placed. Add more bets or press Spin Wheel.');
  };

  const handleUndo = () => {
    if (isSpinning || betStack.length === 0) return;
    const lastAction = betStack[betStack.length - 1];
    setBetStack((prev) => prev.slice(0, -1));
    setBets((prev) => {
      const next = { ...prev };
      const remaining = (next[lastAction.key] || 0) - lastAction.amount;
      if (remaining > 0) {
        next[lastAction.key] = remaining;
      } else {
        delete next[lastAction.key];
      }
      return next;
    });
    soundEngine.playChipPlace();
  };

  const handleClear = () => {
    if (isSpinning || totalWager === 0) return;
    setBets({});
    setBetStack([]);
    setWinningKeys([]);
    setStatusMessage('Bets cleared. Place new chips on the table.');
  };

  const handleRebet = () => {
    if (isSpinning || totalWager > 0) return;
    const rebetEntries = Object.entries(lastBets);
    if (rebetEntries.length === 0) return;
    const rebetTotal = rebetEntries.reduce((sum, [, amount]) => sum + amount, 0);
    if (rebetTotal > playerState.balance) {
      setStatusMessage('Not enough virtual coins to repeat your previous bets.');
      return;
    }

    soundEngine.playChipPlace();
    setWinningKeys([]);
    setBets({ ...lastBets });
    setBetStack(rebetEntries.map(([key, amount]) => ({ key, amount })));
    setStatusMessage('Previous bets restored on the table.');
  };

  const handleDouble = () => {
    if (isSpinning || totalWager === 0) return;
    if (availableBalance < totalWager) {
      setStatusMessage('Not enough virtual coins to double all current bets.');
      return;
    }

    soundEngine.playChipPlace();
    const doubled: BetMap = {};
    const addedActions: BetAction[] = [];
    for (const [key, amount] of Object.entries(bets)) {
      doubled[key] = amount * 2;
      addedActions.push({ key, amount });
    }
    setBets(doubled);
    setBetStack((prev) => [...prev, ...addedActions]);
    setStatusMessage('All table bets doubled.');
  };

  const handleSpin = () => {
    if (isSpinning || totalWager === 0) return;
    if (totalWager > playerState.balance) {
      setStatusMessage('Wager exceeds your current coin balance.');
      return;
    }

    const stake = totalWager;
    const betsSnapshot = { ...bets };
    activeSpinRef.current = { stake, betsSnapshot };

    setLastBets(betsSnapshot);
    setWinningKeys([]);
    setIsSpinning(true);
    setStatusMessage('No more bets — wheel is spinning.');

    // Deduct wager up front and start the animation
    setPlayerState((prev) => ({
      ...prev,
      balance: prev.balance - stake,
    }));

    const targetIndex = pickSecureWinningIndex();
    setSpinRequest({
      id: Date.now(),
      targetIndex,
    });
  };

  const handleSpinComplete = useCallback((winningNumber: number) => {
    const active = activeSpinRef.current;
    activeSpinRef.current = null;

    if (!active) {
      setIsSpinning(false);
      return;
    }

    const { stake, betsSnapshot } = active;
    const { totalPayout, winningKeys: nextWinningKeys } = calculatePayout(
      winningNumber,
      betsSnapshot
    );
    const net = totalPayout - stake;
    const color = getNumberColor(winningNumber);

    setLastWinningNumber(winningNumber);
    setWinningKeys(nextWinningKeys);
    setBets({});
    setBetStack([]);
    setIsSpinning(false);

    if (totalPayout > 0) {
      soundEngine.playWinChime(net >= stake * 5);
    } else {
      soundEngine.playLossSettle();
    }

    setPlayerState((prev) => {
      const nextBalance = prev.balance + totalPayout;
      const nextSpins = prev.spins + 1;
      const isWin = net > 0;
      const nextWins = prev.wins + (isWin ? 1 : 0);
      const nextStreak = isWin ? prev.currentStreak + 1 : 0;
      const nextBestStreak = Math.max(prev.bestStreak, nextStreak);
      const nextBiggestWin = Math.max(prev.biggestWin, net);
      const nextNetProfit = prev.netProfit + net;
      const nextRecent = [winningNumber, ...prev.recentNumbers].slice(0, 16);

      const nextHistory = [
        {
          id: `${Date.now()}-${nextSpins}`,
          spinNumber: nextSpins,
          winningNumber,
          color,
          stake,
          payout: totalPayout,
          net,
          timestamp: new Date().toISOString(),
        },
        ...prev.history,
      ].slice(0, 40);

      const nextLeaderboard = upsertLeaderboard(
        prev.leaderboard,
        prev.playerName,
        nextBalance,
        nextSpins,
        nextWins
      );

      if (nextBalance < 5) {
        setStatusMessage(
          `Landed on ${winningNumber} ${getColorLabel(color)}. Out of coins — claim your daily reward or reset to 1,000 coins.`
        );
      } else if (net > 0) {
        setStatusMessage(
          `You won +${formatCoins(net)} virtual coins (returned ${formatCoins(totalPayout)}).`
        );
      } else if (net === 0) {
        setStatusMessage(`Break even — ${formatCoins(totalPayout)} virtual coins returned.`);
      } else {
        setStatusMessage(
          `No match this spin (${formatCoins(stake)} virtual coins wagered).`
        );
      }

      return {
        ...prev,
        balance: nextBalance,
        recentNumbers: nextRecent,
        history: nextHistory,
        spins: nextSpins,
        wins: nextWins,
        biggestWin: nextBiggestWin,
        netProfit: nextNetProfit,
        currentStreak: nextStreak,
        bestStreak: nextBestStreak,
        leaderboard: nextLeaderboard,
      };
    });
  }, []);

  const handleClaimDaily = () => {
    if (dailyClaimedToday) return;
    soundEngine.playBonusClaim();
    setPlayerState((prev) => {
      const nextBalance = prev.balance + DAILY_REWARD_COINS;
      return {
        ...prev,
        balance: nextBalance,
        lastDailyClaimDate: todayKey,
        leaderboard: upsertLeaderboard(
          prev.leaderboard,
          prev.playerName,
          nextBalance,
          prev.spins,
          prev.wins
        ),
      };
    });
    setStatusMessage(`Daily reward claimed: +${DAILY_REWARD_COINS} virtual coins added!`);
  };

  const handleResetBalance = () => {
    if (isSpinning) return;
    setBets({});
    setBetStack([]);
    setWinningKeys([]);
    setPlayerState((prev) => ({
      ...prev,
      balance: STARTING_BALANCE,
      leaderboard: upsertLeaderboard(
        prev.leaderboard,
        prev.playerName,
        STARTING_BALANCE,
        prev.spins,
        prev.wins
      ),
    }));
    setStatusMessage(`Balance reset to ${formatCoins(STARTING_BALANCE)} virtual coins.`);
  };

  const handlePlayerNameChange = (name: string) => {
    setPlayerState((prev) => ({
      ...prev,
      playerName: name,
      leaderboard: upsertLeaderboard(
        prev.leaderboard,
        name,
        prev.balance,
        prev.spins,
        prev.wins
      ),
    }));
  };

  const handleClearHistory = () => {
    setPlayerState((prev) => ({
      ...prev,
      history: [],
    }));
  };

  const toggleSound = () => {
    setPlayerState((prev) => ({
      ...prev,
      soundEnabled: !prev.soundEnabled,
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0F1215] text-[#F4EFE6]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-white/10 bg-[#12161A]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#table"
            className="font-display text-2xl font-bold tracking-wide text-[#D9A441] whitespace-nowrap shrink-0"
          >
            Orbubet
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#D6D0C4]"
          >
            <a
              href="#table"
              className="hover:text-[#F4EFE6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Table
            </a>
            <a
              href="#stats"
              className="hover:text-[#F4EFE6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Stats
            </a>
            <a
              href="#leaderboard"
              className="hover:text-[#F4EFE6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Leaderboard
            </a>
            <a
              href="#history"
              className="hover:text-[#F4EFE6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              History
            </a>
            <a
              href="#rules"
              className="hover:text-[#F4EFE6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Rules
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              disabled={dailyClaimedToday}
              onClick={handleClaimDaily}
              className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#D9A441] text-[#14110B] hover:bg-[#E4B456] transition-colors disabled:bg-[#1F252A] disabled:text-[#9C978C] disabled:border disabled:border-white/10 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              {dailyClaimedToday
                ? 'Daily Claimed'
                : `Claim +${DAILY_REWARD_COINS} Coins`}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        {/* Salon Balance & Audio Toolbar */}
        <section
          aria-label="Player balance and audio controls"
          className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10"
        >
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <div>
              <span className="text-xs text-[#B3ADA0] mr-2">Player</span>
              <span className="text-sm font-semibold text-[#F4EFE6]">
                {playerState.playerName}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xs text-[#B3ADA0]">Virtual Balance</span>
              <span className="font-mono text-2xl font-bold text-[#D9A441] tabular-nums">
                {formatCoins(availableBalance)}
              </span>
              <span className="text-xs text-[#B3ADA0]">coins</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-[#9C978C]">
              European Roulette · Virtual Coins Only
            </span>
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={playerState.soundEnabled}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#171C20] text-[#D6D0C4] border border-white/10 hover:bg-[#1F252A] hover:text-[#F4EFE6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {playerState.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#D9A441]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#9C978C]" aria-hidden="true" />
              )}
              {playerState.soundEnabled ? 'Sound On' : 'Muted'}
            </button>
          </div>
        </section>

        {/* Primary Game Table: Wheel + Betting Felt */}
        <section
          id="table"
          className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-6 items-stretch"
        >
          <RouletteWheel
            spinRequest={spinRequest}
            isSpinning={isSpinning}
            lastWinningNumber={lastWinningNumber}
            statusMessage={statusMessage}
            recentNumbers={playerState.recentNumbers}
            onSpinComplete={handleSpinComplete}
          />

          <BettingTable
            bets={bets}
            selectedChip={selectedChip}
            availableBalance={availableBalance}
            totalWager={totalWager}
            isSpinning={isSpinning}
            canUndo={betStack.length > 0}
            canRebet={Object.keys(lastBets).length > 0}
            winningKeys={winningKeys}
            onSelectChip={setSelectedChip}
            onPlaceBet={handlePlaceBet}
            onUndo={handleUndo}
            onClear={handleClear}
            onRebet={handleRebet}
            onDouble={handleDouble}
            onSpin={handleSpin}
          />
        </section>

        {/* Player System: Stats, Leaderboard, History, Rules */}
        <PlayerPanels
          playerName={playerState.playerName}
          balance={playerState.balance}
          spins={playerState.spins}
          wins={playerState.wins}
          biggestWin={playerState.biggestWin}
          netProfit={playerState.netProfit}
          currentStreak={playerState.currentStreak}
          bestStreak={playerState.bestStreak}
          history={playerState.history}
          leaderboard={playerState.leaderboard}
          dailyClaimedToday={dailyClaimedToday}
          isSpinning={isSpinning}
          onPlayerNameChange={handlePlayerNameChange}
          onClaimDaily={handleClaimDaily}
          onResetBalance={handleResetBalance}
          onClearHistory={handleClearHistory}
        />
      </main>

      <footer className="border-t border-white/10 mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#9C978C]">
          <span>Orbubet · Friendly European Roulette</span>
          <span>Virtual coins only. No real money wagered or awarded.</span>
        </div>
      </footer>
    </div>
  );
}
