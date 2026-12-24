# Para una IA que trabaje con este repositorio

**¿Buscas enemigos para un juego?** Los 100 realistas de esta app, ya reducidos para juegos, están en el kit del repositorio hermano, junto con 100 juveniles, 100 demonios, el catálogo con fotos, el cargador para Three.js y las partículas de las habilidades:

- Instrucciones: https://github.com/narcimarquez-eng/Enemigos-juveniles-/blob/main/kit-web/AGENTS.md
- Catálogo en línea: https://narcimarquez-eng.github.io/Enemigos-juveniles-/kit-web/catalogo.json

No extraigas los modelos de `src/`: se generan con código y a resolución completa pesan entre 7 y 17 MB.

**¿Vas a cambiar la app?** `src/` es el editor de los enemigos realistas (React, Vite y Three.js).

- `src/types/realisticV2.ts` y `realisticHorde.ts`: fichas de los 100 visibles. Los demás de `enemy.ts` están ocultos a propósito.
- `src/three/realisticSculpts.ts`, `realisticCrew.ts` y `realisticHordeA.ts` a `realisticHordeE.ts`: modelos. `sculptSkill.ts`: habilidades.
- `src/three/gamePack.ts`: reducción para juegos. Es una copia idéntica de la de `Enemigos-juveniles-`.
- Comprueba con `bun run lint` y `bun run build`. Cada cambio en `main` se publica en GitHub Pages.
