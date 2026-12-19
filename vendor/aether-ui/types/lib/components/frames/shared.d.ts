import type { ReactNode } from 'react';
import type { ChartFrameConfig } from '../../types.js';
export type FrameSample = import('../dataCharts/analytics.js').AnalyticalVariant | 'area' | 'bars' | 'gauge' | 'waveform' | 'kpi-grid' | 'radar-map';
export interface FrameSpec {
    variant: string;
    name: string;
    description: string;
    tags: readonly string[];
    config: Partial<ChartFrameConfig> & Pick<ChartFrameConfig, 'title' | 'subtitle' | 'badge' | 'primaryColor' | 'secondaryColor' | 'backgroundColor' | 'cornerSize'>;
    sample: FrameSample;
}
export interface FrameArt {
    variant: string;
    w: number;
    h: number;
    c: number;
    sw: number;
    p: string;
    s: string;
    bg: string;
    fill: string;
    glow: number;
    animated: boolean;
    speed: number;
    head: number;
    id: string;
    url: (key: string) => string;
    flow: (path: string, seconds?: number, length?: number) => ReactNode;
    spark: (x: number, y: number, radius?: number) => ReactNode;
}
export declare const FRAME_MARKS: {
    auto: string;
    prism: string;
    wings: string;
    hex: string;
    pulse: string;
    target: string;
    orbit: string;
    none: string;
};
