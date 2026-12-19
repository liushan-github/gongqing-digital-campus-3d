import type { LoadingConfig } from '../types.js';
type RingVariant = 'segmented-ring' | 'comet-ring' | 'dot-orbit';
type RailVariant = 'segment-rail' | 'stripe-rail';
interface MeterProps {
    config: LoadingConfig;
    value: number;
    id: string;
}
export declare function RingMeter({ variant, config, value, id, indeterminate, }: MeterProps & {
    variant: RingVariant;
    indeterminate: boolean;
}): import("react/jsx-runtime").JSX.Element;
export declare function RailMeter({ variant, config, value, id }: MeterProps & {
    variant: RailVariant;
}): import("react/jsx-runtime").JSX.Element;
export {};
