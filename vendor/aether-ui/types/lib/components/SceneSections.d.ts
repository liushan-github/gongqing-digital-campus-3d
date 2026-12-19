import type { CSSProperties, ReactNode } from 'react';
export declare const SCENE_SECTIONS: readonly [{
    readonly variant: "section-sentinel";
    readonly name: "晶盾蜂巢";
    readonly tags: readonly ["盾牌", "蜂窝", "安全"];
    readonly description: "双层晶盾与斜切金属面板相扣，末端的六边形网格依次点亮。";
    readonly config: {
        readonly text: "安全防护态势";
        readonly subtext: "SECURITY CENTER";
        readonly primaryColor: "#74F8FF";
        readonly secondaryColor: "#1E76FF";
        readonly count: 14;
    };
}, {
    readonly variant: "section-suspension";
    readonly name: "金索长桥";
    readonly tags: readonly ["居中", "桥梁", "交通"];
    readonly description: "桥塔、悬索与金色倒影在标题两侧展开，光点沿桥面缓缓移动。";
    readonly config: {
        readonly text: "桥隧运行监测";
        readonly subtext: "BRIDGE MONITOR";
        readonly primaryColor: "#FFE5A2";
        readonly secondaryColor: "#F89130";
        readonly count: 15;
    };
}, {
    readonly variant: "section-helix";
    readonly name: "双链螺旋";
    readonly tags: readonly ["生命科学", "医疗", "基因"];
    readonly description: "折射出冷光的十字徽记配合交错双链，适合展示医疗和健康指标。";
    readonly config: {
        readonly text: "医疗资源分布";
        readonly subtext: "HEALTHCARE";
        readonly primaryColor: "#76FFE4";
        readonly secondaryColor: "#1A9CDB";
        readonly count: 20;
    };
}, {
    readonly variant: "section-terrace";
    readonly name: "立体楼群";
    readonly tags: readonly ["城市", "楼宇", "园区"];
    readonly description: "等距投影楼群立在发光地块上，远处的建筑轮廓与灯光在右侧延展。";
    readonly config: {
        readonly text: "园区资产总览";
        readonly subtext: "CAMPUS ASSETS";
        readonly primaryColor: "#93DFFF";
        readonly secondaryColor: "#7165F4";
        readonly count: 16;
    };
}, {
    readonly variant: "section-tide";
    readonly name: "碧海流珠";
    readonly tags: readonly ["右对齐", "水滴", "水务"];
    readonly description: "玻璃水滴悬在同心涟漪上方，左侧翻卷的海浪以细密弧线衔接标题。";
    readonly config: {
        readonly text: "水资源调度";
        readonly subtext: "WATER SUPPLY";
        readonly primaryColor: "#7AFAFF";
        readonly secondaryColor: "#007FEA";
        readonly count: 13;
    };
}, {
    readonly variant: "section-aperture";
    readonly name: "光圈胶片";
    readonly tags: readonly ["视频", "镜头", "影像"];
    readonly description: "镜头叶片围拢蓝紫色高光，胶片齿孔与取景角框勾勒出影像标题栏。";
    readonly config: {
        readonly text: "视频巡检";
        readonly subtext: "VISUAL INSPECTION";
        readonly primaryColor: "#FFA2BC";
        readonly secondaryColor: "#C64EFA";
        readonly count: 14;
    };
}, {
    readonly variant: "section-lotus";
    readonly name: "玉莲云纹";
    readonly tags: readonly ["居中", "新中式", "文旅"];
    readonly description: "对称莲瓣配以回卷祥云和垂珠，适合文旅、展馆和文化专题。";
    readonly config: {
        readonly text: "文旅客流分析";
        readonly subtext: "CULTURE & TRAVEL";
        readonly primaryColor: "#FFE2A1";
        readonly secondaryColor: "#19BFAD";
        readonly count: 10;
    };
}, {
    readonly variant: "section-airmail";
    readonly name: "折纸航迹";
    readonly tags: readonly ["右对齐", "航运", "物流"];
    readonly description: "银蓝色纸飞机从折叠信封中升起，点划航迹连接沿途站点。";
    readonly config: {
        readonly text: "物流配送进度";
        readonly subtext: "PARCEL ROUTES";
        readonly primaryColor: "#91EDFF";
        readonly secondaryColor: "#4982FF";
        readonly count: 11;
    };
}];
type SceneVariant = (typeof SCENE_SECTIONS)[number]['variant'];
export type Brushes = {
    id: string;
    w: number;
    n: number;
    pen: number;
    hair: number;
    p: string;
    s: string;
    glass: string;
    face: string;
    wire: string;
    light: string;
    glow: string;
    repeat: (size: number, draw: (i: number) => ReactNode) => ReactNode;
    pulse: (index?: number, period?: number) => CSSProperties | undefined;
    spin: (x: number, y: number, seconds: number) => CSSProperties | undefined;
    travel: (path: string, seconds?: number, length?: number) => ReactNode;
    pair: (art: ReactNode) => ReactNode;
    flare: (x: number, y: number, rx: number, ry: number) => ReactNode;
};
export declare function drawSceneSection(variant: SceneVariant, b: Brushes): {
    art: ReactNode;
    left: number;
    right: number;
    align?: 'right' | 'center';
    mid?: number;
};
export {};
