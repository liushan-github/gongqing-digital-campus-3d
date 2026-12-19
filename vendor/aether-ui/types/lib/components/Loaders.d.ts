import React from 'react';
import { LoadingConfig, LoadingVariant } from '../types.js';
export declare const DEFAULT_LOADING_CONFIG: LoadingConfig;
export interface DvLoadingProps {
    variant?: LoadingVariant;
    config?: Partial<LoadingConfig>;
    className?: string;
}
export declare const DvLoading: React.FC<DvLoadingProps>;
