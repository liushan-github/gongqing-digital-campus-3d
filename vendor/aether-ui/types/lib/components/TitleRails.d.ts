import { type ReactNode } from 'react';
import type { BaseDvConfig, HeaderFrameConfig } from '../types.js';
interface HeaderArtworkProps {
    width: number;
    height: number;
    titleWidth: number;
    config: HeaderFrameConfig;
}
export declare function FacetWing({ width, height, titleWidth, config }: HeaderArtworkProps): import("react/jsx-runtime").JSX.Element;
export declare function OffsetRibbon({ width, titleWidth, config }: HeaderArtworkProps): import("react/jsx-runtime").JSX.Element;
interface SectionTitleProps extends BaseDvConfig {
    variant: 'section-rail' | 'section-tab';
    strokeWidth: number;
    title: ReactNode;
    subtitle?: string;
    extra?: ReactNode;
    count?: number;
    reverse?: boolean;
    scale?: number;
    className?: string;
}
export declare function SectionTitle({ variant, primaryColor, secondaryColor, animated, animationSpeed, glowIntensity, strokeWidth, title, subtitle, extra, count, reverse, scale, className, }: SectionTitleProps): import("react/jsx-runtime").JSX.Element;
export {};
