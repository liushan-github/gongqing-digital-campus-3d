import type { DataChartConfig } from '../../types.js';
import type { AnalyticalVariant } from './analytics.js';
import { type PlotRow } from './plotShared.js';
export declare function parseSeries(text: string): number[];
export declare function chartInputHint(variant: AnalyticalVariant): string;
interface Input {
    variant: AnalyticalVariant;
    config: DataChartConfig;
    series?: readonly number[];
    comparison?: readonly number[];
    weights?: readonly number[];
}
export declare function preparePlot({ variant, config, series, comparison, weights }: Input): {
    labels: string[];
    captions: string[];
    rows: PlotRow[];
    error: string;
    paired: boolean;
};
export declare function summarize(variant: AnalyticalVariant, rows: PlotRow[]): string;
export declare function AnalyticsChart(input: Input): import("react/jsx-runtime").JSX.Element;
export {};
