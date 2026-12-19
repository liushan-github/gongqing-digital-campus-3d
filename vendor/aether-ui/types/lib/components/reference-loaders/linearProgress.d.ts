import type { MotionDrawingProps } from './types.js';
export declare const linearProgressStyles: readonly [{
    readonly id: "linear-progress-capsule";
    readonly name: "青色渐变胶囊";
    readonly row: 5;
    readonly column: 1;
    readonly primaryColor: "#63D1D9";
    readonly secondaryColor: "#238F9C";
    readonly progress: 75;
    readonly description: "圆角细框内填充连续的青色渐变，百分比固定在轨道正上方。";
}, {
    readonly id: "linear-progress-tick-flare";
    readonly name: "短刻度星点";
    readonly row: 5;
    readonly column: 2;
    readonly primaryColor: "#A8DFE3";
    readonly secondaryColor: "#427F80";
    readonly progress: 65;
    readonly description: "竖向短刻度在细框内逐格点亮，星点和百分比跟随进度。";
}, {
    readonly id: "linear-progress-cut-cells";
    readonly name: "切角分仓";
    readonly row: 6;
    readonly column: 1;
    readonly primaryColor: "#397FB6";
    readonly secondaryColor: "#244C75";
    readonly progress: 9;
    readonly description: "两端切角的细框内排列 55 个方格，顶部保留 LOADING 字样。";
}, {
    readonly id: "linear-progress-diagonal";
    readonly name: "冰蓝斜纹";
    readonly row: 6;
    readonly column: 2;
    readonly primaryColor: "#A9E2EE";
    readonly secondaryColor: "#26616F";
    readonly progress: 52;
    readonly description: "浅蓝斜纹在圆角填充区内移动，数值对齐当前进度端点。";
}, {
    readonly id: "linear-progress-amber-filament";
    readonly name: "琥珀细丝";
    readonly row: 7;
    readonly column: 1;
    readonly primaryColor: "#E6AB73";
    readonly secondaryColor: "#337E77";
    readonly progress: 38;
    readonly description: "青色发丝边框内是一条暖色渐变细线，末端带四向光芒。";
}, {
    readonly id: "linear-progress-light-beam";
    readonly name: "流星光束";
    readonly row: 7;
    readonly column: 2;
    readonly primaryColor: "#C8F2F5";
    readonly secondaryColor: "#40868D";
    readonly progress: 78;
    readonly description: "无框光束从暗到亮汇入白色星核，星核前方留有渐隐余光。";
}];
export declare function LinearProgressDrawing({ variant, primaryColor, secondaryColor, progress, animated, animationSpeed, uid, }: MotionDrawingProps): import("react/jsx-runtime").JSX.Element;
