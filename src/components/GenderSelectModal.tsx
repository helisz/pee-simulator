import { ArrowLeft, Play } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#E4F1EC] p-4">
      {/* Top-Left Screen Back Button (outside centered card) */}
      <button
        id="btn-gender-back"
        type="button"
        onClick={onBack}
        className="btn-secondary fixed left-3 top-3 z-[60] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black sm:left-5 sm:top-5 sm:text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        上一步
      </button>

      <div className="paper-sheet modal-sheet-fit flex w-full max-w-lg flex-col gap-4 p-5 sm:p-6">
        <PaperPins size="md" color="#FFD43B" />

        <div className="text-center">
          <h2 className="modal-landscape-compact-title text-xl font-black tracking-tight text-[#2B3A42] sm:text-2xl">
            选择角色性别
          </h2>
        </div>

        {/* Side-by-side Left (Male) & Right (Female - Coming Soon) */}
        <div className="grid grid-cols-2 gap-4">
          {/* Left: Male (Selectable) */}
          <button
            id="btn-select-male"
            type="button"
            onClick={onSelectMale}
            className="group flex flex-col items-center gap-3 border-[2.5px] border-[#2B3A42] bg-[#FFFDF7] p-3 text-center shadow-[4px_4px_0_#2B3A42] transition hover:-translate-y-0.5 hover:bg-[#FFF9DB] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#2B3A42] sm:p-4"
          >
            <div className="relative aspect-[3/4] w-full max-h-48 overflow-hidden border-2 border-[#2B3A42] bg-[#FFFDF7] sm:max-h-56">
              <img
                src={`${BASE}assets/gender_male.jpg`}
                alt="男性角色"
                className="h-full w-full object-cover object-top transition duration-200 group-hover:scale-105"
              />
            </div>

            <div className="flex w-full items-center justify-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFD43B] py-2 text-sm font-black text-[#2B3A42] sm:text-base">
              <Play className="h-4 w-4 fill-current" />
              男性
            </div>
          </button>

          {/* Right: Female (Full color clean portrait, NO face icon overlay, gray Coming Soon button below) */}
          <div
            id="card-select-female"
            aria-disabled="true"
            className="relative flex cursor-not-allowed flex-col items-center gap-3 border-[2.5px] border-[#2B3A42]/65 bg-[#F4F1E6] p-3 text-center sm:p-4"
          >
            <div className="relative aspect-[3/4] w-full max-h-48 overflow-hidden border-2 border-[#2B3A42]/65 bg-[#FFFDF7] sm:max-h-56">
              <img
                src={`${BASE}assets/gender_female.jpg`}
                alt="女性角色（即将到来）"
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="flex w-full items-center justify-center gap-1.5 border-2 border-[#2B3A42]/50 bg-[#E2E8F0] py-2 text-xs font-black text-[#64748B] sm:text-sm">
              女性 · 即将到来
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
