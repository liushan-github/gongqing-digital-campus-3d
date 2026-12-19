import type { ChartFrameConfig } from '../../types.js';
import type { AdvancedFrameVariant } from './catalog.js';
interface Props {
    variant: AdvancedFrameVariant;
    id: string;
    w: number;
    h: number;
    c: number;
    head: number;
    config: ChartFrameConfig;
}
export declare function FrameArtwork({ variant, id: instance, w, h, c, head, config }: Props): import("react/jsx-runtime").JSX.Element;
export {};
