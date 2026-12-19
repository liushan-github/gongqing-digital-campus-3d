export interface MotionSpec {
    id: string;
    name: string;
    row: number;
    column: number;
    primaryColor: string;
    secondaryColor: string;
    progress: number;
    description: string;
}
export interface MotionDrawingProps {
    variant: string;
    uid: string;
    primaryColor: string;
    secondaryColor: string;
    progress: number;
    determinate: boolean;
    animated: boolean;
    animationSpeed: number;
}
