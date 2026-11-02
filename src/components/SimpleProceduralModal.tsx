import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  Eye,
  FileCode,
  Globe,
  Layers,
  Package,
  Sliders,
  X,
  Zap,
} from 'lucide-react';
import {
  ARCHETYPE_PRESETS,
  ArchetypeId,
  EnemyConfig,
  RACE_CATEGORY_LABELS,
  RaceCategory,
  isAnimalEnemy,
  isUndeadArchetype,
} from '../types/enemy';
import { downloadTextFile } from '../three/exporters';
import {
  SIMPLE_PROCEDURAL_TIER_INFO,
  SimpleProceduralOptions,
  SimpleProceduralTier,
  generateSimpleProceduralEnemyCode,
  generateSimpleProceduralPackCode,
} from '../three/simpleProceduralBuilder';

interface SimpleProceduralModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: EnemyConfig;
  onSelectArchetype: (archId: ArchetypeId) => void;
  isSimpleModeActive: boolean;
  onToggleSimpleMode: (active: boolean) => void;
  simpleOptions: SimpleProceduralOptions;
  onChangeSimpleOptions: (opts: SimpleProceduralOptions) => void;
  metrics: { totalVertices: number; totalTriangles: number; partCount: number };
  onExportSimpleGLB: () => Promise<void>;
  onExportSimpleHTML: () => Promise<void>;
  exportStatusMessage: string | null;
}

const ALL_ARCHETYPE_IDS = Object.keys(ARCHETYPE_PRESETS) as ArchetypeId[];

export const SimpleProceduralModal: React.FC<SimpleProceduralModalProps> = ({
  isOpen,
  onClose,
  config,
  onSelectArchetype,
  isSimpleModeActive,
  onToggleSimpleMode,
  simpleOptions,
  onChangeSimpleOptions,
  metrics,
  onExportSimpleGLB,
  onExportSimpleHTML,
  exportStatusMessage,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'catalog_simple' | 'single_code' | 'pack_spawner'>(
    'catalog_simple'
  );
  const [categoryFilter, setCategoryFilter] = useState<RaceCategory | 'all' | 'lvl_1_20' | 'archers'>('all');
  const [packPreset, setPackPreset] = useState<'lvl_1_20' | 'undead' | 'archers' | 'beasts' | 'all'>('lvl_1_20');
  const [copied, setCopied] = useState(false);
  const [busyExport, setBusyExport] = useState<'glb' | 'html' | null>(null);

  const filteredArchetypes = useMemo(() => {
    return ALL_ARCHETYPE_IDS.filter((id) => {
      const p = ARCHETYPE_PRESETS[id];
      if (categoryFilter === 'all') return true;
      if (categoryFilter === 'lvl_1_20') return p.stats.level >= 1 && p.stats.level <= 20;
      if (categoryFilter === 'archers') return p.weapon === 'bone_recurved_bow';
      if (categoryFilter === 'undead') return p.raceCategory === 'undead' || isUndeadArchetype(p);
      return p.raceCategory === categoryFilter;
    });
  }, [categoryFilter]);

  const packArchetypeIds = useMemo<ArchetypeId[]>(() => {
    if (packPreset === 'lvl_1_20') {
      return ALL_ARCHETYPE_IDS.filter((id) => ARCHETYPE_PRESETS[id].stats.level <= 20);
    }
    if (packPreset === 'undead') {
      return ALL_ARCHETYPE_IDS.filter((id) => isUndeadArchetype(ARCHETYPE_PRESETS[id]));
    }
    if (packPreset === 'archers') {
      return ALL_ARCHETYPE_IDS.filter((id) => ARCHETYPE_PRESETS[id].weapon === 'bone_recurved_bow');
    }
    if (packPreset === 'beasts') {
      return ALL_ARCHETYPE_IDS.filter((id) => isAnimalEnemy(ARCHETYPE_PRESETS[id]));
    }
    return ALL_ARCHETYPE_IDS;
  }, [packPreset]);

  const singleProceduralCode = useMemo(
    () => generateSimpleProceduralEnemyCode(config, simpleOptions),
    [config, simpleOptions]
  );

  const packProceduralCode = useMemo(
    () => generateSimpleProceduralPackCode(packArchetypeIds, simpleOptions),
    [packArchetypeIds, simpleOptions]
  );

  if (!isOpen) return null;

  const tierInfo = SIMPLE_PROCEDURAL_TIER_INFO[simpleOptions.tier];

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleGlbClick = async () => {
    setBusyExport('glb');
    try {
      await onExportSimpleGLB();
    } finally {
      setBusyExport(null);
    }
  };

  const handleHtmlClick = async () => {
    setBusyExport('html');
    try {
      await onExportSimpleHTML();
    } finally {
      setBusyExport(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Menú de Monstruos Simples para Código Procedural"
    >
      <div className="w-full max-w-6xl rounded-xl border border-emerald-500/40 bg-[#0c1017] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 bg-[#101622]">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Zap className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-base sm:text-lg font-bold tracking-wide text-slate-100">
                Menú Alternativo: Monstruos Simples (Copia para Código Procedural Ultra-Rápido)
              </h2>
            </div>
            <p className="text-xs text-slate-300 mt-1 font-mono-tabular">
              <span>{config.name}</span>
              <span aria-hidden="true"> · </span>
              <span className="text-emerald-300 font-semibold">
                Modo Visor: {isSimpleModeActive ? 'Copia Simple Procedural Activa' : 'Esculpido Estándar'}
              </span>
              <span aria-hidden="true"> · </span>
              <span className="text-amber-300 font-semibold">
                {metrics.totalTriangles.toLocaleString()} polígonos (tris)
              </span>
              <span aria-hidden="true"> · </span>
              <span>{metrics.totalVertices.toLocaleString()} vértices</span>
              <span aria-hidden="true"> · </span>
              <span className="text-sky-300">Creación: {tierInfo.spawnSpeedText}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleSimpleMode(!isSimpleModeActive)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                isSimpleModeActive
                  ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                  : 'bg-slate-800 text-emerald-300 border border-emerald-500/40 hover:bg-slate-700'
              }`}
            >
              {isSimpleModeActive ? 'Viendo Copia Simple en 3D (Activa)' : 'Activar Copia Simple en Visor 3D'}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 rounded-lg transition-colors cursor-pointer"
              aria-label="Cerrar menú de monstruos simples"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Navigation Bar & Tier Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-2.5 bg-[#121826] border-b border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#090c12] rounded-lg border border-slate-800">
            <button
              onClick={() => setActiveSubTab('catalog_simple')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeSubTab === 'catalog_simple'
                  ? 'bg-emerald-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              1. Catálogo y Ajustes de Monstruos Simples ({ALL_ARCHETYPE_IDS.length})
            </button>
            <button
              onClick={() => setActiveSubTab('single_code')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeSubTab === 'single_code'
                  ? 'bg-emerald-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              2. Código Procedural Individual (.TS / .JS)
            </button>
            <button
              onClick={() => setActiveSubTab('pack_spawner')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeSubTab === 'pack_spawner'
                  ? 'bg-emerald-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              3. Pack Generador de Hordas ({packArchetypeIds.length} Enemigos en 1 Script)
            </button>
          </div>

          {/* 3 Simple Complexity Levels */}
          <div className="flex items-center gap-1 bg-[#090c12] p-1 rounded-lg border border-slate-800">
            {(['ultra_simple', 'anatomico_simple', 'detallado_simple'] as SimpleProceduralTier[]).map((tKey) => {
              const info = SIMPLE_PROCEDURAL_TIER_INFO[tKey];
              const isSel = simpleOptions.tier === tKey;
              return (
                <button
                  key={tKey}
                  onClick={() => {
                    onChangeSimpleOptions({ ...simpleOptions, tier: tKey });
                    if (!isSimpleModeActive) onToggleSimpleMode(true);
                  }}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {info.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {activeSubTab === 'catalog_simple' && (
            <div className="space-y-5">
              {/* Top Configuration & Export Bar */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 rounded-xl border border-slate-800 bg-[#121723] p-4">
                <div className="lg:col-span-5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                    <Cpu className="w-4 h-4" />
                    <span>{tierInfo.label}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tierInfo.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-slate-300 pt-1">
                    <span>Presupuesto: <strong className="text-amber-300">{tierInfo.targetTrisText}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Instanciación: <strong className="text-emerald-300">{tierInfo.spawnSpeedText}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Materiales: <strong className="text-sky-300">4 compartidos</strong></span>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-400 font-bold">9 Animaciones (Stun Combo, Doble Tiro 5E, Torbellino 360°, etc.)</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400 font-bold">Disparo Arquero Horizontal Recto (+Z)</span>
                  </div>
                </div>

                {/* Procedural Feature Toggles */}
                <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-2 items-center bg-[#0b0e16] p-3 rounded-lg border border-slate-800">
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simpleOptions.includeUndeadBoneRibs}
                      onChange={(e) => {
                        onChangeSimpleOptions({
                          ...simpleOptions,
                          includeUndeadBoneRibs: e.target.checked,
                        });
                        if (!isSimpleModeActive) onToggleSimpleMode(true);
                      }}
                      className="rounded accent-emerald-400"
                    />
                    <span>Costillas/Cráneo en Esqueletos</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simpleOptions.includeBeastFurCrest}
                      onChange={(e) => {
                        onChangeSimpleOptions({
                          ...simpleOptions,
                          includeBeastFurCrest: e.target.checked,
                        });
                        if (!isSimpleModeActive) onToggleSimpleMode(true);
                      }}
                      className="rounded accent-emerald-400"
                    />
                    <span>Cresta Pelaje en Mamíferos</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simpleOptions.includeWeaponsAndBow}
                      onChange={(e) => {
                        onChangeSimpleOptions({
                          ...simpleOptions,
                          includeWeaponsAndBow: e.target.checked,
                        });
                        if (!isSimpleModeActive) onToggleSimpleMode(true);
                      }}
                      className="rounded accent-emerald-400"
                    />
                    <span>Armas y Arco + Flecha 3D</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simpleOptions.includeAuraShards}
                      onChange={(e) => {
                        onChangeSimpleOptions({
                          ...simpleOptions,
                          includeAuraShards: e.target.checked,
                        });
                        if (!isSimpleModeActive) onToggleSimpleMode(true);
                      }}
                      className="rounded accent-emerald-400"
                    />
                    <span>Cristales de Aura Orbital</span>
                  </label>
                </div>

                {/* Direct Actions for Current Simple Monster */}
                <div className="lg:col-span-3 flex flex-col justify-center gap-2">
                  <button
                    onClick={() => {
                      downloadTextFile(
                        singleProceduralCode,
                        `simple_procedural_${config.id}.ts`,
                        'text/typescript'
                      );
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors cursor-pointer"
                  >
                    <FileCode className="w-3.5 h-3.5" />
                    Bajar Código Procedural (.TS)
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleGlbClick}
                      disabled={busyExport !== null}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {busyExport === 'glb' ? 'Bajando...' : '.GLB Simple'}
                    </button>
                    <button
                      onClick={handleHtmlClick}
                      disabled={busyExport !== null}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 rounded-lg transition-colors cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      {busyExport === 'html' ? 'Bajando...' : '.HTML Simple'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Filter Bar for the Catalog of Simple Monsters */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 bg-[#090c12] p-1 rounded-lg border border-slate-800">
                  <button
                    onClick={() => setCategoryFilter('all')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      categoryFilter === 'all'
                        ? 'bg-emerald-400 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Todos ({ALL_ARCHETYPE_IDS.length})
                  </button>
                  <button
                    onClick={() => setCategoryFilter('lvl_1_20')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      categoryFilter === 'lvl_1_20'
                        ? 'bg-emerald-400 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Nivel 1 a 20
                  </button>
                  <button
                    onClick={() => setCategoryFilter('archers')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      categoryFilter === 'archers'
                        ? 'bg-emerald-400 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Arqueros (Flecha Horizontal)
                  </button>
                  {(Object.keys(RACE_CATEGORY_LABELS) as RaceCategory[]).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-emerald-400 text-slate-950 font-bold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {RACE_CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>

                {exportStatusMessage && (
                  <span className="text-xs text-amber-400 font-mono-tabular">
                    {exportStatusMessage}
                  </span>
                )}
              </div>

              {/* Grid of Simplified Procedural Monsters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[42vh] overflow-y-auto pr-1">
                {filteredArchetypes.map((archId) => {
                  const item = ARCHETYPE_PRESETS[archId];
                  const isSelected = config.archetype === archId;
                  const undead = isUndeadArchetype(item);
                  const animal = isAnimalEnemy(item);
                  const archer = item.weapon === 'bone_recurved_bow';

                  return (
                    <div
                      key={archId}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all ${
                        isSelected
                          ? 'border-emerald-400 bg-emerald-950/20 ring-1 ring-emerald-400/60'
                          : 'border-slate-800 bg-[#121622] hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white truncate">
                            {item.name}
                          </h3>
                          <span className="text-xs font-mono-tabular text-amber-300 shrink-0">
                            Nv. {item.stats.level}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-tabular mt-0.5">
                          <span>{item.stats.tier}</span>
                          <span aria-hidden="true"> · </span>
                          <span>
                            {undead
                              ? 'Esqueleto / Costillar Óseo'
                              : archer
                              ? 'Arquero / Arco 3D'
                              : animal
                              ? 'Bestia / Cresta Pelaje'
                              : 'Campeón Armado'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80">
                        <button
                          onClick={() => {
                            onSelectArchetype(archId);
                            onToggleSimpleMode(true);
                          }}
                          className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            isSelected && isSimpleModeActive
                              ? 'bg-emerald-400 text-slate-950 font-bold'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {isSelected && isSimpleModeActive ? 'Viendo Simple' : 'Ver Copia Simple'}
                        </button>
                        <button
                          onClick={() => {
                            onSelectArchetype(archId);
                            onToggleSimpleMode(true);
                            setActiveSubTab('single_code');
                          }}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg transition-colors cursor-pointer"
                          title="Ver y copiar código procedural de este enemigo"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          Código .TS
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeSubTab === 'single_code' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#121723] p-3.5">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-emerald-400">
                    Función Procedural Autónoma para «{config.name}» ({tierInfo.shortLabel})
                  </div>
                  <p className="text-xs text-slate-300">
                    Crea el enemigo completo con primitivas puras de Three.js, materiales PBR sin texturas externas y función <code className="text-amber-300">animate(state, elapsedSeconds)</code> lista para insertar en tu bucle de juego.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(singleProceduralCode)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copiado' : 'Copiar Código Procedural'}
                  </button>
                  <button
                    onClick={() =>
                      downloadTextFile(
                        singleProceduralCode,
                        `simple_procedural_${config.id}.ts`,
                        'text/typescript'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar simple_procedural_{config.id}.ts
                  </button>
                </div>
              </div>

              <pre className="p-4 rounded-xl bg-[#080a0e] border border-slate-800 text-xs font-mono-tabular text-slate-300 overflow-x-auto max-h-[50vh] leading-relaxed select-text">
                {singleProceduralCode}
              </pre>
            </div>
          )}

          {activeSubTab === 'pack_spawner' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-[#121723] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-emerald-400">
                      Generador de Hordas Procedurales Multi-Enemigo ({packArchetypeIds.length} Monstruos en 1 Solo Archivo)
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Exporta un diccionario compacto de blueprints procedurales + una única función constructora <code className="text-amber-300">spawnSimpleEnemyById(id)</code> para poblar mapas enteros sin cargar ningún archivo externo.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 bg-[#090c12] p-1 rounded-lg border border-slate-800">
                    {(
                      [
                        { id: 'lvl_1_20', label: 'Pack Nivel 1–20' },
                        { id: 'undead', label: 'Pack Esqueletos / No-Muertos' },
                        { id: 'archers', label: 'Pack Arqueros' },
                        { id: 'beasts', label: 'Pack Bestias y Mamíferos' },
                        { id: 'all', label: `Catálogo Completo (${ALL_ARCHETYPE_IDS.length})` },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setPackPreset(opt.id)}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                          packPreset === opt.id
                            ? 'bg-emerald-400 text-slate-950 font-bold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <span className="text-xs text-slate-300 font-mono-tabular">
                    Incluye <strong>{packArchetypeIds.length}</strong> enemigos listos para instanciar con <code className="text-emerald-300">spawnSimpleEnemyById(...)</code>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopy(packProceduralCode)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copiado' : 'Copiar Pack Completo'}
                    </button>
                    <button
                      onClick={() =>
                        downloadTextFile(
                          packProceduralCode,
                          `pack_procedural_${packPreset}_${simpleOptions.tier}.ts`,
                          'text/typescript'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Descargar Pack Procedural (.TS)
                    </button>
                  </div>
                </div>
              </div>

              <pre className="p-4 rounded-xl bg-[#080a0e] border border-slate-800 text-xs font-mono-tabular text-slate-300 overflow-x-auto max-h-[45vh] leading-relaxed select-text">
                {packProceduralCode}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
