import type React from 'react';
import { DecorationConfig, DecorationVariant } from '../types.js';
export declare const DEFAULT_DECORATION_CONFIG: DecorationConfig;
export interface DvDecorationProps {
    variant?: DecorationVariant;
    config?: Partial<DecorationConfig>;
    className?: string;
    children?: React.ReactNode;
}
export declare const DvDecoration: React.FC<DvDecorationProps>;
