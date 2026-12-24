import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import type { EnemyConfig } from '../types/enemy';
import { GAME_LEVELS, type GameLevel } from '../three/gamePack';

/** Descarga el enemigo ya reducido para usarlo en un juego, en tres niveles de detalle. */
export function GameExportPanel({ config }: { config: EnemyConfig }) {
  const [busy, setBusy] = useState<GameLevel | null>(null);
  const [note, setNote] = useState('');

  const download = async (level: GameLevel) => {
    setBusy(level);
    setNote('Reduciendo el modelo…');
    await new Promise((r) => setTimeout(r, 40)); // deja pintar el aviso antes de ponerse a calcular
    try {
      const { buildGameGLB } = await import('../three/gameExport');
      const g = await buildGameGLB(config, level);
      const url = URL.createObjectURL(new Blob([g.data], { type: 'model/gltf-binary' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = g.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNote(`${g.filename}: ${g.triangles.toLocaleString('es')} triángulos, ${Math.round(g.data.byteLength / 1024)} KB`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'No se pudo crear el archivo.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="game-export-title" className="rounded-xl border border-amber-500/40 bg-[#131824] p-3.5 space-y-3">
      <div>
        <h3 id="game-export-title" className="flex items-center gap-2 text-sm font-semibold text-white">
          <Gamepad2 className="w-4 h-4 text-amber-400" />
          Versión para juegos (.GLB)
        </h3>
        <p className="text-xs text-slate-300 mt-0.5">
          Malla reducida con esqueleto y animaciones, sin extensiones especiales.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {(Object.keys(GAME_LEVELS) as GameLevel[]).map((id) => (
          <button
            key={id}
            type="button"
            disabled={busy !== null}
            onClick={() => download(id)}
            className="text-left rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 px-3 py-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            <span className="block text-xs font-semibold text-white">
              {busy === id ? 'Creando…' : `${GAME_LEVELS[id].label} · ${GAME_LEVELS[id].tris.toLocaleString('es')} triángulos`}
            </span>
            <span className="block text-xs text-slate-300">{GAME_LEVELS[id].use}</span>
          </button>
        ))}
      </div>
      <p role="status" className="text-xs text-slate-300 min-h-4">{note}</p>
    </section>
  );
}
