import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Gauge,
  Info,
  Shuffle,
  Snowflake,
  Stethoscope,
  Thermometer,
  User,
  Wind,
  X,
} from 'lucide-react';
import type { DiseaseId, EnvSnapshot, PlanetId } from '../types/game';
import { PLANETS, TRAIT_META } from '../game/constants';
import { DISEASE_CATALOG } from '../game/diseases';
import { PaperPins } from './PaperPins';

interface LevelBriefingModalProps {
  levelId: number;
  seed: string;
  env: EnvSnapshot;
  onSelectDisease: (id: DiseaseId) => void;
  onRandomize?: () => void;
  onBack: () => void;
  onConfirm: () => void;
}

interface BriefingEffect {
  id: string;
  title: string;
  desc: string;
  color: string;
  kind: 'trait' | 'ice' | 'wind' | 'env' | 'disease';
  diseaseId?: DiseaseId;
}

const BASE = import.meta.env.BASE_URL || '/';

const PLANET_THUMBS: Record<PlanetId, string> = {
  Earth: `${BASE}assets/map_earth.jpg`,
  Mars: `${BASE}assets/map_mars.jpg`,
  Jupiter: `${BASE}assets/map_jupiter.jpg`,
  Moon: `${BASE}assets/map_earth.jpg`,
  Asteroid: `${BASE}assets/map_jupiter.jpg`,
};

export function LevelBriefingModal({
  levelId,
  seed,
  env,
  onSelectDisease,
  onRandomize,
  onBack,
  onConfirm,
}: LevelBriefingModalProps) {
  const [detailDiseaseId, setDetailDiseaseId] = useState<DiseaseId | null>(null);

  const planet = PLANETS[env.planet];
  const hasWood = env.traits.includes('MORNING_WOOD');
  const isElder = env.age >= 65;
  const isOldLegend = hasWood && isElder;

  const needsDiseasePick = env.diseaseChoices.length > 0;
  const canConfirm = !needsDiseasePick || env.selectedDisease !== null;

  const effects: BriefingEffect[] = [];

  if (isOldLegend) {
    effects.push({
      id: 'OLD_LEGEND',
      title: '老骥伏枥',
      desc: '高龄弯腰遇上陈伯高压，射程变短、角度上翘还会分叉',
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

  for (const dId of env.systemDiseases) {
    const dMeta = DISEASE_CATALOG[dId];
    effects.push({
      id: `sys-${dId}`,
      title: `系统随机 · ${dMeta.short}`,
      desc: dMeta.effectDesc,
      color: dMeta.color,
      kind: 'disease',
      diseaseId: dId,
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

  if (planet.gravityG > 1.8) {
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
      if (e.code === 'Escape' && detailDiseaseId) {
        e.preventDefault();
        e.stopPropagation();
        setDetailDiseaseId(null);
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        if (detailDiseaseId) {
          setDetailDiseaseId(null);
        } else if (canConfirm) {
          onConfirm();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onConfirm, canConfirm, detailDiseaseId]);

  const detailMeta = detailDiseaseId ? DISEASE_CATALOG[detailDiseaseId] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#E4F1EC] px-3 pb-8 pt-16 sm:items-center sm:p-6"
      style={{ touchAction: 'pan-y', overscrollBehavior: 'contain' }}
    >
      {/* Top-Left Screen Back Button (outside centered card) */}
      <button
        id="btn-briefing-back"
        type="button"
        onClick={onBack}
        className="btn-secondary fixed left-3 top-3 z-[60] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black sm:left-5 sm:top-5 sm:text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        上一步
      </button>

      <div
        className={`paper-sheet my-auto flex w-full flex-col gap-4 p-5 sm:p-6 ${
          needsDiseasePick ? 'max-w-xl' : 'max-w-md'
        }`}
      >
        <PaperPins size="md" color="#FF5E3A" />

        {/* Clean Top Badge */}
        <div className="flex items-center justify-between gap-3">
          <div className="text-base font-black tracking-tight text-[#2B3A42] sm:text-lg">
            挑战准备
          </div>
          <div className="inline-flex items-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFE800] px-3 py-1 text-xs font-black text-[#2B3A42]">
            LEVEL {levelId} · {seed}
          </div>
        </div>

        {/* Dedicated Row: Planet Map Illustration Banner */}
        <div className="relative overflow-hidden border-2 border-[#2B3A42] bg-[#C1E3D6]">
          <img
            src={PLANET_THUMBS[env.planet]}
            alt={planet.name}
            className="h-28 w-full object-cover sm:h-36 [@media(orientation:landscape)_and_(max-height:540px)]:h-24"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#2B3A42]/80 via-[#2B3A42]/35 to-transparent px-3 pb-2.5 pt-6">
            <span className="text-lg font-black tracking-tight text-white sm:text-xl">
              {planet.name}基地
            </span>
            {onRandomize && levelId === 1 && (
              <button
                id="btn-randomize-env"
                type="button"
                onClick={onRandomize}
                className="pointer-events-auto inline-flex items-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFFDF7] px-2.5 py-1 text-xs font-black text-[#2B3A42] hover:bg-[#FFD43B]"
              >
                <Shuffle className="h-3.5 w-3.5" />
                换个地图
              </button>
            )}
          </div>
        </div>

        {/* 4-Column Big Colored Icon-on-Top / Value-Below Stats Row */}
        <div className="grid grid-cols-4 gap-3 text-center">
          <div className="flex flex-col items-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFF4E6] py-2.5">
            <Gauge className="h-6 w-6 stroke-[2.5] text-[#E8590C] sm:h-7 sm:w-7" />
            <span className="text-xs font-black tabular-nums text-[#2B3A42] sm:text-sm">
              {planet.gravityG.toFixed(2)}g
            </span>
            <span className="text-xs font-bold text-[#64748B]">重力</span>
          </div>

          <div className="flex flex-col items-center gap-1.5 border-2 border-[#2B3A42] bg-[#E7F5FF] py-2.5">
            <Thermometer
              className={`h-6 w-6 stroke-[2.5] sm:h-7 sm:w-7 ${
                env.temperature <= 0 ? 'text-[#1864AB]' : 'text-[#F03E3E]'
              }`}
            />
            <span className="text-xs font-black tabular-nums text-[#2B3A42] sm:text-sm">
              {env.temperature}°C
            </span>
            <span className="text-xs font-bold text-[#64748B]">温度</span>
          </div>

          <div className="flex flex-col items-center gap-1.5 border-2 border-[#2B3A42] bg-[#E6FCF5] py-2.5">
            <Wind className="h-6 w-6 stroke-[2.5] text-[#0CA678] sm:h-7 sm:w-7" />
            <span className="text-xs font-black tabular-nums text-[#2B3A42] sm:text-sm">
              {env.windSpeed >= 0 ? '→' : '←'} {Math.abs(env.windSpeed)}m/s
            </span>
            <span className="text-xs font-bold text-[#64748B]">风速</span>
          </div>

          <div className="flex flex-col items-center gap-1.5 border-2 border-[#2B3A42] bg-[#F3F0FF] py-2.5">
            <User className="h-6 w-6 stroke-[2.5] text-[#7048E8] sm:h-7 sm:w-7" />
            <span className="text-xs font-black tabular-nums text-[#2B3A42] sm:text-sm">
              {env.age}岁
            </span>
            <span className="text-xs font-bold text-[#64748B]">年龄</span>
          </div>
        </div>

        {/* System Random Effects & L2+ Disease 3-Pick-1 */}
        <div
          className={`grid gap-3 ${
            needsDiseasePick ? 'sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          <div className="flex flex-col gap-2">
            <div className="text-xs font-black tracking-wide text-[#64748B]">
              额外系统与负面 ({effects.length})
            </div>

            {effects.length === 0 ? (
              <div className="border-2 border-[#2B3A42] bg-[#D3F9D8] px-3 py-3 text-center text-xs font-black text-[#2B3A42]">
                无额外负面效果，轻松热身！
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {effects.map((eff) => (
                  <div
                    key={eff.id}
                    className="flex items-start gap-2.5 border-2 border-[#2B3A42] bg-[#FFFDF7] p-2.5 shadow-[2px_2px_0_rgba(43,58,66,0.16)]"
                  >
                    <span
                      className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center border border-[#2B3A42] text-white"
                      style={{ backgroundColor: eff.color }}
                    >
                      {eff.kind === 'ice' ? (
                        <Snowflake className="h-3.5 w-3.5" />
                      ) : eff.kind === 'wind' ? (
                        <Wind className="h-3.5 w-3.5" />
                      ) : eff.kind === 'disease' ? (
                        <Stethoscope className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-xs font-black leading-tight"
                          style={{ color: eff.color }}
                        >
                          {eff.title}
                        </span>
                        {eff.diseaseId && (
                          <button
                            type="button"
                            onClick={() => setDetailDiseaseId(eff.diseaseId!)}
                            className="inline-flex shrink-0 items-center gap-1 border border-[#2B3A42] bg-[#F4F1E6] px-2 py-0.5 text-xs font-black text-[#2B3A42] hover:bg-[#FFD43B]"
                          >
                            <Info className="h-3 w-3" />
                            查看细节
                          </button>
                        )}
                      </div>
                      <div className="text-xs font-semibold leading-snug text-[#435763]">
                        {eff.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {needsDiseasePick && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-black text-[#C92A2A]">
                  <Stethoscope className="h-4 w-4" />
                  负面三选一（必选）
                </span>
                <span className="text-xs font-bold text-[#64748B]">
                  {env.selectedDisease ? '已选 ✓' : '点卡片选'}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {env.diseaseChoices.map((dId, idx) => {
                  const meta = DISEASE_CATALOG[dId];
                  const isSelected = env.selectedDisease === dId;
                  return (
                    <div
                      key={dId}
                      id={`disease-choice-${idx}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectDisease(dId)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectDisease(dId);
                        }
                      }}
                      className={`flex cursor-pointer flex-col gap-1.5 border-2 p-2.5 text-left transition ${
                        isSelected
                          ? 'border-[#2B3A42] bg-[#FFF3BF] shadow-[2px_2px_0_#2B3A42]'
                          : 'border-[#2B3A42]/65 bg-[#FFFDF7] hover:border-[#2B3A42] hover:bg-[#F4F1E6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center border border-[#2B3A42] text-xs font-black ${
                              isSelected
                                ? 'bg-[#2B3A42] text-[#FFE800]'
                                : 'bg-white text-[#2B3A42]'
                            }`}
                          >
                            {isSelected ? '✓' : idx + 1}
                          </span>
                          <span
                            className="text-xs font-black leading-tight"
                            style={{ color: meta.color }}
                          >
                            {meta.short}
                          </span>
                        </div>

                        <button
                          id={`btn-disease-detail-${idx}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailDiseaseId(dId);
                          }}
                          className="inline-flex shrink-0 items-center gap-1 border border-[#2B3A42] bg-[#FFFDF7] px-2 py-0.5 text-xs font-black text-[#2B3A42] hover:bg-[#FFD43B]"
                        >
                          <Info className="h-3 w-3" />
                          查看细节
                        </button>
                      </div>

                      <div className="pl-6 text-xs font-semibold leading-snug text-[#435763]">
                        {meta.effectDesc}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <button
          id="btn-confirm-briefing-main"
          type="button"
          disabled={!canConfirm}
          onClick={onConfirm}
          className={`btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-black sm:text-base ${
            !canConfirm ? 'cursor-not-allowed opacity-50' : ''
          }`}
        >
          <Check className="h-4 w-4 stroke-[3]" />
          {canConfirm ? '确定 · 开始准备' : '请先选择 1 项负面效果'}
        </button>
      </div>

      {/* Disease Health Education Detail Sub-Modal */}
      {detailMeta && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2B3A42]/60 p-4"
          onClick={() => setDetailDiseaseId(null)}
        >
          <div
            className="paper-sheet modal-sheet-fit relative flex w-full max-w-md flex-col gap-4 p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <PaperPins size="sm" color={detailMeta.color} />

            <div className="flex items-start justify-between gap-3 border-b-2 border-[#2B3A42] pb-3">
              <div className="flex flex-col gap-1">
                <div className="inline-flex items-center gap-1 text-xs font-black tracking-wide text-[#64748B]">
                  <Stethoscope className="h-3.5 w-3.5" />
                  健康科普详情
                </div>
                <h3
                  className="text-base font-black sm:text-lg"
                  style={{ color: detailMeta.color }}
                >
                  {detailMeta.name}
                </h3>
              </div>
              <button
                id="btn-close-disease-detail"
                type="button"
                onClick={() => setDetailDiseaseId(null)}
                aria-label="关闭详情"
                className="border-2 border-[#2B3A42] bg-[#F4F1E6] p-1.5 hover:bg-[#FFD43B]"
              >
                <X className="h-4 w-4 text-[#2B3A42]" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-left text-xs">
              <div className="flex flex-col gap-1 border-2 border-[#2B3A42] bg-[#FFF9DB] p-3">
                <div className="font-black text-[#2B3A42]">🎮 游戏内负面特效</div>
                <p className="font-semibold leading-relaxed text-[#435763]">
                  {detailMeta.effectDesc}
                </p>
              </div>

              <div className="flex flex-col gap-1 border-2 border-[#2B3A42] bg-[#FFFDF7] p-3">
                <div className="font-black text-[#C92A2A]">🩺 典型特征</div>
                <p className="font-semibold leading-relaxed text-[#2B3A42]">
                  {detailMeta.symptoms}
                </p>
              </div>

              <div className="flex flex-col gap-1 border-2 border-[#2B3A42] bg-[#E6FCF5] p-3">
                <div className="font-black text-[#087F5B]">💊 建议治疗方式</div>
                <p className="font-semibold leading-relaxed text-[#2B3A42]">
                  {detailMeta.treatment}
                </p>
              </div>

              <p className="text-xs font-semibold leading-snug text-[#64748B]">
                * 以上内容仅供健康科普参考，如有排尿异常或身体不适，请及时前往正规医院泌尿外科就诊。
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDetailDiseaseId(null)}
              className="btn-secondary w-full py-2.5 text-xs font-black sm:text-sm"
            >
              知道了
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
