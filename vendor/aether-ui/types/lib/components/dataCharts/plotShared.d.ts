import type { AnalyticalVariant } from './analytics.js';
export interface PlotRow {
    label: string;
    value: number;
    other?: number;
    weight?: number;
    row?: number;
    col?: number;
}
export interface PlotProps {
    variant: AnalyticalVariant;
    rows: PlotRow[];
    captions: string[];
    labels: string[];
    width: number;
    primary: string;
    secondary: string;
    uid: string;
    active: number | null;
}
export declare const number: (v: number) => string;
export declare const meanValue: (sum: number, count: number) => number;
export declare const short: (v: number) => string;
export declare const fit: (s: string, width: number, size?: number) => number;
export declare function mix(a: string, b: string, t: number): string;
export declare const bright = "#F1FAFF", muted = "#A6BED6";
export declare const clampPercent: (value: number) => number;
export declare function Legend({ width, captions, primary, secondary }: PlotProps): import("react/jsx-runtime").JSX.Element;
