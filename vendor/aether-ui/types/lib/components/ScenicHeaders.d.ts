import type { ReactNode } from 'react';
import type { HeaderFrameConfig } from '../types.js';
interface ScenicProps {
    variant: string;
    config: HeaderFrameConfig;
    id: string;
    w: number;
    l: number;
    c: number;
    sw: number;
    glow: number;
    url: (name: string) => string;
    flow: (path: string, length?: number, seconds?: number, delay?: number) => ReactNode;
    star: (x: number, y: number, r: number) => ReactNode;
    glowLine: (x: number, y: number, radius: number) => ReactNode;
}
export declare function ScenicHeader({ variant, config, id, w, l, c, sw, glow, url, flow, star, glowLine }: ScenicProps): import("react/jsx-runtime").JSX.Element;
export {};
