import type { DataChartVariant } from './types.js';
export type ChartChoice = DataChartVariant | 'auto' | 'none';
export declare function frameExample(variant: string, choice?: ChartChoice): {
    type: import("./components/frames/shared.js").FrameSample;
    bars: readonly [readonly ["华东", 96], readonly ["华南", 89], readonly ["华中", 82], readonly ["华北", 67]] | readonly [readonly ["PACK 01", 76], readonly ["PACK 02", 87], readonly ["PACK 03", 95], readonly ["PACK 04", 72]] | readonly [readonly ["北区", 100], readonly ["南区", 96], readonly ["东区", 99], readonly ["西区", 92]] | undefined;
    metrics: {
        k: string;
        v: string;
        sub: string;
    }[] | undefined;
    config: {
        trend?: string | undefined;
        metricValue?: string | undefined;
        metricUnit?: string | undefined;
    };
} | null;
export declare function exampleTsx(variant: string, choice: ChartChoice, frameConfig: string): string;
