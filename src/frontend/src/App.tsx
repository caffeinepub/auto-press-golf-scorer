import { Camera, RotateCcw, Undo2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useRef, useState } from "react";

interface LogEntry {
  hole: number;
  winner: string;
  color: string;
  pattern: string;
  net: string;
  diff: number;
}

interface GameState {
  games: number[];
  lastWinner: string | null;
  streakCount: number;
  hole: number;
  log: LogEntry[];
}

const initialState = (): GameState => ({
  games: [0, 0, 0],
  lastWinner: null,
  streakCount: 0,
  hole: 0,
  log: [],
});

function computeNet(games: number[]) {
  let aTotal = 0;
  let bTotal = 0;
  games.forEach((v, i) => {
    const absVal = Math.abs(v);
    const points = absVal === 0 ? 1 : absVal;
    if (i % 2 === 0) aTotal += points;
    else bTotal += points;
  });
  const diff = aTotal - bTotal;
  const netStr =
    diff === 0 ? "AS" : diff > 0 ? `A +${diff}` : `B +${Math.abs(diff)}`;
  return { diff, netStr, aTotal, bTotal };
}

export default function App() {
  const [stack, setStack] = useState<GameState[]>([]);
  const [state, setState] = useState<GameState>(initialState());
  const captureRef = useRef<HTMLDivElement>(null);

  const handleWin = useCallback(
    (winner: "A" | "B" | "Draw") => {
      setStack((prev) => [...prev, JSON.parse(JSON.stringify(state))]);

      setState((prev) => {
        const next = JSON.parse(JSON.stringify(prev)) as GameState;

        if (winner === "Draw") {
          next.streakCount = 0;
          next.lastWinner = null;
        } else {
          const isA = winner === "A";

          if (next.lastWinner === winner) {
            next.streakCount++;
          } else {
            next.streakCount = 1;
          }

          const isFirstWin = next.games.every((v) => v === 0);

          if (isFirstWin) {
            next.games = next.games.map(() => (isA ? 1 : -1));
          } else {
            next.games = next.games.map((val, i) => {
              const isASlot = i % 2 === 0;
              if (isA) return isASlot ? val + 1 : val - 1;
              return isASlot ? val - 1 : val + 1;
            });
          }

          if (next.streakCount > 1 && next.streakCount % 2 === 0) {
            next.games.push(0);
          }

          next.lastWinner = winner;
        }

        next.hole++;

        const { diff, netStr } = computeNet(next.games);
        const winnerLabel = winner === "Draw" ? "HALVED" : winner;
        const winnerColor =
          winner === "Draw"
            ? "#94a3b8"
            : winner === "A"
              ? "#60a5fa"
              : "#f87171";

        next.log.unshift({
          hole: next.hole,
          winner: winnerLabel,
          color: winnerColor,
          pattern: next.games.map((v) => Math.abs(v)).join(" "),
          net: netStr,
          diff,
        });

        return next;
      });
    },
    [state],
  );

  const handleUndo = useCallback(() => {
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1];
    setStack((s) => s.slice(0, -1));
    setState(prev);
  }, [stack]);

  const handleReset = useCallback(() => {
    setStack([]);
    setState(initialState());
  }, []);

  const handleSaveImage = useCallback(async () => {
    if (!captureRef.current) return;
    const html2canvas = (await import("html2canvas")).default;
    const canvas = await html2canvas(captureRef.current, {
      backgroundColor: "#0b1220",
    });
    const link = document.createElement("a");
    link.download = `Score_Hole_${state.hole}.png`;
    link.href = canvas.toDataURL();
    link.click();
  }, [state.hole]);

  const currentDiff = state.log.length > 0 ? state.log[0].diff : 0;
  const netDisplay = Math.abs(currentDiff);
  const netColor =
    currentDiff > 0
      ? "oklch(0.55 0.20 260)"
      : currentDiff < 0
        ? "oklch(0.57 0.22 27)"
        : "oklch(0.70 0.03 240)";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center py-6 px-4">
      <div className="w-full max-w-[480px]">
        {/* Capture area */}
        <div ref={captureRef}>
          {/* Main Card */}
          <div
            className="rounded-2xl p-6"
            style={{
              background: "oklch(0.15 0.028 240)",
              border: "1px solid oklch(0.28 0.04 240)",
              boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
            }}
          >
            {/* Header Status Box */}
            <div
              className="rounded-xl px-5 py-4 mb-6 text-center"
              style={{
                background: "oklch(0.12 0.025 240)",
                border: "1px solid oklch(0.28 0.04 240)",
              }}
            >
              <div
                className="text-[11px] font-bold uppercase tracking-widest mb-1"
                style={{ color: "oklch(0.70 0.03 240)" }}
              >
                Match Standing (0=1 Rule)
              </div>
              <motion.div
                key={`${netDisplay}-${currentDiff}`}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="text-5xl font-black leading-tight"
                style={{ color: netColor }}
              >
                {netDisplay}
              </motion.div>
              <div
                className="text-xs font-bold mt-1"
                style={{ color: "oklch(0.60 0.03 240)" }}
              >
                Hole {state.hole}
              </div>
            </div>

            {/* Score Row */}
            <div
              className="grid gap-2 mb-6"
              style={{
                gridTemplateColumns: "repeat(auto-fill, minmax(70px, 1fr))",
              }}
              data-ocid="scores.row"
            >
              <AnimatePresence>
                {state.games.map((val, i) => {
                  const isASlot = i % 2 === 0;
                  const borderColor = isASlot
                    ? "oklch(0.55 0.20 260)"
                    : "oklch(0.57 0.22 27)";
                  const textColor = isASlot
                    ? "oklch(0.70 0.18 260)"
                    : "oklch(0.72 0.18 27)";
                  return (
                    <motion.div
                      // biome-ignore lint/suspicious/noArrayIndexKey: game slots are always ordered and appended, never reordered
                      key={`game-slot-${i}`}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 20,
                        delay: i * 0.03,
                      }}
                      className="h-[72px] rounded-xl flex flex-col items-center justify-center font-bold"
                      style={{
                        background: "oklch(0.12 0.025 240)",
                        border: `2px solid ${borderColor}`,
                      }}
                    >
                      <div
                        className="text-2xl font-black leading-none"
                        style={{ color: textColor }}
                      >
                        {Math.abs(val)}
                      </div>
                      <div
                        className="text-[10px] mt-1 font-semibold"
                        style={{ color: "oklch(0.50 0.03 240)" }}
                      >
                        {isASlot ? "A" : "B"}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleWin("A")}
                data-ocid="game.team_a.button"
                className="h-14 rounded-xl text-sm font-black uppercase tracking-wider text-white transition-all active:scale-95 hover:brightness-110"
                style={{ background: "oklch(0.55 0.20 260)" }}
              >
                Team A Win
              </button>
              <button
                type="button"
                onClick={() => handleWin("B")}
                data-ocid="game.team_b.button"
                className="h-14 rounded-xl text-sm font-black uppercase tracking-wider text-white transition-all active:scale-95 hover:brightness-110"
                style={{ background: "oklch(0.57 0.22 27)" }}
              >
                Team B Win
              </button>
              <button
                type="button"
                onClick={() => handleWin("Draw")}
                data-ocid="game.draw.button"
                className="col-span-2 h-12 rounded-xl text-sm font-black uppercase tracking-wider text-white transition-all active:scale-95 hover:brightness-110"
                style={{ background: "oklch(0.38 0.02 240)" }}
              >
                Halved (Draw)
              </button>
            </div>
          </div>

          {/* History Panel */}
          <div
            className="mt-4 rounded-xl p-4"
            style={{
              background: "oklch(0.12 0.025 240)",
              border: "1px solid oklch(0.28 0.04 240)",
            }}
          >
            <h4
              className="text-[11px] font-bold uppercase tracking-widest mb-3"
              style={{ color: "oklch(0.60 0.03 240)" }}
            >
              Round History
            </h4>
            <table className="w-full text-xs" data-ocid="history.table">
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid oklch(0.22 0.03 240)",
                  }}
                >
                  {["Hole", "Win", "Pattern", "Net"].map((h) => (
                    <th
                      key={h}
                      className="text-left pb-2 font-semibold"
                      style={{ color: "oklch(0.55 0.03 240)" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {state.log.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-6 text-center"
                      style={{ color: "oklch(0.45 0.02 240)" }}
                      data-ocid="history.empty_state"
                    >
                      No holes played yet
                    </td>
                  </tr>
                ) : (
                  state.log.map((entry, idx) => (
                    <tr
                      key={entry.hole}
                      className="transition-colors"
                      style={{
                        borderBottom: "1px solid oklch(0.18 0.025 240)",
                      }}
                      data-ocid={`history.item.${idx + 1}`}
                    >
                      <td
                        className="py-3"
                        style={{ color: "oklch(0.60 0.03 240)" }}
                      >
                        {entry.hole}
                      </td>
                      <td
                        className="py-3 font-bold"
                        style={{ color: entry.color }}
                      >
                        {entry.winner}
                      </td>
                      <td
                        className="py-3 font-mono tracking-wider"
                        style={{ color: "oklch(0.80 0.02 240)" }}
                      >
                        {entry.pattern}
                      </td>
                      <td
                        className="py-3 font-bold"
                        style={{ color: "oklch(0.85 0.02 240)" }}
                      >
                        {entry.net}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Row */}
        <div className="flex gap-3 mt-4">
          <button
            type="button"
            onClick={handleUndo}
            disabled={stack.length === 0}
            data-ocid="controls.undo.button"
            className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all active:scale-95 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: "oklch(0.18 0.025 240)",
              border: "1px solid oklch(0.28 0.04 240)",
              color: "oklch(0.80 0.02 240)",
            }}
          >
            <Undo2 size={16} />
            Undo
          </button>
          <button
            type="button"
            onClick={handleSaveImage}
            data-ocid="controls.save.button"
            className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 text-sm font-bold text-white transition-all active:scale-95 hover:brightness-110"
            style={{ background: "oklch(0.65 0.18 145)" }}
          >
            <Camera size={16} />
            Save Image
          </button>
          <button
            type="button"
            onClick={handleReset}
            data-ocid="controls.reset.button"
            className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all active:scale-95 hover:brightness-110"
            style={{
              background: "oklch(0.18 0.025 240)",
              border: "1px solid oklch(0.28 0.04 240)",
              color: "oklch(0.80 0.02 240)",
            }}
          >
            <RotateCcw size={16} />
            Reset
          </button>
        </div>

        {/* Footer */}
        <footer className="mt-6 text-center">
          <p className="text-xs" style={{ color: "oklch(0.45 0.02 240)" }}>
            © {new Date().getFullYear()}. Built with ❤️ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:opacity-80 transition-opacity"
            >
              caffeine.ai
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
