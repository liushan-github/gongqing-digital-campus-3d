import { type FC } from 'react';
export type SampleChartType = import('../lib/components/frames/shared.js').FrameSample;
interface SampleChartProps {
    type: SampleChartType;
    primaryColor: string;
    secondaryColor: string;
    metricValue?: string;
    metricUnit?: string;
    trend?: string;
    animated?: boolean;
    animationSpeed?: number;
    series?: readonly number[];
    metrics?: readonly {
        k: string;
        v: string;
        sub: string;
    }[];
    bars?: readonly (readonly [string, number])[];
}
export declare const SampleChart: FC<SampleChartProps>;
export {};
