import type { FrameArt } from './shared.js';
export declare const PRISM_FRAMES: readonly [{
    readonly variant: "prism-tempest";
    readonly name: "脉冲电网";
    readonly tags: readonly ["磁暴雷霆", "电力", "机械", "闪电"];
    readonly description: "双侧电极锁紧嵌板，交错折线与蓝紫电弧沿着顶栏和底部导体穿行。";
    readonly config: {
        readonly title: "电压波动";
        readonly subtitle: "VOLTAGE RANGE";
        readonly badge: "V";
        readonly primaryColor: "#91F6FF";
        readonly secondaryColor: "#6741FF";
        readonly backgroundColor: "#0B1039";
        readonly cornerSize: 21;
    };
    readonly sample: "range-beam";
}, {
    readonly variant: "prism-loong";
    readonly name: "丹阙流云";
    readonly tags: readonly ["赤金龙脉", "国风", "回纹", "朱漆"];
    readonly description: "赤色漆面配重檐金线，云纹衬托日轮，四角嵌入贯穿式回纹与小金钉。";
    readonly config: {
        readonly title: "文化客流";
        readonly subtitle: "VISITOR PROFILE";
        readonly badge: "文旅";
        readonly primaryColor: "#FFE394";
        readonly secondaryColor: "#ED3929";
        readonly backgroundColor: "#321118";
        readonly cornerSize: 15;
    };
    readonly sample: "jade-fan";
}, {
    readonly variant: "prism-glacier";
    readonly name: "极昼冰原";
    readonly tags: readonly ["极地冰川", "冰川", "雪线", "雪山"];
    readonly description: "雪线在玻璃边缘起伏，山峰投下淡蓝阴影，角部的冰晶折射出明亮切面。";
    readonly config: {
        readonly title: "冰层剖面";
        readonly subtitle: "ICE PROFILE";
        readonly badge: "ICE";
        readonly primaryColor: "#F2FDFF";
        readonly secondaryColor: "#239DF9";
        readonly backgroundColor: "#071F3C";
        readonly cornerSize: 27;
    };
    readonly sample: "ridge-lines";
}, {
    readonly variant: "prism-synth";
    readonly name: "落日电台";
    readonly tags: readonly ["霓虹音浪", "霓虹", "棕榈", "日落"];
    readonly description: "分层日落和霓虹都市点亮弧形顶栏，两侧音轨刻度延伸到底部透视网格。";
    readonly config: {
        readonly title: "声道振幅";
        readonly subtitle: "STEREO PULSE";
        readonly badge: "L/R";
        readonly primaryColor: "#FF77D9";
        readonly secondaryColor: "#8040FF";
        readonly backgroundColor: "#1C0D37";
        readonly cornerSize: 26;
    };
    readonly sample: "stereo-pulse";
}, {
    readonly variant: "prism-hivecore";
    readonly name: "蜂窝机匣";
    readonly tags: readonly ["钛金蜂巢", "机甲", "蜂窝", "六边形"];
    readonly description: "黑钛金属压条、蜂窝通风孔与斜向警示纹形成工业外壳，两侧卡扣带有金色紧固件。";
    readonly config: {
        readonly title: "单元负载";
        readonly subtitle: "CELL LOAD";
        readonly badge: "HUB";
        readonly primaryColor: "#FFE955";
        readonly secondaryColor: "#E48911";
        readonly backgroundColor: "#15171E";
        readonly cornerSize: 16;
    };
    readonly sample: "hex-load";
}, {
    readonly variant: "prism-emerald";
    readonly name: "翡翠轨道舱";
    readonly tags: readonly ["翡翠星环", "天体", "轨迹", "星空"];
    readonly description: "双曲线边缘模拟舷窗轮廓，带环行星掠过星图，发光节点沿轨迹移动。";
    readonly config: {
        readonly title: "轨道里程";
        readonly subtitle: "ORBIT DISTANCE";
        readonly badge: "KM";
        readonly primaryColor: "#84FFC4";
        readonly secondaryColor: "#00AD91";
        readonly backgroundColor: "#001E22";
        readonly cornerSize: 29;
    };
    readonly sample: "orbit-rank";
}];
export type PrismVariant = typeof PRISM_FRAMES[number]['variant'];
export declare function PrismMark({ variant, p, s }: {
    variant: PrismVariant;
    p: string;
    s: string;
}): import("react/jsx-runtime").JSX.Element;
export declare function PrismArt(a: FrameArt): import("react/jsx-runtime").JSX.Element | null;
