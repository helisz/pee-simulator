import { useEffect } from 'react';
import { AlertTriangle, Check, Snowflake, Wind } from 'lucide-react';
import type { EnvSnapshot } from '../types/game';
import { PLANETS, TRAIT_META } from '../game/constants';
import { PaperPins } from './PaperPins';

interface LevelBriefingModalProps {
  levelId: number;
  seed: string;
  env: EnvSnapshot;
  onConfirm: () => void;
}

interface BriefingEffect {
  id: string;
  title: string;
  desc: string;
  color: string;
  kind: 'trait' | 'ice' | 'wind' | 'env';
}

export function LevelBriefingModal({
  levelId,
  seed,
  env,
  onConfirm,
}: LevelBriefingModalProps) {
  const planet = PLANETS[env.planet];
  const hasWood = env.traits.includes('MORNING_WOOD');
  const isElder = env.age >= 65;
  const isOldLegend = hasWood && isElder;

  const effects: BriefingEffect[] = [];

  if (isOldLegend) {
    effects.push({
      id: 'OLD_LEGEND',
      title: '老骥伏枥',
      desc: '高龄弯腰遇上晨勃高压，射程变短、角度上翘还会分叉',
      color: '#D9480F',
      kind: 'trait',
    });
  }

  for (const trait of env.traits) {
    if (isOldLegend && (trait === 'MORNING_WOOD' || trait === 'BIFURCATION')) {
      continue;
    }
    const meta = TRAIT_META[trait];
    effects.push({
      id: trait,
      title: meta.short,
      desc: meta.desc,
      color: meta.color,
      kind: 'trait',
    });
  }

  if (env.temperature <= 0) {
    effects.push({
      id: 'FREEZE',
      title: `极寒结冰 (${env.temperature}°C)`,
      desc: '尿到地上的液体会在几秒内结冰，踩到直接滑飞出局',
      color: '#1864AB',
      kind: 'ice',
    });
  } else if (isElder && !isOldLegend) {
    effects.push({
      id: 'ELDER',
      title: `高龄状态 (${env.age}岁)`,
      desc: '弯腰前倾导致初始射程较短，手部更容易轻微抖动',
      color: '#5C5F66',
      kind: 'env',
    });
  }

  if (planet.gravityG < 0.5) {
    effects.push({
      id: 'LOW_G',
      title: `低重力 (${planet.gravityG.toFixed(2)}g)`,
      desc: '水流飘得非常远，高压发射小心被反作用力推上天',
      color: '#3B5BDB',
      kind: 'env',
    });
  } else if (planet.gravityG > 1.8) {
    effects.push({
      id: 'HIGH_G',
      title: `超重压制 (${planet.gravityG.toFixed(2)}g)`,
      desc: '重力极强导致水柱迅速下坠，记得靠近并抬高仰角',
      color: '#C2255C',
      kind: 'env',
    });
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        onConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onConfirm]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3A42]/50 p-3 backdrop-blur-[2px]">
      <div className="paper-sheet modal-sheet-fit modal-landscape-grid w-full max-w-md p-5 sm:p-6">
        <PaperPins size="md" color="#FF5E3A" />

        {/* Left column on mobile landscape */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-2 inline-flex items-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFE800] px-2.5 py-0.5 text-[11px] font-black tracking-wider text-[#2B3A42]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#FF5E3A]" />
            关卡情报
          </div>

          <h2 className="modal-landscape-compact-title text-2xl font-black tracking-tight text-[#2B3A42] sm:text-3xl">
            L{levelId} · {planet.name}
          </h2>

          <p className="modal-landscape-hide-sub mt-1 text-xs font-bold text-[#435763]">
            {planet.gravityG.toFixed(2)}g · {env.temperature}°C ·{' '}
            {env.windSpeed >= 0 ? '→' : '←'} {Math.abs(env.windSpeed)}m/s ·{' '}
            {env.age}岁 · 种子 {seed}
          </p>

          <button
            id="btn-confirm-briefing"
            type="button"
            onClick={onConfirm}
            className="btn-primary mt-4 hidden w-full items-center justify-center gap-1.5 py-2.5 text-sm font-black sm:hidden [@media(orientation:landscape)_and_(max-height:540px)]:flex"
          >
            <Check className="h-4 w-4 stroke-[3]" />
            确定 · 开始准备
          </button>
        </div>

        {/* Right column on mobile landscape: list of negative effects */}
        <div className="mt-4 flex flex-col gap-2 [@media(orientation:landscape)_and_(max-height:540px)]:mt-0">
          <div className="text-[11px] font-black uppercase tracking-widest text-[#64748B]">
            本关负面效果 ({effects.length})
          </div>

          {effects.length === 0 ? (
            <div className="border-2 border-[#2B3A42] bg-[#D3F9D8] px-3 py-3 text-center text-xs font-black text-[#2B3A42]">
              本关无额外负面效果，安心瞄准即可！
            </div>
          ) : (
            <div className="flex max-h-52 flex-col gap-1.5 overflow-y-auto pr-0.5">
              {effects.map((eff) => (
                <div
                  key={eff.id}
                  className="modal-landscape-tight flex items-start gap-2 border-2 border-[#2B3A42] bg-[#FFFDF7] px-2.5 py-2 shadow-[2px_2px_0_rgba(43,58,66,0.16)]"
                >
                  <span
                    className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center border border-[#2B3A42] text-white"
                    style={{ backgroundColor: eff.color }}
                  >
                    {eff.kind === 'ice' ? (
                      <Snowflake className="h-3 w-3" />
                    ) : eff.kind === 'wind' ? (
                      <Wind className="h-3 w-3" />
                    ) : (
                      <AlertTriangle className="h-3 w-3" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 text-left">
                    <div
                      className="text-xs font-black leading-tight"
                      style={{ color: eff.color }}
                    >
                      {eff.title}
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold leading-snug text-[#435763]">
                      {eff.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            id="btn-confirm-briefing-main"
            type="button"
            onClick={onConfirm}
            className="btn-primary mt-2 flex w-full items-center justify-center gap-1.5 py-2.5 text-sm font-black [@media(orientation:landscape)_and_(max-height:540px)]:hidden"
          >
            <Check className="h-4 w-4 stroke-[3]" />
            确定 · 开始准备
          </button>
        </div>
      </div>
    </div>
  );
}
