import { EmptyConfig, EmptyVariant } from '../types.js';
import { EMPTY_STATE_PALETTES } from './EmptyIcons.js';
export { EMPTY_STATE_PALETTES };
export declare const EMPTY_STATE_COPY: Record<EmptyVariant, Pick<EmptyConfig, 'title' | 'description' | 'code' | 'actionText'>>;
export declare const DEFAULT_EMPTY_CONFIG: EmptyConfig;
export interface DvEmptyStateProps {
    variant?: EmptyVariant;
    config?: Partial<EmptyConfig>;
    className?: string;
    onAction?: () => void;
}
export declare function DvEmptyState({ variant, config, className, onAction, }: DvEmptyStateProps): import("react/jsx-runtime").JSX.Element;
