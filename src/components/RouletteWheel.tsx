import { useEffect, useRef } from 'react';
import {
  WHEEL_ORDER,
  getColorLabel,
  getNumberColor,
  type PocketColor,
} from '../types/roulette';
import { soundEngine } from '../utils/sound';

export interface SpinRequest {
  id: number;
  targetIndex: number;
}

interface RouletteWheelProps {
  spinRequest: SpinRequest | null;
  isSpinning: boolean;
  lastWinningNumber: number | null;
  statusMessage: string;
  recentNumbers: number[];
  onSpinComplete: (winningNumber: number) => void;
}

const SLICE_ANGLE = (Math.PI * 2) / WHEEL_ORDER.length;

function getPocketHex(color: PocketColor): string {
  if (color === 'red') return '#B82323';
  if (color === 'black') return '#181A1F';
  return '#11613B';
}

export function RouletteWheel({
  spinRequest,
  isSpinning,
  lastWinningNumber,
  statusMessage,
  recentNumbers,
  onSpinComplete,
}: RouletteWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wheelAngleRef = useRef<number>(0);
  const ballAngleRef = useRef<number | null>(null);
  const ballRadiusRef = useRef<number>(154);
  const settledNumberRef = useRef<number | null>(lastWinningNumber);
  const onSpinCompleteRef = useRef(onSpinComplete);
  onSpinCompleteRef.current = onSpinComplete;

  useEffect(() => {
    settledNumberRef.current = lastWinningNumber;
    drawFrame();
  }, [lastWinningNumber]);

  const drawFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const logicalSize = 380;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== logicalSize * dpr) {
      canvas.width = logicalSize * dpr;
      canvas.height = logicalSize * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, logicalSize, logicalSize);

    const cx = logicalSize / 2;
    const cy = logicalSize / 2;
    const wAng = wheelAngleRef.current;

    // Outer mahogany wood rim
    const woodGrad = ctx.createRadialGradient(cx - 25, cy - 25, 110, cx, cy, 186);
    woodGrad.addColorStop(0, '#62391C');
    woodGrad.addColorStop(0.72, '#4A2812');
    woodGrad.addColorStop(0.95, '#2E180A');
    woodGrad.addColorStop(1, '#1A0D05');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 186, 0, Math.PI * 2);
    ctx.fill();

    // Subtle outer brass bevel
    ctx.strokeStyle = '#C9963B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 184, 0, Math.PI * 2);
    ctx.stroke();

    // Recessed ball track
    const trackGrad = ctx.createRadialGradient(cx, cy, 138, cx, cy, 166);
    trackGrad.addColorStop(0, '#231308');
    trackGrad.addColorStop(0.5, '#351D0D');
    trackGrad.addColorStop(1, '#1B0E06');
    ctx.fillStyle = trackGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 165, 0, Math.PI * 2);
    ctx.fill();

    // 8 brass diamond deflectors on the ball track
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * 158, cy + Math.sin(a) * 158);
      ctx.rotate(a);
      ctx.fillStyle = '#D9A441';
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(0, -6);
      ctx.lineTo(3, 0);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Pocket ring shadow
    ctx.fillStyle = '#0F1012';
    ctx.beginPath();
    ctx.arc(cx, cy, 144, 0, Math.PI * 2);
    ctx.fill();

    // 37 European number pockets
    WHEEL_ORDER.forEach((num, idx) => {
      const a0 = wAng + idx * SLICE_ANGLE - SLICE_ANGLE / 2 - Math.PI / 2;
      const a1 = a0 + SLICE_ANGLE;
      const isWinner = settledNumberRef.current === num && ballAngleRef.current !== null;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 142, a0, a1);
      ctx.closePath();
      ctx.fillStyle = getPocketHex(getNumberColor(num));
      ctx.fill();

      if (isWinner) {
        ctx.fillStyle = 'rgba(217, 164, 65, 0.28)';
        ctx.fill();
      }

      // Gold pocket fret lines
      ctx.strokeStyle = isWinner ? '#F4EFE6' : '#C9963B';
      ctx.lineWidth = isWinner ? 1.5 : 0.9;
      ctx.stroke();

      // Number label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((a0 + a1) / 2);
      ctx.translate(128, 0);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#F7F3EA';
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), 0, 0);
      ctx.restore();
    });

    // Inner pocket ring divider
    ctx.strokeStyle = '#D9A441';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();

    // Inner mahogany cone
    const coneGrad = ctx.createRadialGradient(cx - 12, cy - 12, 8, cx, cy, 98);
    coneGrad.addColorStop(0, '#5A341A');
    coneGrad.addColorStop(0.7, '#341D0E');
    coneGrad.addColorStop(1, '#1C0F07');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 98, 0, Math.PI * 2);
    ctx.fill();

    // Brass turret spokes
    ctx.strokeStyle = '#D9A441';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = wAng + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 76, cy + Math.sin(a) * 76);
      ctx.stroke();

      // Brass cap on each spoke end
      ctx.fillStyle = '#E8BF6A';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 76, cy + Math.sin(a) * 76, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center brass spindle
    const hubGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 24);
    hubGrad.addColorStop(0, '#F6DCA0');
    hubGrad.addColorStop(0.65, '#C9963B');
    hubGrad.addColorStop(1, '#7C571B');
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4E350F';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    // Ivory roulette ball
    if (ballAngleRef.current !== null) {
      const bx = cx + Math.cos(ballAngleRef.current) * ballRadiusRef.current;
      const by = cy + Math.sin(ballAngleRef.current) * ballRadiusRef.current;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;

      const ballGrad = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 6.5);
      ballGrad.addColorStop(0, '#FFFFFF');
      ballGrad.addColorStop(0.65, '#ECE7DC');
      ballGrad.addColorStop(1, '#A69F91');

      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  };

  useEffect(() => {
    drawFrame();
  }, []);

  useEffect(() => {
    if (!spinRequest) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const targetIndex = spinRequest.targetIndex;
    const winningNumber = WHEEL_ORDER[targetIndex];
    settledNumberRef.current = null;

    const duration = prefersReducedMotion ? 500 : 5400;
    const startWheelAngle = wheelAngleRef.current;
    const wheelTurns = prefersReducedMotion ? Math.PI : Math.PI * 2 * 3.5;
    const ballTurns = prefersReducedMotion ? Math.PI * 2 : Math.PI * 2 * 8;
    const pocketRelativeAngle = targetIndex * SLICE_ANGLE - Math.PI / 2;

    const t0 = performance.now();
    let lastTickStep = -1;
    let rafId = 0;

    const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

    const animate = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const wEase = easeOutCubic(t);
      const bEase = easeOutQuart(t);

      const currentWheel = startWheelAngle + wheelTurns * wEase;
      wheelAngleRef.current = currentWheel;

      const relativeBall = pocketRelativeAngle - (1 - bEase) * ballTurns;
      ballAngleRef.current = currentWheel + relativeBall;

      // Radius drop physics: outer track -> deflector bounce -> settled pocket
      if (t < 0.56) {
        ballRadiusRef.current = 154;
      } else if (t < 0.84) {
        const dropProgress = (t - 0.56) / 0.28;
        const bounce = Math.sin(dropProgress * Math.PI * 5) * (1 - dropProgress) * 6;
        ballRadiusRef.current = 154 - dropProgress * 38 + bounce;
      } else {
        const settleProgress = (t - 0.84) / 0.16;
        const rattle = Math.sin(settleProgress * Math.PI * 4) * (1 - settleProgress) * 2.5;
        ballRadiusRef.current = 116 + rattle;
      }

      // Tick audio synced to ball crossing pocket frets
      if (!prefersReducedMotion && t < 0.92) {
        const tickStep = Math.floor(Math.abs(relativeBall) / (SLICE_ANGLE * 1.8));
        if (tickStep !== lastTickStep) {
          lastTickStep = tickStep;
          const vol = t < 0.6 ? 0.018 : 0.032 * (1 - (t - 0.6) / 0.4);
          if (vol > 0.004) soundEngine.playWheelTick(vol);
        }
      }

      drawFrame();

      if (t < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        wheelAngleRef.current = currentWheel % (Math.PI * 2);
        settledNumberRef.current = winningNumber;
        drawFrame();
        onSpinCompleteRef.current(winningNumber);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [spinRequest]);

  const lastColor = lastWinningNumber !== null ? getNumberColor(lastWinningNumber) : null;

  return (
    <div className="rounded-xl bg-[#171C20] border border-white/10 p-5 flex flex-col items-center">
      <div className="w-full flex items-center justify-between gap-4 mb-4">
        <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
          European Wheel
        </h2>
        <span className="text-xs text-[#A39E93] tabular-nums">
          Single Zero · 37 Pockets
        </span>
      </div>

      <div className="relative w-full max-w-[360px] aspect-square flex items-center justify-center">
        <canvas
          ref={canvasRef}
          aria-label="European roulette wheel"
          className="w-full h-full block"
        />
      </div>

      {/* Result readout — pairs color swatch with explicit color text */}
      <div
        role="status"
        aria-live="polite"
        className="w-full mt-4 pt-4 border-t border-white/10 flex flex-col items-center text-center min-h-[60px] justify-center"
      >
        {lastWinningNumber !== null && lastColor && !isSpinning ? (
          <div className="flex items-center gap-2.5 mb-1">
            <span
              className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono font-bold text-[#F4EFE6] border border-white/25 tabular-nums"
              style={{ backgroundColor: getPocketHex(lastColor) }}
            >
              {lastWinningNumber}
            </span>
            <span className="text-sm font-semibold text-[#F4EFE6]">
              {lastWinningNumber} {getColorLabel(lastColor)}
            </span>
          </div>
        ) : null}
        <p className="text-sm text-[#D6D0C4]">{statusMessage}</p>
      </div>

      {/* Recent Winning Numbers */}
      <div className="w-full mt-4 pt-4 border-t border-white/10">
        <div className="flex items-center justify-between text-xs text-[#A39E93] mb-2.5">
          <span>Recent Numbers</span>
          <span className="tabular-nums">{recentNumbers.length} / 16</span>
        </div>
        {recentNumbers.length === 0 ? (
          <p className="text-xs text-[#7E796F]">
            Place a chip on the felt and spin to record your first number.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {recentNumbers.map((num, index) => {
              const color = getNumberColor(num);
              return (
                <span
                  key={`${num}-${index}`}
                  title={`${num} ${getColorLabel(color)}`}
                  aria-label={`${num} ${getColorLabel(color)}`}
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono font-semibold text-[#F4EFE6] tabular-nums ${
                    index === 0 ? 'ring-2 ring-[#D9A441]' : 'border border-white/15'
                  }`}
                  style={{ backgroundColor: getPocketHex(color) }}
                >
                  {num}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
