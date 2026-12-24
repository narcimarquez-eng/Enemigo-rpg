declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    supported: boolean;
    ready: Promise<void>;
    simplifyWithAttributes(
      indices: Uint32Array, positions: Float32Array, positionStride: number, attributes: Float32Array, attributeStride: number,
      weights: number[], lock: Uint8Array | null, targetIndexCount: number, targetError: number,
      flags?: Array<'LockBorder' | 'Sparse' | 'ErrorAbsolute' | 'Prune' | 'Regularize' | 'Permissive'>,
    ): [Uint32Array, number];
  };
}
