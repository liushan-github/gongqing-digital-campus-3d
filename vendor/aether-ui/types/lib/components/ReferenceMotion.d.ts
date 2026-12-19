import { type CSSProperties } from 'react';
import { type LinearProgressVariant, type MotionStyle, type RingLoaderVariant, type RingProgressVariant } from '../motionStyles.js';
export interface MotionConfig {
    primaryColor?: string;
    secondaryColor?: string;
    progress?: number;
    /** Set false to show the original indeterminate spinner when a value is stored. */
    showProgress?: boolean;
    animated?: boolean;
    animationSpeed?: number;
    /** Width in CSS pixels. */
    size?: number;
}
interface MotionProps {
    config?: MotionConfig;
    className?: string;
    style?: CSSProperties;
    ariaLabel?: string;
}
export interface DvRingLoaderProps extends MotionProps {
    variant: RingLoaderVariant;
}
export interface DvRingProgressProps extends MotionProps {
    variant: RingProgressVariant;
}
export interface DvLinearProgressProps extends MotionProps {
    variant: LinearProgressVariant;
}
export declare function MotionArtwork({ entry, config, className, style, ariaLabel, }: MotionProps & {
    entry: MotionStyle;
}): import("react/jsx-runtime").JSX.Element;
export declare function DvRingLoader({ variant, ...props }: DvRingLoaderProps): import("react/jsx-runtime").JSX.Element | null;
export declare function DvRingProgress({ variant, ...props }: DvRingProgressProps): import("react/jsx-runtime").JSX.Element | null;
export declare function DvLinearProgress({ variant, ...props }: DvLinearProgressProps): import("react/jsx-runtime").JSX.Element | null;
export {};
