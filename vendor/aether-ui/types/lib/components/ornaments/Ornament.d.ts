import { type ReactNode } from 'react';
import type { DecorationConfig } from '../../types.js';
import { type OrnamentVariant } from './catalog.js';
export declare function Ornament({ variant, config, className, children }: {
    variant: OrnamentVariant;
    config: DecorationConfig;
    className: string;
    children?: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
