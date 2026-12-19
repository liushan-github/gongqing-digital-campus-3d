import type { ReactNode } from 'react';
import type { HeaderFrameConfig } from '../types.js';
export declare const NEON_HEADERS: readonly [{
    variant: "warp";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "quantum";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "biosphere";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "fusion";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "abyss";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "velocity";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "astrolabe";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "twin";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}];
type Variant = typeof NEON_HEADERS[number]['variant'];
interface NeonProps {
    variant: Variant;
    config: HeaderFrameConfig;
    id: string;
    w: number;
    l: number;
    c: number;
    sw: number;
    glow: number;
    url: (key: string) => string;
    flow: (path: string, length?: number, seconds?: number, delay?: number) => ReactNode;
    star: (x: number, y: number, radius: number) => ReactNode;
    glowLine: (x: number, y: number, radius: number) => ReactNode;
}
export declare function NeonHeader({ variant, config, id, w, l, c, sw, glow, url, flow, star, glowLine }: NeonProps): import("react/jsx-runtime").JSX.Element;
export {};
