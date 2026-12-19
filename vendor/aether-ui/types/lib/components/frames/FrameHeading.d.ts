import type { ReactNode } from 'react';
import type { ChartFrameConfig } from '../../types.js';
import type { AdvancedFrameVariant } from './catalog.js';
interface Props {
    variant: AdvancedFrameVariant;
    cfg: ChartFrameConfig;
    head: number;
    available: number;
    extra?: ReactNode;
    status?: ReactNode;
    fixed?: boolean;
}
export declare function FrameHeading({ variant, cfg, head, available, extra, status, fixed }: Props): import("react/jsx-runtime").JSX.Element;
export {};
