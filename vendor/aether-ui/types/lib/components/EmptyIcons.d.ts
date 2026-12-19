import type { BaseDvConfig, EmptyVariant } from '../types.js';
export declare const EMPTY_STATE_PALETTES: {
    'filtered-out': {
        primaryColor: string;
        secondaryColor: string;
    };
    "power-off": {
        primaryColor: "#91F6FF" | "#FFE394" | "#F2FDFF" | "#FF77D9" | "#FFE955" | "#84FFC4";
        secondaryColor: "#6741FF" | "#ED3929" | "#239DF9" | "#8040FF" | "#E48911" | "#00AD91";
    };
    "access-denied": {
        primaryColor: "#91F6FF" | "#FFE394" | "#F2FDFF" | "#FF77D9" | "#FFE955" | "#84FFC4";
        secondaryColor: "#6741FF" | "#ED3929" | "#239DF9" | "#8040FF" | "#E48911" | "#00AD91";
    };
    "no-files": {
        primaryColor: "#91F6FF" | "#FFE394" | "#F2FDFF" | "#FF77D9" | "#FFE955" | "#84FFC4";
        secondaryColor: "#6741FF" | "#ED3929" | "#239DF9" | "#8040FF" | "#E48911" | "#00AD91";
    };
    "no-media": {
        primaryColor: "#91F6FF" | "#FFE394" | "#F2FDFF" | "#FF77D9" | "#FFE955" | "#84FFC4";
        secondaryColor: "#6741FF" | "#ED3929" | "#239DF9" | "#8040FF" | "#E48911" | "#00AD91";
    };
    maintenance: {
        primaryColor: "#91F6FF" | "#FFE394" | "#F2FDFF" | "#FF77D9" | "#FFE955" | "#84FFC4";
        secondaryColor: "#6741FF" | "#ED3929" | "#239DF9" | "#8040FF" | "#E48911" | "#00AD91";
    };
    "no-favorites": {
        primaryColor: "#91F6FF" | "#FFE394" | "#F2FDFF" | "#FF77D9" | "#FFE955" | "#84FFC4";
        secondaryColor: "#6741FF" | "#ED3929" | "#239DF9" | "#8040FF" | "#E48911" | "#00AD91";
    };
    'no-data': {
        primaryColor: string;
        secondaryColor: string;
    };
    'signal-lost': {
        primaryColor: string;
        secondaryColor: string;
    };
    'awaiting-data': {
        primaryColor: string;
        secondaryColor: string;
    };
};
export interface DvEmptyIconProps {
    variant?: EmptyVariant;
    config?: Partial<BaseDvConfig & {
        size: number;
    }>;
    className?: string;
    label?: string;
}
export interface Paint {
    primary: string;
    secondary: string;
    rim: string;
    light: string;
    shade: string;
    glass: string;
    reflection: string;
    shine: string;
    pulse: string;
    well: string;
    intensity: number;
}
/** Independent, text-free SVG. Paint IDs are scoped so several palettes can share a page. */
export declare function DvEmptyIcon({ variant, config, className, label }: DvEmptyIconProps): import("react/jsx-runtime").JSX.Element;
