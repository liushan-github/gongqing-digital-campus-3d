import React from 'react';
import { HeaderFrameConfig, HeaderFrameVariant } from '../types.js';
export declare const DEFAULT_HEADER_FRAME_CONFIG: HeaderFrameConfig;
export interface DvHeaderFrameProps {
    variant?: HeaderFrameVariant;
    config?: Partial<HeaderFrameConfig>;
    leftSlot?: React.ReactNode;
    rightSlot?: React.ReactNode;
    className?: string;
    onClick?: () => void;
}
export declare const DvHeaderFrame: React.FC<DvHeaderFrameProps>;
