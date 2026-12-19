import React from 'react';
import { ChartFrameConfig, ChartFrameVariant } from '../types.js';
export declare const DEFAULT_CHART_FRAME_CONFIG: ChartFrameConfig;
export interface DvChartFrameProps {
    variant?: ChartFrameVariant;
    config?: Partial<ChartFrameConfig>;
    className?: string;
    style?: React.CSSProperties;
    headerExtra?: React.ReactNode;
    /** Match headings across panels of different heights in a dashboard. */
    headingHeight?: number;
    children?: React.ReactNode;
    onClick?: () => void;
}
export declare const DvChartFrame: React.FC<DvChartFrameProps>;
