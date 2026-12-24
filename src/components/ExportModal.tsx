import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Download,
  Eye,
  FileCode,
  FileJson,
  Gauge,
  Globe,
  Layers,
  Package,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  EnemyConfig,
  MeshDensity,
  calculateThreatScore,
  getEffectiveMeshDensity,
} from '../types/enemy';
import {
  BLENDER_SCRIPT_TIER_INFO,
  computeOptimizationReport,
  downloadTextFile,
  generateBlenderPythonScript,
  generateThreeJsModuleCode,
} from '../three/exporters';
import { REALISTIC_SKILLS } from '../three/sculptSkill';
import { GameExportPanel } from './GameExportPanel';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: EnemyConfig;
  metrics: { totalVertices: number; totalTriangles: number; partCount: number };
  onSelectOptimizationTier: (tier: MeshDensity) => void;
  onExportGLB: (binary: boolean, targetTier?: MeshDensity) => Promise<void>;
  onExportHTML: (targetTier?: MeshDensity) => Promise<void>;
  onImportConfig: (cfg: EnemyConfig) => void;
  exportStatusMessage: string | null;
  measuredSizesByTier?: Partial<
    Record<MeshDensity, { glbBytes?: number; htmlBytes?: number; tris?: number; verts?: number }>
  >;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  config,
  metrics,
  onSelectOptimizationTier,
  onExportGLB,
  onExportHTML,
  onImportConfig,
  exportStatusMessage,
  measuredSizesByTier,
}) => {
  const [activeFormat, setActiveFormat] = useState<
    'optimization' | 'comparison' | 'blender_py' | 'three_ts' | 'rpg_json'
  >('optimization');
  const [copied, setCopied] = useState(false);
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const activeTier = getEffectiveMeshDensity(config);
  const [selectedBlenderTier, setSelectedBlenderTier] = useState<MeshDensity | null>(null);
  const effectiveBlenderTier: MeshDensity = selectedBlenderTier ?? activeTier;

  const optimizationTiers = useMemo(
    () => computeOptimizationReport(config, metrics, measuredSizesByTier),
    [config, metrics, measuredSizesByTier]
  );
  const activeTierReport = useMemo(
    () => optimizationTiers.find((t) => t.id === activeTier) ?? optimizationTiers[1],
    [optimizationTiers, activeTier]
  );

  const generatedTsCode = useMemo(() => generateThreeJsModuleCode(config), [config]);
  const generatedBlenderPy = useMemo(
    () => generateBlenderPythonScript(config, effectiveBlenderTier),
    [config, effectiveBlenderTier]
  );
  const blenderTierMeta = BLENDER_SCRIPT_TIER_INFO[effectiveBlenderTier];
  const generatedJson = useMemo(() => JSON.stringify(config, null, 2), [config]);
  const threatScore = useMemo(() => calculateThreatScore(config.stats), [config.stats]);

  if (!isOpen) return null;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleGlbTrigger = async (binary: boolean, tier?: MeshDensity) => {
    const key = `glb_${tier ?? activeTier}_${binary ? 'bin' : 'json'}`;
    setExportingKey(key);
    try {
      await onExportGLB(binary, tier);
    } finally {
      setExportingKey(null);
    }
  };

  const handleHtmlTrigger = async (tier?: MeshDensity) => {
    const key = `html_${tier ?? activeTier}`;
    setExportingKey(key);
    try {
      await onExportHTML(tier);
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadBlenderScriptForTier = (tier: MeshDensity) => {
    const scriptCode = generateBlenderPythonScript(config, tier);
    downloadTextFile(
      scriptCode,
      `enhance_${config.id}_${tier}_blender.py`,
      'text/x-python'
    );
  };

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.archetype && parsed.morphology && parsed.materials && parsed.stats) {
          onImportConfig(parsed as EnemyConfig);
          setImportError(null);
          onClose();
        } else {
          setImportError('El archivo JSON no tiene el esquema de EnemyConfig válido.');
        }
      } catch {
        setImportError('No se pudo parsear el archivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Menú de Optimización y Descarga GLB / HTML"
    >
      <div className="w-full max-w-6xl rounded-xl border border-slate-700/90 bg-[#0e1118] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800/90 bg-[#111520]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
                <Gauge className="w-3.5 h-3.5" />
                Menú de Optimización 3D + Scripts Blender Por Calidad
              </span>
              <h2 className="font-display text-base sm:text-lg font-bold tracking-wide text-slate-100">
                5 Calidades (Completo · High · Medium · Low · Minimum) — .GLB, .HTML y 5 Códigos Python (.PY) para Blender
              </h2>
            </div>
            <p className="text-xs text-slate-300 mt-1 font-mono-tabular">
              {config.name} · Nivel Activo:{' '}
              <span className="text-amber-400 font-bold uppercase">{activeTierReport.shortLabel}</span> ·{' '}
              <span className="text-emerald-300 font-semibold">
                {metrics.totalTriangles.toLocaleString()} polígonos (tris)
              </span>{' '}
              · {metrics.totalVertices.toLocaleString()} vértices · Peso .GLB:{' '}
              <span className="text-sky-300 font-semibold">{activeTierReport.glbMegabytes} MB</span> · Peso .HTML:{' '}
              <span className="text-emerald-300 font-semibold">{activeTierReport.htmlMegabytes} MB</span> · Amenaza {threatScore}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 rounded-lg transition-colors cursor-pointer"
            aria-label="Cerrar ventana de optimización y exportación"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-2.5 bg-[#131722] border-b border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0b0d12] rounded-lg border border-slate-800/80">
            <button
              onClick={() => setActiveFormat('optimization')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFormat === 'optimization'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              1. Menú de Optimización (5 Versiones: Completo → Minimum)
            </button>
            <button
              onClick={() => setActiveFormat('comparison')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFormat === 'comparison'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              2. Resumen formatos (.GLB / .HTML / Blender)
            </button>
            <button
              onClick={() => setActiveFormat('blender_py')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFormat === 'blender_py'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              3. Scripts Python Blender 4.x (5 Códigos por Calidad)
            </button>
            <button
              onClick={() => setActiveFormat('three_ts')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFormat === 'three_ts'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              4. Código Three.js (.TS)
            </button>
            <button
              onClick={() => setActiveFormat('rpg_json')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFormat === 'rpg_json'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              5. Blueprint JSON
            </button>
          </div>

          {exportStatusMessage && (
            <span className="text-xs text-amber-400 font-mono-tabular truncate">
              {exportStatusMessage}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {activeFormat === 'optimization' && (
            <div className="space-y-4">
              {config.archetype in REALISTIC_SKILLS && <GameExportPanel config={config} />}
              {/* Top Quick Explanation Banner */}
              <div className="rounded-xl border border-slate-700/80 bg-[#131824] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
                    <Cpu className="w-4 h-4 text-amber-400" />
                    <span>
                      5 Versiones de Optimización + 5 Scripts Python de Blender a Medida para «{config.name}»
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Cada calidad incluye su propio archivo <strong>.GLB</strong>, su visor <strong>.HTML</strong> y su propio <strong>código Python (`.PY`) para Blender</strong> diseñado específicamente para mejorar esa densidad de polígonos sin deformar el modelo.
                  </p>
                </div>

                {/* Quick 5-Pill Selector */}
                <div className="flex items-center gap-1 bg-[#0b0e16] p-1 rounded-lg border border-slate-700">
                  {optimizationTiers.map((t) => {
                    const isSelected = t.id === activeTier;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          onSelectOptimizationTier(t.id);
                          setSelectedBlenderTier(t.id);
                        }}
                        className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 shadow'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                        }`}
                      >
                        {t.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5 Optimization Cards / Table Rows */}
              <div className="space-y-3">
                {optimizationTiers.map((tier, idx) => {
                  const isCurrent = tier.id === activeTier;
                  const glbBtnKey = `glb_${tier.id}_bin`;
                  const htmlBtnKey = `html_${tier.id}`;
                  const isBusyGlb = exportingKey === glbBtnKey;
                  const isBusyHtml = exportingKey === htmlBtnKey;
                  const pyMeta = BLENDER_SCRIPT_TIER_INFO[tier.id];

                  const polyBarWidth = Math.max(
                    12,
                    Math.min(100, Math.round((tier.triangles / optimizationTiers[0].triangles) * 100))
                  );

                  const tierAccent =
                    tier.id === 'completo'
                      ? 'border-rose-500/50 bg-rose-950/15'
                      : tier.id === 'high'
                      ? 'border-amber-500/60 bg-amber-950/15'
                      : tier.id === 'medium'
                      ? 'border-sky-500/50 bg-sky-950/15'
                      : tier.id === 'low'
                      ? 'border-emerald-500/50 bg-emerald-950/15'
                      : 'border-violet-500/50 bg-violet-950/15';

                  const badgeColor =
                    tier.id === 'completo'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : tier.id === 'high'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : tier.id === 'medium'
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                      : tier.id === 'low'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-violet-500/20 text-violet-300 border-violet-500/40';

                  return (
                    <div
                      key={tier.id}
                      className={`rounded-xl border p-4 transition-all ${
                        isCurrent
                          ? `${tierAccent} ring-2 ring-amber-400/80 shadow-lg`
                          : 'border-slate-800 bg-[#121622] hover:border-slate-700'
                      }`}
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-center">
                        {/* Column 1: Tier Name, Badge & Description (4 cols) */}
                        <div className="lg:col-span-4 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono-tabular font-bold text-slate-400">
                              #{idx + 1}
                            </span>
                            <h3 className="text-sm sm:text-base font-bold text-white tracking-wide">
                              {tier.shortLabel.toUpperCase()}
                            </h3>
                            <span
                              className={`px-2 py-0.5 text-[11px] font-bold rounded border ${badgeColor}`}
                            >
                              {tier.reductionPercent === 0
                                ? '100% Base'
                                : `-${tier.reductionPercent}% Polígonos`}
                            </span>
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-orange-500/20 text-orange-300 border border-orange-500/40">
                              Blender .PY: {pyMeta.badge}
                            </span>
                            {isCurrent && (
                              <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-amber-500 text-slate-950">
                                Activo en Visor
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {tier.description}
                          </p>
                          <p className="text-[11px] text-orange-200/90 font-mono-tabular">
                            Script Blender ({tier.id}): {pyMeta.modifiersSummary}
                          </p>
                        </div>

                        {/* Column 2: Polygons (Triangles + Vertices) & Progress Bar (2 cols) */}
                        <div className="lg:col-span-2 bg-[#0b0e17] rounded-lg p-3 border border-slate-800/90 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400 flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-amber-400" />
                              Tris:
                            </span>
                            <span className="font-mono-tabular font-bold text-amber-300 text-sm">
                              {tier.triangles.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">Vértices:</span>
                            <span className="font-mono-tabular font-semibold text-slate-200">
                              {tier.vertices.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 rounded-full transition-all"
                              style={{ width: `${polyBarWidth}%` }}
                            />
                          </div>
                        </div>

                        {/* Column 3: Weight in Megabytes (MB) for .GLB and .HTML (2 cols) */}
                        <div className="lg:col-span-2 bg-[#0b0e17] rounded-lg p-3 border border-slate-800/90 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">Peso .GLB:</span>
                            <span className="font-mono-tabular font-bold text-sky-300 text-sm">
                              {tier.glbMegabytes.toFixed(2)} MB
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">Peso .HTML:</span>
                            <span className="font-mono-tabular font-bold text-emerald-300 text-sm">
                              {tier.htmlMegabytes.toFixed(2)} MB
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-tabular pt-0.5">
                            Texturas PBR: {tier.texSize}×{tier.texSize}px
                          </div>
                        </div>

                        {/* Column 4: Preview & Direct Download Buttons (.GLB, .HTML & .PY Blender) (4 cols) */}
                        <div className="lg:col-span-4 flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              onSelectOptimizationTier(tier.id);
                              setSelectedBlenderTier(tier.id);
                            }}
                            className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                              isCurrent
                                ? 'bg-slate-800/90 text-amber-300 border-amber-500/50'
                                : 'bg-[#171e2e] hover:bg-slate-800 text-slate-200 border-slate-700'
                            }`}
                            title="Aplicar esta optimización en el visor 3D interactivo"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {isCurrent ? 'Viendo 3D' : 'Ver 3D'}
                          </button>

                          <button
                            onClick={() => handleGlbTrigger(true, tier.id)}
                            disabled={exportingKey !== null}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                            title={`Descargar ${config.id}_${tier.id}.glb (${tier.glbMegabytes} MB)`}
                          >
                            <Download className="w-3.5 h-3.5" />
                            {isBusyGlb ? 'Bajando...' : `.GLB (${tier.glbMegabytes}M)`}
                          </button>

                          <button
                            onClick={() => handleHtmlTrigger(tier.id)}
                            disabled={exportingKey !== null}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                            title={`Descargar visor autónomo ${config.id}_${tier.id}_viewer.html (${tier.htmlMegabytes} MB)`}
                          >
                            <Globe className="w-3.5 h-3.5" />
                            {isBusyHtml ? 'Bajando...' : `.HTML (${tier.htmlMegabytes}M)`}
                          </button>

                          <button
                            onClick={() => handleDownloadBlenderScriptForTier(tier.id)}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-bold bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                            title={`Descargar Script Python de Blender específico para calidad ${tier.shortLabel}: enhance_${config.id}_${tier.id}_blender.py`}
                          >
                            <FileCode className="w-3.5 h-3.5" />
                            .PY Blender ({tier.shortLabel})
                          </button>

                          <button
                            onClick={() => {
                              setSelectedBlenderTier(tier.id);
                              setActiveFormat('blender_py');
                            }}
                            className="inline-flex items-center justify-center px-2 py-2 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-orange-300 rounded-lg border border-orange-500/30 transition-colors cursor-pointer whitespace-nowrap"
                            title={`Ver código Python de Blender para ${tier.shortLabel}`}
                          >
                            Ver .PY
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeFormat === 'comparison' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {/* Pipeline 1: GLB Binary */}
                <div className="rounded-xl border border-slate-800 bg-[#131722] p-4 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-amber-400 tracking-wide">
                        OPCIÓN A · ARCHIVO .GLB / .GLTF ({activeTierReport.shortLabel.toUpperCase()})
                      </span>
                      <Package className="w-4 h-4 text-amber-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-100">
                      Binario .GLB ({activeTierReport.glbMegabytes} MB · {metrics.totalTriangles.toLocaleString()} tris)
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Empaqueta la `SkinnedMesh` unificada, {metrics.partCount} huesos, **6 animaciones esqueléticas** (`Idle`, `Walk`, `Attack`, `JumpBite`, `Hit`, `Death`), **Colores PBR + Colores de Vértice (`COLOR_0`)** y **Texturas PNG incrustadas** ({activeTierReport.texSize}×{activeTierReport.texSize}px).
                    </p>
                    <ul className="text-xs text-slate-400 space-y-1 pt-1">
                      <li>· Incluye texturas de escamas, pelaje, acero Damasco, fuego/hielo y mapas de normales.</li>
                      <li>· Las pistas `Attack` y `JumpBite` activan la estela de corte, tiro horizontal de flechas o salto con golpeo.</li>
                      <li>· Compatible directamente con Blender, Unity, Godot, Unreal y `GLTFLoader`.</li>
                    </ul>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleGlbTrigger(true)}
                      disabled={exportingKey !== null}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      {exportingKey?.startsWith('glb_')
                        ? 'Empaquetando...'
                        : `Descargar .GLB (${activeTierReport.glbMegabytes} MB)`}
                    </button>
                    <button
                      onClick={() => handleGlbTrigger(false)}
                      disabled={exportingKey !== null}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                      .GLTF
                    </button>
                  </div>
                </div>

                {/* Pipeline 2: Standalone Single-File HTML */}
                <div className="rounded-xl border border-emerald-500/40 bg-[#131722] p-4 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-400 tracking-wide">
                        OPCIÓN B · VISOR WEB .HTML ({activeTierReport.shortLabel.toUpperCase()})
                      </span>
                      <Globe className="w-4 h-4 text-emerald-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-100">
                      Archivo .HTML Todo-en-Uno ({activeTierReport.htmlMegabytes} MB)
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Genera un único archivo `.html` autocontenido que lleva el binario `.GLB` ({activeTierReport.shortLabel}) incrustado en Base64 junto con el motor de partículas de **Humo Volcánico / Chispas Arcanas** y la **Estela de Ataque**.
                    </p>
                    <ul className="text-xs text-slate-400 space-y-1 pt-1">
                      <li>· Ábrelo con doble clic en cualquier navegador o incrústalo con `&lt;iframe&gt;` en tu web.</li>
                      <li>· Incluye HUD interactivo para alternar las 6 animaciones y las partículas.</li>
                      <li>· Texturas PBR y materiales completos sin servidores externos.</li>
                    </ul>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleHtmlTrigger()}
                      disabled={exportingKey !== null}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Globe className="w-4 h-4" />
                      {exportingKey?.startsWith('html_')
                        ? 'Generando HTML...'
                        : `Descargar .HTML (${activeTierReport.htmlMegabytes} MB)`}
                    </button>
                  </div>
                </div>

                {/* Pipeline 3: Blender Python (bpy) — Dedicated Script per Quality Tier */}
                <div className="rounded-xl border border-orange-500/40 bg-[#131722] p-4 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-orange-400 tracking-wide">
                        OPCIÓN C · 5 SCRIPTS BLENDER (.PY POR CALIDAD)
                      </span>
                      <Sparkles className="w-4 h-4 text-orange-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-100">
                      Script Blender (`bpy`) para «{activeTierReport.shortLabel}»: {BLENDER_SCRIPT_TIER_INFO[activeTier].badge}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {BLENDER_SCRIPT_TIER_INFO[activeTier].whySafeDescription}
                    </p>
                    <div className="p-2.5 rounded-lg bg-[#0b0e17] border border-slate-800 text-[11px] text-orange-200 space-y-1 font-mono-tabular">
                      <div>· Modificadores: {BLENDER_SCRIPT_TIER_INFO[activeTier].modifiersSummary}</div>
                      <div>· Shaders: {BLENDER_SCRIPT_TIER_INFO[activeTier].shaderSummary}</div>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleDownloadBlenderScriptForTier(activeTier)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileCode className="w-4 h-4" />
                      Descargar .PY ({activeTierReport.shortLabel})
                    </button>
                    <button
                      onClick={() => {
                        setSelectedBlenderTier(activeTier);
                        setActiveFormat('blender_py');
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Ver los 5 Scripts
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeFormat === 'blender_py' && (
            <div className="space-y-4">
              {/* 5 Quality Script Selector Header */}
              <div className="rounded-xl border border-orange-500/40 bg-[#131722] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
                      <Sparkles className="w-4 h-4" />
                      <span>5 Códigos Python (bpy) Personalizados por Calidad para Blender 3.6 / 4.x</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Selecciona la calidad del archivo <code className="text-amber-300">.GLB</code> que vas a importar en Blender. Cada script aplica modificadores y nodos de material calibrados para esa densidad poligonal exacta:
                    </p>
                  </div>

                  {/* 5 Tier Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 bg-[#090c12] p-1.5 rounded-lg border border-slate-800">
                    {optimizationTiers.map((t) => {
                      const isSelected = t.id === effectiveBlenderTier;
                      return (
                        <button
                          key={t.id}
                          onClick={() => setSelectedBlenderTier(t.id)}
                          className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-orange-500 text-slate-950 shadow'
                              : 'text-slate-300 hover:text-white hover:bg-slate-800'
                          }`}
                        >
                          {t.shortLabel} ({t.triangles.toLocaleString()} tris)
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Tier Technical Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  <div className="rounded-lg bg-[#0b0e17] border border-slate-800 p-3">
                    <div className="text-[11px] font-bold text-orange-300 uppercase">
                      1. Pipeline ({effectiveBlenderTier.toUpperCase()})
                    </div>
                    <div className="text-xs font-semibold text-white mt-0.5">
                      {blenderTierMeta.title}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      {blenderTierMeta.whySafeDescription}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#0b0e17] border border-slate-800 p-3">
                    <div className="text-[11px] font-bold text-amber-300 uppercase">
                      2. Modificadores 3D Aplicados
                    </div>
                    <p className="text-xs text-slate-200 font-mono-tabular mt-1 leading-relaxed">
                      {blenderTierMeta.modifiersSummary}
                    </p>
                    <div className="text-[11px] text-emerald-300 mt-1.5">
                      · Protege dientes, huesos craneales y filos de arma con Weighted Normals nítidas.
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#0b0e17] border border-slate-800 p-3">
                    <div className="text-[11px] font-bold text-sky-300 uppercase">
                      3. Nodos de Shader PBR en Blender
                    </div>
                    <p className="text-xs text-slate-200 font-mono-tabular mt-1 leading-relaxed">
                      {blenderTierMeta.shaderSummary}
                    </p>
                    <div className="text-[11px] text-slate-400 mt-1.5">
                      · Archivo requerido: <code className="text-amber-300">{config.id}_{effectiveBlenderTier}.glb</code>
                    </div>
                  </div>
                </div>

                {/* Action Bar: 1st Download matching GLB, 2nd Copy/Download matching .PY */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/90">
                  <span className="text-xs text-slate-300">
                    Archivo script: <code className="text-orange-300 font-bold">enhance_{config.id}_{effectiveBlenderTier}_blender.py</code> → procesa <code className="text-amber-300 font-bold">{config.id}_{effectiveBlenderTier}.glb</code>
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleGlbTrigger(true, effectiveBlenderTier)}
                      disabled={exportingKey !== null}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      1º Bajar {config.id}_{effectiveBlenderTier}.glb
                    </button>
                    <button
                      onClick={() => handleCopy(generatedBlenderPy)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copiado' : `Copiar Script (${effectiveBlenderTier.toUpperCase()})`}
                    </button>
                    <button
                      onClick={() => handleDownloadBlenderScriptForTier(effectiveBlenderTier)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      2º Descargar enhance_{config.id}_{effectiveBlenderTier}_blender.py
                    </button>
                  </div>
                </div>
              </div>

              <pre className="p-4 rounded-xl bg-[#080a0e] border border-slate-800 text-xs font-mono-tabular text-slate-300 overflow-x-auto max-h-[42vh] leading-relaxed select-text">
                {generatedBlenderPy}
              </pre>
            </div>
          )}

          {activeFormat === 'three_ts' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  Módulo autónomo TypeScript con geometrías procedurales, sockets y loop de animación:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(generatedTsCode)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copiado' : 'Copiar Código TS'}
                  </button>
                  <button
                    onClick={() =>
                      downloadTextFile(generatedTsCode, `create_${config.id}.ts`, 'text/typescript')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar .TS
                  </button>
                </div>
              </div>
              <pre className="p-4 rounded-xl bg-[#080a0e] border border-slate-800 text-xs font-mono-tabular text-slate-300 overflow-x-auto max-h-[48vh] leading-relaxed select-text">
                {generatedTsCode}
              </pre>
            </div>
          )}

          {activeFormat === 'rpg_json' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-400">
                  Guarda o carga el blueprint JSON completo del enemigo (morfología, materiales PBR y estadísticas RPG):
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Importar JSON
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleJsonUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    onClick={() => handleCopy(generatedJson)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copiado' : 'Copiar JSON'}
                  </button>
                  <button
                    onClick={() =>
                      downloadTextFile(
                        generatedJson,
                        `${config.id}_blueprint.json`,
                        'application/json'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-orange-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar .JSON
                  </button>
                </div>
              </div>
              {importError && (
                <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
                  {importError}
                </div>
              )}
              <pre className="p-4 rounded-xl bg-[#080a0e] border border-slate-800 text-xs font-mono-tabular text-slate-300 overflow-x-auto max-h-[45vh] leading-relaxed select-text">
                {generatedJson}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
