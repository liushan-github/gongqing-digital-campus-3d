/** Per-instance vector palette and motion parameters. All dimensions use viewBox units. */
export interface ArtProps {
    uid: string;
    p: string;
    s: string;
    ink: string;
    step: number;
    n: number;
    glow: number;
    animated: boolean;
    reverse: boolean;
    speed: number;
}
