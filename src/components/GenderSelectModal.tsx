import { ArrowLeft, Lock, Play } from 'lucide-react';
import { PaperPins } from './PaperPins';

interface GenderSelectModalProps {
  onSelectMale: () => void;
  onBack: () => void;
}

const BASE = import.meta.env.BASE_URL || '/';

export function GenderSelectModal({
  onSelectMale,
  onBack,
}: GenderSelectModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#E4F1EC] p-3">
      <div className="paper-sheet modal-sheet-fit flex w-full max-w-lg flex-col gap-3 p-4 sm:gap-4 sm:p-6">
        <PaperPins size="md" color="#FFD43B" />

        <div className="relative flex items-center justify-center">
          <button
            id="btn-gender-back"
            type="button"
            onClick={onBack}
            className="btn-secondary absolute left-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-black"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            上一步
          </button>
          <div className="text-center">
            <h2 className="modal-landscape-compact-title text-xl font-black tracking-tight text-[#2B3A42] sm:text-2xl">
              选择角色性别
            </h2>
          </div>
        </div>

        {/* Side-by-side Left (Male) & Right (Female - Coming Soon) */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Left: Male (Selectable) */}
          <button
            id="btn-select-male"
            type="button"
            onClick={onSelectMale}
            className="group flex flex-col items-center border-[2.5px] border-[#2B3A42] bg-[#FFFDF7] p-2.5 text-center shadow-[4px_4px_0_#2B3A42] transition hover:-translate-y-0.5 hover:bg-[#FFF9DB] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#2B3A42] sm:p-3.5"
          >
            <div className="relative aspect-[3/4] w-full max-h-44 overflow-hidden border-2 border-[#2B3A42] bg-[#FFFDF7] sm:max-h-56">
              <img
                src={`${BASE}assets/gender_male.jpg`}
                alt="男性角色"
                className="h-full w-full object-cover object-top transition duration-200 group-hover:scale-105"
              />
            </div>

            <div className="mt-2 flex w-full items-center justify-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFD43B] py-1.5 text-sm font-black text-[#2B3A42] sm:text-base">
              <Play className="h-3.5 w-3.5 fill-current" />
              男性
            </div>
          </button>

          {/* Right: Female (Locked / Coming Soon) */}
          <div
            id="card-select-female"
            aria-disabled="true"
            className="relative flex cursor-not-allowed flex-col items-center border-[2.5px] border-[#2B3A42]/55 bg-[#F4F1E6] p-2.5 text-center opacity-80 sm:p-3.5"
          >
            <div className="relative aspect-[3/4] w-full max-h-44 overflow-hidden border-2 border-[#2B3A42]/60 bg-[#FFFDF7] sm:max-h-56">
              <img
                src={`${BASE}assets/gender_female.jpg`}
                alt="女性角色（即将到来）"
                className="h-full w-full object-cover object-top grayscale-[45%] brightness-95"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-[#2B3A42]/25">
                <span className="inline-flex -rotate-6 items-center gap-1 border-2 border-[#2B3A42] bg-[#FFFDF7] px-2.5 py-1 text-xs font-black text-[#2B3A42] shadow-[3px_3px_0_#2B3A42]">
                  <Lock className="h-3.5 w-3.5 text-[#FF5E3A]" />
                  即将到来
                </span>
              </div>
            </div>

            <div className="mt-2 flex w-full items-center justify-center gap-1 border-2 border-[#2B3A42]/50 bg-[#E2E8F0] py-1.5 text-sm font-black text-[#64748B] sm:text-base">
              女性 · 即将到来
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
