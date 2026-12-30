import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Copy,
  Crosshair,
  Droplet,
  Image as ImageIcon,
  Layers,
  List,
  RotateCw,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import {
  HV_BUSHING_CATEGORIES,
  HV_BUSHING_PARTS_DATA,
  LV_BUSHING_1000_CATEGORIES,
  LV_BUSHING_1000_PARTS_DATA,
  LV_BUSHING_630_CATEGORIES,
  LV_BUSHING_630_PARTS_DATA,
  LV_BUSHING_CATEGORIES,
  LV_BUSHING_PARTS_DATA,
  PARTS_CATEGORIES,
  PARTS_DATA,
  SINGLE_PHASE_CATEGORIES,
  SINGLE_PHASE_PARTS_DATA,
  type TransformerType,
} from './data/parts';
import {
  createTransformerScene,
  type TransformerSceneController,
} from './three/createTransformerScene';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<TransformerSceneController | null>(null);

  const [modelType, setModelType] = useState<TransformerType>('three_phase');
  const [isCutaway, setIsCutaway] = useState(false);
  const [showOil, setShowOil] = useState(true);
  const [explodeFactor, setExplodeFactor] = useState(1);
  const [highlightGaskets, setHighlightGaskets] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [activePartId, setActivePartId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isPartsOpen, setIsPartsOpen] = useState(false);
  const [isRefModalOpen, setIsRefModalOpen] = useState(false);
  const [refImgError, setRefImgError] = useState(false);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [contextLost, setContextLost] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const isLvBushingMode =
    modelType === 'lv_bushing' ||
    modelType === 'lv_bushing_630' ||
    modelType === 'lv_bushing_1000';
  const isBushingMode = modelType === 'hv_bushing' || isLvBushingMode;

  const currentParts =
    modelType === 'three_phase'
      ? PARTS_DATA
      : modelType === 'single_phase'
        ? SINGLE_PHASE_PARTS_DATA
        : modelType === 'hv_bushing'
          ? HV_BUSHING_PARTS_DATA
          : modelType === 'lv_bushing'
            ? LV_BUSHING_PARTS_DATA
            : modelType === 'lv_bushing_630'
              ? LV_BUSHING_630_PARTS_DATA
              : LV_BUSHING_1000_PARTS_DATA;
  const currentCategories =
    modelType === 'three_phase'
      ? PARTS_CATEGORIES
      : modelType === 'single_phase'
        ? SINGLE_PHASE_CATEGORIES
        : modelType === 'hv_bushing'
          ? HV_BUSHING_CATEGORIES
          : modelType === 'lv_bushing'
            ? LV_BUSHING_CATEGORIES
            : modelType === 'lv_bushing_630'
              ? LV_BUSHING_630_CATEGORIES
              : LV_BUSHING_1000_CATEGORIES;

  const handleCopyCode = useCallback((code: string) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch {
      // Clipboard may be restricted in some iframes
    }
    setCopiedCode(code);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedCode(null);
      copyTimerRef.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleSwitchModel = useCallback(
    (nextType: TransformerType) => {
      if (nextType === modelType) return;
      setModelType(nextType);
      setActivePartId(null);
      setSelectedCategory('all');
      setIsCutaway(false);
      setIsRefModalOpen(false);
      setRefImgError(false);
      if (
        nextType === 'hv_bushing' ||
        nextType === 'lv_bushing' ||
        nextType === 'lv_bushing_630' ||
        nextType === 'lv_bushing_1000'
      ) {
        setExplodeFactor(1);
      }
      controllerRef.current?.setModelType(nextType);
    },
    [modelType]
  );

  const handleSelectPart = useCallback((partId: string) => {
    setActivePartId(partId);
    controllerRef.current?.focusPart(partId);
  }, []);

  const handleCloseInfo = useCallback(() => {
    setActivePartId(null);
    controllerRef.current?.setActivePart(null);
  }, []);

  const handleResetView = useCallback(() => {
    setActivePartId(null);
    controllerRef.current?.resetView();
  }, []);

  // Initialize Three.js scene once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const controller = createTransformerScene(mount, {
      onSelectPart: (partId) => {
        setActivePartId(partId);
        controller.focusPart(partId);
      },
      onAutoRotateChanged: (active) => {
        setAutoRotate(active);
      },
      onWebGLContextLost: () => {
        setContextLost(true);
      },
      onWebGLContextRestored: () => {
        setContextLost(false);
      },
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Sync interactive controls with scene controller
  useEffect(() => {
    controllerRef.current?.setCutaway(isCutaway);
  }, [isCutaway]);

  useEffect(() => {
    controllerRef.current?.setShowOil(showOil);
  }, [showOil]);

  useEffect(() => {
    controllerRef.current?.setHighlightGaskets(highlightGaskets);
  }, [highlightGaskets]);

  useEffect(() => {
    controllerRef.current?.setExplodeFactor(explodeFactor);
  }, [explodeFactor]);

  useEffect(() => {
    controllerRef.current?.setShowLabels(showLabels);
  }, [showLabels]);

  useEffect(() => {
    controllerRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  // Keyboard shortcuts: H toggles dock, Escape closes active info card / drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setIsDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (isRefModalOpen) {
          setIsRefModalOpen(false);
        } else if (activePartId) {
          handleCloseInfo();
        } else if (isPartsOpen) {
          setIsPartsOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePartId, isPartsOpen, isRefModalOpen, handleCloseInfo]);

  const activePart = useMemo(
    () => currentParts.find((p) => p.id === activePartId) ?? null,
    [currentParts, activePartId]
  );

  const filteredParts = useMemo(() => {
    if (selectedCategory === 'all') return currentParts;
    return currentParts.filter((p) => p.categoryKey === selectedCategory);
  }, [currentParts, selectedCategory]);

  const stepPart = useCallback(
    (direction: -1 | 1) => {
      const idx = activePart ? currentParts.findIndex((p) => p.id === activePart.id) : -1;
      const nextIdx =
        idx === -1 ? 0 : (idx + direction + currentParts.length) % currentParts.length;
      const nextPart = currentParts[nextIdx];
      handleSelectPart(nextPart.id);
    },
    [activePart, currentParts, handleSelectPart]
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-100 text-slate-800">
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0 w-full h-full" />

      {/* 3D HTML Overlay Labels */}
      <div
        className="fixed inset-0 z-10 pointer-events-none overflow-hidden"
        aria-hidden={!showLabels}
      >
        {currentParts.map((part) => (
          <button
            key={part.id}
            type="button"
            ref={(el) => controllerRef.current?.registerLabelElement(part.id, el)}
            onClick={(e) => {
              e.stopPropagation();
              handleSelectPart(part.id);
            }}
            className="label-3d"
            title={`${part.th} (${part.en})`}
          >
            <span className="label-3d-index">
              {String(part.index).padStart(2, '0')}
            </span>
            <span>{part.th}</span>
          </button>
        ))}
      </div>

      {/* Top-Left Title Lockup & Model Switcher */}
      <header className="fixed top-4 left-4 z-30 flex flex-wrap items-center gap-3 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-md border border-slate-200/90 max-w-[calc(100vw-2rem)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
              หม้อแปลงไฟฟ้า 3 มิติ
            </h1>
            <p className="text-[11px] text-slate-500 leading-snug truncate">
              {modelType === 'three_phase'
                ? 'แบบ 3 เฟส (250 kVA)'
                : modelType === 'single_phase'
                  ? 'แบบ 1 เฟส (PEA 30 kVA)'
                  : modelType === 'hv_bushing'
                    ? 'ชุดบุชชิ่งแรงสูง (แยกชิ้น)'
                    : modelType === 'lv_bushing'
                      ? 'ชุดบุชชิ่งแรงต่ำ 250 A (50–160 kVA)'
                      : modelType === 'lv_bushing_630'
                        ? 'ชุดบุชชิ่งแรงต่ำ 630 A (250–315 kVA)'
                        : 'ชุดยางบุชชิ่งแรงต่ำ 1000 A (500 kVA+)'}{' '}
              · ลากหมุน · ซูม
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="เลือกชนิดหม้อแปลง"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={modelType === 'three_phase'}
            onClick={() => handleSwitchModel('three_phase')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              modelType === 'three_phase'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            3 เฟส
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modelType === 'single_phase'}
            onClick={() => handleSwitchModel('single_phase')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              modelType === 'single_phase'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1 เฟส
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modelType === 'hv_bushing'}
            onClick={() => handleSwitchModel('hv_bushing')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              modelType === 'hv_bushing'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            บุชชิ่งแรงสูง
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isLvBushingMode}
            onClick={() => handleSwitchModel(isLvBushingMode ? modelType : 'lv_bushing')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isLvBushingMode
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            บุชชิ่งแรงต่ำ
          </button>
        </div>
      </header>

      {/* Slide-Over Parts Directory Drawer */}
      {isPartsOpen && (
        <aside
          aria-label="รายการส่วนประกอบหม้อแปลง"
          className="fixed top-20 right-4 bottom-24 z-30 w-[min(19rem,calc(100vw-2rem))] flex flex-col rounded-2xl bg-white/95 shadow-xl border border-slate-200 overflow-hidden"
        >
          <div className="px-4 pt-3.5 pb-2.5 border-b border-slate-200/80 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">
                {modelType === 'three_phase'
                  ? 'ส่วนประกอบหม้อแปลง 3 เฟส'
                  : modelType === 'single_phase'
                    ? 'ส่วนประกอบหม้อแปลง 1 เฟส'
                    : modelType === 'hv_bushing'
                      ? 'ชุดประกอบบุชชิ่งแรงสูง'
                      : modelType === 'lv_bushing'
                        ? 'ชุดบุชชิ่งแรงต่ำ 250 A'
                        : modelType === 'lv_bushing_630'
                          ? 'ชุดบุชชิ่งแรงต่ำ 630 A'
                          : 'ชุดยางบุชชิ่งแรงต่ำ 1000 A'}
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {currentParts.length} ชิ้น · คลิกเพื่อโฟกัส
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsPartsOpen(false)}
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              aria-label="ปิดรายการส่วนประกอบ"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Category Filter Bar */}
          <div className="px-3 py-2 border-b border-slate-100 flex flex-wrap gap-1">
            {currentCategories.map((cat) => {
              const active = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    active
                      ? 'bg-sky-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Scrollable Parts List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scroll">
            {filteredParts.map((part) => {
              const isAct = activePartId === part.id;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => {
                    handleSelectPart(part.id);
                    if (window.innerWidth < 768) {
                      setIsPartsOpen(false);
                    }
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl transition-colors flex items-center justify-between gap-2 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    isAct
                      ? 'bg-sky-50 border-sky-300 text-sky-900'
                      : 'bg-transparent border-transparent hover:bg-slate-100/90 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`text-xs font-semibold tabular-nums w-5 shrink-0 ${
                        isAct ? 'text-sky-700' : 'text-slate-400'
                      }`}
                    >
                      {String(part.index).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-snug truncate">
                        {part.th}
                      </div>
                      <div className="text-[11px] text-slate-500 leading-tight truncate">
                        {part.partCode ? `${part.partCode} · ${part.en}` : part.en}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isAct ? 'text-sky-600' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Selected Part Info Card (Bottom-Left above Dock) */}
      {activePart && (
        <section
          aria-live="polite"
          className="fixed bottom-24 left-4 z-30 w-[calc(100vw-2rem)] sm:w-88 rounded-2xl bg-white/95 shadow-xl border border-slate-200 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-sky-700 font-medium">
                <span className="tabular-nums">
                  {String(activePart.index).padStart(2, '0')}/{currentParts.length}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="truncate">{activePart.category}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 leading-tight mt-1">
                {activePart.th}
              </h3>
              <p className="text-xs text-slate-500 font-medium">{activePart.en}</p>
            </div>
            <button
              type="button"
              onClick={handleCloseInfo}
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              aria-label="ปิดคำอธิบาย"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-3">
            {activePart.desc}
          </p>

          {(activePart.partCode || activePart.spec) && (
            <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200/90 px-3 py-2 space-y-1">
              {activePart.partCode && (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 block leading-none">
                      รหัสพัสดุ
                    </span>
                    <span className="text-xs font-semibold font-mono text-slate-900 tabular-nums">
                      {activePart.partCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(activePart.partCode!)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    {copiedCode === activePart.partCode ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>คัดลอก</span>
                      </>
                    )}
                  </button>
                </div>
              )}
              {activePart.spec && (
                <p className="text-[11px] text-slate-600 leading-snug pt-0.5">
                  ขนาด/สเปก: {activePart.spec}
                </p>
              )}
            </div>
          )}

          {(activePart.id === 'tp_hv_bushing' ||
            activePart.id === 'sp_hv_bushing' ||
            activePart.id === 'tp_hv_terminal' ||
            activePart.id === 'sp_hv_terminal') && (
            <button
              type="button"
              onClick={() => handleSwitchModel('hv_bushing')}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>ดูแยกชิ้นบุชชิ่ง + คอนเนคเตอร์แรงสูง</span>
            </button>
          )}

          {(activePart.id === 'tp_lv_bushing' ||
            activePart.id === 'tp_lv_terminal') && (
            <button
              type="button"
              onClick={() => handleSwitchModel('lv_bushing_630')}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>ดูแยกชิ้นบุชชิ่งแรงต่ำ 630 A (250–315 kVA)</span>
            </button>
          )}

          {(activePart.id === 'sp_lv_bushing' ||
            activePart.id === 'sp_lv_terminal') && (
            <button
              type="button"
              onClick={() => handleSwitchModel('lv_bushing')}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>ดูแยกชิ้นบุชชิ่งแรงต่ำ 250 A (50–160 kVA)</span>
            </button>
          )}

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => stepPart(-1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>ก่อนหน้า</span>
            </button>
            <button
              type="button"
              onClick={() => stepPart(1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-sky-700 hover:bg-sky-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <span>ชิ้นถัดไป</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center transition-transform duration-200 max-w-[96vw] ${
          isDockCollapsed ? 'translate-y-[calc(100%-2.1rem)]' : 'translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsDockCollapsed((prev) => !prev)}
          className="mb-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-t-xl rounded-b-lg bg-white/95 border border-slate-200 shadow-sm text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          title="ซ่อนหรือแสดงแถบควบคุม (ปุ่ม H)"
        >
          {isDockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>แสดงแถบควบคุม</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>ซ่อนแถบ</span>
            </>
          )}
        </button>

        <nav
          aria-label="แถบควบคุมแบบจำลอง"
          className="flex flex-wrap justify-center items-center gap-1.5 sm:gap-2 rounded-2xl bg-white/95 p-2 shadow-xl border border-slate-200/90"
        >
          {isBushingMode ? (
            <>
              {isLvBushingMode && (
                <div
                  role="tablist"
                  aria-label="เลือกขนาดบุชชิ่งแรงต่ำ"
                  className="flex items-center gap-0.5 rounded-xl bg-slate-100 p-1 border border-slate-200 shrink-0"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modelType === 'lv_bushing'}
                    onClick={() => handleSwitchModel('lv_bushing')}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      modelType === 'lv_bushing'
                        ? 'bg-sky-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    250A (50–160)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modelType === 'lv_bushing_630'}
                    onClick={() => handleSwitchModel('lv_bushing_630')}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      modelType === 'lv_bushing_630'
                        ? 'bg-sky-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    630A (250–315)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modelType === 'lv_bushing_1000'}
                    onClick={() => handleSwitchModel('lv_bushing_1000')}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      modelType === 'lv_bushing_1000'
                        ? 'bg-sky-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1000A (500+)
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setExplodeFactor((v) => (v > 0.5 ? 0 : 1))}
                aria-pressed={explodeFactor > 0.5}
                className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  explodeFactor > 0.5
                    ? 'bg-sky-700 text-white hover:bg-sky-800'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>{explodeFactor > 0.5 ? 'ประกอบเข้าด้วยกัน' : 'แยกชิ้นส่วน'}</span>
              </button>

              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 shrink-0">
                <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
                  ระยะแยก
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={explodeFactor}
                  onChange={(e) => setExplodeFactor(Number(e.target.value))}
                  aria-label="ปรับระยะแยกชิ้นบุชชิ่ง"
                  className="w-20 sm:w-24 accent-sky-700 cursor-pointer"
                />
                <span className="text-[11px] font-semibold text-slate-700 tabular-nums w-8 text-right">
                  {Math.round(explodeFactor * 100)}%
                </span>
              </div>

              <button
                type="button"
                onClick={() => setHighlightGaskets((v) => !v)}
                aria-pressed={highlightGaskets}
                title="เน้นลูกยางและแหวนยางกันรั่ว"
                className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  highlightGaskets
                    ? 'bg-orange-600 text-white hover:bg-orange-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <CircleDot className="w-3.5 h-3.5 shrink-0" />
                <span>เน้นยางกันรั่ว</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIsCutaway((v) => !v)}
                aria-pressed={isCutaway}
                className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isCutaway
                    ? 'bg-sky-700 text-white hover:bg-sky-800'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <Box className="w-3.5 h-3.5 shrink-0" />
                <span>โหมดผ่าตัดขวาง</span>
              </button>

              <button
                type="button"
                onClick={() => setShowOil((v) => !v)}
                aria-pressed={showOil}
                className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  showOil
                    ? 'bg-amber-500 text-white hover:bg-amber-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <Droplet className="w-3.5 h-3.5 shrink-0" />
                <span>น้ำมัน</span>
              </button>

              <button
                type="button"
                onClick={() => setHighlightGaskets((v) => !v)}
                aria-pressed={highlightGaskets}
                title="เน้นตำแหน่งปะเก็นยางกันรั่วทุกจุด"
                className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  highlightGaskets
                    ? 'bg-orange-600 text-white hover:bg-orange-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <CircleDot className="w-3.5 h-3.5 shrink-0" />
                <span>เน้นปะเก็นยาง</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            aria-pressed={showLabels}
            className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 ${
              showLabels
                ? 'bg-slate-800 text-white hover:bg-slate-900'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Tag className="w-3.5 h-3.5 shrink-0" />
            <span>ป้ายชื่อ</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-pressed={autoRotate}
            className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              autoRotate
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5 shrink-0" />
            <span>หมุนอัตโนมัติ</span>
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            title="รีเซ็ตมุมมอง"
          >
            <Crosshair className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">รีเซ็ตมุมมอง</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRefImgError(false);
              setIsRefModalOpen((v) => !v);
            }}
            aria-expanded={isRefModalOpen}
            className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isRefModalOpen
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{isBushingMode ? 'รูปจริง/รหัส' : 'รูปอ้างอิง'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPartsOpen((v) => !v)}
            aria-expanded={isPartsOpen}
            className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isPartsOpen
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200'
            }`}
          >
            <List className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">ส่วนประกอบ ({currentParts.length})</span>
          </button>
        </nav>
      </div>

      {/* Reference Image & Parts Table Modal */}
      {isRefModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            modelType === 'three_phase'
              ? 'รูปอ้างอิงและตารางส่วนประกอบหม้อแปลง 3 เฟส'
              : modelType === 'single_phase'
                ? 'รูปอ้างอิงและตารางส่วนประกอบหม้อแปลง 1 เฟส'
                : modelType === 'hv_bushing'
                  ? 'รูปจริงและรหัสพัสดุชุดประกอบบุชชิ่งแรงสูง'
                  : modelType === 'lv_bushing'
                    ? 'รูปจริงและรหัสพัสดุชุดประกอบบุชชิ่งแรงต่ำ 250 A'
                    : modelType === 'lv_bushing_630'
                      ? 'รูปจริงและรหัสพัสดุชุดประกอบบุชชิ่งแรงต่ำ 630 A'
                      : 'รูปจริงและรหัสพัสดุชุดยางบุชชิ่งแรงต่ำ 1000 A (500 kVA+)'
          }
          onClick={() => setIsRefModalOpen(false)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                  {modelType === 'three_phase'
                    ? 'รูปอ้างอิงส่วนประกอบหม้อแปลงไฟฟ้า 3 เฟส (250 kVA)'
                    : modelType === 'single_phase'
                      ? 'รูปอ้างอิงส่วนประกอบหม้อแปลงไฟฟ้า 1 เฟส (PEA 30 kVA)'
                      : modelType === 'hv_bushing'
                        ? 'รูปจริงและรหัสพัสดุ ชุดประกอบบุชชิ่งแรงสูง'
                        : modelType === 'lv_bushing'
                          ? 'รูปจริงและรหัสพัสดุ ชุดบุชชิ่งแรงต่ำ 250 A (50–160 kVA)'
                          : modelType === 'lv_bushing_630'
                            ? 'รูปจริงและรหัสพัสดุ ชุดบุชชิ่งแรงต่ำ 630 A (250–315 kVA)'
                            : 'รูปจริงและรหัสพัสดุ ชุดยางบุชชิ่งแรงต่ำ 1000 A (500 kVA+)'}
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                  คลิกที่รายการด้านล่างเพื่อปิดหน้าต่างและโฟกัสส่วนประกอบในโมเดล 3 มิติ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRefModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                aria-label="ปิดรูปอ้างอิง"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scroll">
              {modelType === 'lv_bushing_1000' ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3 flex flex-col items-center justify-center gap-1.5">
                  {refImgError ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      ไม่สามารถโหลดรูปภาพอ้างอิงได้
                    </div>
                  ) : (
                    <img
                      src="/assets/aistudio/image_acb37f17.png"
                      alt="รูปจริงลูกยางแรงต่ำ J 1000 A แหวนยาง M 1000 A และแหวนยาง N 1000 A ขนาด 7.5 ซม. สำหรับแกน 32 มม."
                      referrerPolicy="no-referrer"
                      onError={() => setRefImgError(true)}
                      className="w-full h-auto max-h-[46vh] object-contain rounded-lg"
                    />
                  )}
                  <span className="text-[11px] font-medium text-slate-600">
                    ชุดลูกยางและแหวนยางแรงต่ำ 1000 A สำหรับแกน 32 มม. (500 kVA ขึ้นไป)
                  </span>
                </div>
              ) : isBushingMode ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3 flex flex-col items-center justify-center gap-1.5">
                    {refImgError ? (
                      <div className="py-10 text-center text-xs text-slate-500">
                        ไม่สามารถโหลดรูปภาพอ้างอิงได้
                      </div>
                    ) : (
                      <img
                        src={
                          modelType === 'hv_bushing'
                            ? '/assets/aistudio/image_98598cb3.png'
                            : modelType === 'lv_bushing'
                              ? '/assets/aistudio/image_4f6a569a.png'
                              : '/assets/aistudio/image_d29e9cc3.png'
                        }
                        alt={
                          modelType === 'hv_bushing'
                            ? 'รูปแยกส่วนประกอบบุชชิ่งแรงสูง ลูกยางแรงสูง และแหวนยางแรงสูงขนาด 10.5 ซม.'
                            : modelType === 'lv_bushing'
                              ? 'รูปแยกส่วนประกอบบุชชิ่งแรงต่ำ 250 A แกน 12 มม. ลูกยาง J แหวนยาง M และแหวนยาง N ขนาด 5 ซม.'
                              : 'รูปแยกส่วนประกอบบุชชิ่งแรงต่ำ 630 A แกน 25 มม. ลูกยาง J แหวนยาง m และแหวนยาง N ขนาด 7 ซม.'
                        }
                        referrerPolicy="no-referrer"
                        onError={() => setRefImgError(true)}
                        className="w-full h-auto max-h-[38vh] object-contain rounded-lg"
                      />
                    )}
                    <span className="text-[11px] font-medium text-slate-600">
                      {modelType === 'hv_bushing'
                        ? 'ชุดบุชชิ่ง ลูกยาง และแหวนยางแรงสูง'
                        : modelType === 'lv_bushing'
                          ? 'ชุดบุชชิ่งแรงต่ำ 250 A ลูกยาง J และแหวนยาง M/N'
                          : 'ชุดบุชชิ่งแรงต่ำ 630 A ลูกยาง J และแหวนยาง m/N'}
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3 flex flex-col items-center justify-center gap-1.5">
                    {refImgError ? (
                      <div className="py-10 text-center text-xs text-slate-500">
                        ไม่สามารถโหลดรูปภาพอ้างอิงได้
                      </div>
                    ) : (
                      <img
                        src="/assets/aistudio/image_1fb7cff2.png"
                        alt="รูปจริงคอนเนคเตอร์แรงสูง (1P/3P) และคอนเนคเตอร์แรงต่ำ (250A/630A) พร้อมรหัสพัสดุ"
                        referrerPolicy="no-referrer"
                        onError={() => setRefImgError(true)}
                        className="w-full h-auto max-h-[38vh] object-contain rounded-lg"
                      />
                    )}
                    <span className="text-[11px] font-medium text-slate-600">
                      {modelType === 'hv_bushing'
                        ? 'คอนเนคเตอร์แรงสูง (2-11-007-001-0 / 002-0)'
                        : modelType === 'lv_bushing'
                          ? 'คอนเนคเตอร์แรงต่ำ 250 A (2-11-007-003-0)'
                          : 'คอนเนคเตอร์แรงต่ำ 630 A (2-11-007-004-0)'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3 flex items-center justify-center">
                  {refImgError ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      ไม่สามารถโหลดรูปภาพอ้างอิงได้
                    </div>
                  ) : (
                    <img
                      src={
                        modelType === 'three_phase'
                          ? '/assets/aistudio/image_aa6eeb21.png'
                          : '/assets/aistudio/image_80430fcf.png'
                      }
                      alt={
                        modelType === 'three_phase'
                          ? 'รูปอ้างอิงส่วนประกอบหม้อแปลงไฟฟ้า 3 เฟส 250 kVA พร้อมตารางหมายเลข 1-16'
                          : 'รูปอ้างอิงส่วนประกอบหม้อแปลงไฟฟ้า 1 เฟส พร้อมตารางหมายเลข 1-15'
                      }
                      referrerPolicy="no-referrer"
                      onError={() => setRefImgError(true)}
                      className="w-full h-auto max-h-[46vh] object-contain rounded-lg"
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {currentParts.map((part) => (
                  <div
                    key={part.id}
                    className="rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/70 transition-colors p-2.5 flex items-start justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsRefModalOpen(false);
                        handleSelectPart(part.id);
                      }}
                      className="text-left flex items-start gap-2.5 min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
                    >
                      <span className="text-xs font-bold tabular-nums text-sky-700 w-5 shrink-0 pt-0.5">
                        {String(part.index).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {part.th}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{part.en}</div>
                        {part.partCode && (
                          <div className="text-[11px] font-mono font-semibold text-sky-800 mt-1">
                            {part.partCode}
                          </div>
                        )}
                        {part.spec && (
                          <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                            {part.spec}
                          </div>
                        )}
                      </div>
                    </button>
                    {part.partCode && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(part.partCode!)}
                        title="คัดลอกรหัสพัสดุ"
                        className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                      >
                        {copiedCode === part.partCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-100/95 p-6">
          <div className="max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl border border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              ไม่สามารถแสดงผลกราฟิก 3 มิติได้ชั่วคราว
            </h2>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              ระบบกราฟิก (WebGL) หยุดการทำงานชั่วคราว กรุณารอสักครู่หรือรีโหลดหน้าเว็บเพื่อแสดงผลแบบจำลองหม้อแปลงอีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 rounded-xl bg-sky-700 text-white text-xs font-medium hover:bg-sky-800 transition-colors"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
