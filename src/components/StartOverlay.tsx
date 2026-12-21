import { Play, Shuffle, Trophy, Thermometer, Wind, Sparkles } from 'lucide-react';
import type { EnvSnapshot } from '../types/game';
import { PLANETS, TRAIT_META } from '../game/constants';

interface StartOverlayProps {
  levelId: number;
  seed: string;
  env: EnvSnapshot;
  bestScore: number;
  onStart: () => void;
  onRandomize: () => void;
  onOpenLeaderboard: () => void;
}

export function StartOverlay({
  levelId,
  seed,
  env,
  bestScore,
  onStart,
  onRandomize,
  onOpenLeaderboard,
}: StartOverlayProps) {
  const planet = PLANETS[env.planet];
  const isOldLegend = env.age >= 75 && env.traits.includes('MORNING_WOOD');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#E4F1EC]/55 p-4 backdrop-blur-[3px]">
      <div className="hud-card flex w-full max-w-md flex-col items-center gap-5 rounded-3xl p-6 text-center sm:p-7">
        {/* Title Badge */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#2B3A42] bg-[#FFD43B] px-3 py-0.5 text-xs font-black tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            2.5D 物理抛物线挑战
          </div>
          <h1 className="text-3xl font-black tracking-tight text-[#2B3A42] sm:text-4xl">
            黄金抛物线
          </h1>
          <p className="text-xs font-bold tracking-widest text-[#435763]">
            GOLDEN ARC · v3.0
          </p>
        </div>

        {/* Current Random Environment Card */}
        <div className="flex w-full flex-col gap-2 rounded-2xl border-2 border-[#2B3A42] bg-[#F4FAF7] p-3.5 text-left">
          <div className="flex items-center justify-between text-sm font-black">
            <span className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-full border border-[#2B3A42]"
                style={{ backgroundColor: planet.skyCss }}
              />
              {planet.name} ({planet.gravityG.toFixed(2)}g)
            </span>
            <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#435763] border border-[#2B3A42]/20">
              L{levelId} · {seed}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#435763]">
            <span className="inline-flex items-center gap-1">
              <Thermometer className="h-3.5 w-3.5" />
              {env.temperature}°C
            </span>
            <span className="inline-flex items-center gap-1">
              <Wind className="h-3.5 w-3.5" />
              {env.windSpeed >= 0 ? '→' : '←'} {Math.abs(env.windSpeed)}m/s
            </span>
            <span>角色年龄 {env.age}岁</span>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {isOldLegend ? (
              <span className="rounded-full border border-[#2B3A42] bg-[#FFE800] px-2.5 py-0.5 text-[11px] font-black">
                隐藏: 老骥伏枥
              </span>
            ) : env.traits.length > 0 ? (
              env.traits.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-[#2B3A42]/30 bg-white px-2.5 py-0.5 text-[11px] font-bold"
                  style={{ color: TRAIT_META[t].color }}
                >
                  {TRAIT_META[t].label}
                </span>
              ))
            ) : (
              <span className="rounded-full border border-[#2B3A42]/20 bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#20c997]">
                常规环境 · 轻松热身
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex w-full flex-col gap-2.5">
          <button
            id="btn-start-game"
            type="button"
            onClick={onStart}
            className="btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-black"
          >
            <Play className="h-5 w-5 fill-current" />
            开始挑战
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              id="btn-randomize-env"
              type="button"
              onClick={onRandomize}
              className="btn-secondary flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-black"
            >
              <Shuffle className="h-4 w-4" />
              换个星球/词条
            </button>
            <button
              id="btn-open-records"
              type="button"
              onClick={onOpenLeaderboard}
              className="btn-secondary flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-black"
            >
              <Trophy className="h-4 w-4" />
              榜单 {bestScore > 0 ? `(${bestScore})` : ''}
            </button>
          </div>
        </div>

        <p className="text-[11px] font-semibold text-[#435763]">
          左手 <kbd className="rounded border border-[#2B3A42]/40 bg-white px-1">WASD</kbd> / 摇杆走位 ·
          右手鼠标 / 仰角盘压枪微调
        </p>
      </div>
    </div>
  );
}
