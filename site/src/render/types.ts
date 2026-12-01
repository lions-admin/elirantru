import type { Layer } from '../engine/types';

export interface Renderer {
  kind: 'webgl' | 'dom';
  el: HTMLElement;
  resize(w: number, h: number): void;
  render(layers: Layer[]): void;
  destroy(): void;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
