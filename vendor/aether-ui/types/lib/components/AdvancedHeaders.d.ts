import type { HeaderFrameConfig } from '../types.js';
import { NEON_HEADERS } from './NeonHeaders.js';
import { SHOWCASE_HEADERS } from './ShowcaseHeaders.js';
export { NEON_HEADERS, SHOWCASE_HEADERS };
export declare const ADVANCED_HEADERS: readonly [{
    variant: "tempest";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "loong";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "glacier";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "synth";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "hivecore";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "emerald";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "warp";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "quantum";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "biosphere";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "fusion";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "abyss";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "velocity";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "astrolabe";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    variant: "twin";
    name: string;
    tags: string[];
    description: string;
    config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "harbor-span";
    readonly name: "跨海长虹";
    readonly tags: readonly ["大桥", "交通", "滨江", "建筑"];
    readonly description: "两座斜拉桥横跨江面，塔顶航标和车流光带映入水中。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "fire-plume";
    readonly name: "赤焰凤翎";
    readonly tags: readonly ["凤凰", "羽翼", "庆典", "赛事"];
    readonly description: "层叠的火色长羽向两端舒展，金色羽轴在中央汇入火焰徽记。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "iris-array";
    readonly name: "光圈双瞳";
    readonly tags: readonly ["镜头", "光圈", "视觉", "机械"];
    readonly description: "两组精密光学镜头嵌入金属滑轨，快门叶片与校准刻度反向旋转。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "wind-valley";
    readonly name: "风光绿谷";
    readonly tags: readonly ["风电", "光伏", "新能源", "风机"];
    readonly description: "风机沿着绿色山脊错落排布，脚下的光伏板以透视网格汇向远方。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "palace-gold";
    readonly name: "金阙云檐";
    readonly tags: readonly ["古建", "国风", "宫殿", "文旅"];
    readonly description: "两重飞檐配合斗拱与金色柱廊，云纹和菱花边饰勾勒古城夜景。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "polar-range";
    readonly name: "冰川极夜";
    readonly tags: readonly ["山峰", "极光", "雪山", "生态"];
    readonly description: "星空与极光下的冰峰由明暗切面构成，远近山脉在谷底衔接成一线。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "cloud-aisle";
    readonly name: "算力深廊";
    readonly tags: readonly ["机房", "机柜", "服务器", "数据中心"];
    readonly description: "机柜按透视深度依次展开，指示灯、机架与地面导光槽构成数据中心通道。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "express-rail";
    readonly name: "银梭快线";
    readonly tags: readonly ["列车", "高铁", "站台", "轨道"];
    readonly description: "左侧流线型列车驶入站台，右侧穹顶桁架与透视铁轨呼应。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "aurora-crown";
    readonly name: "极光晶冠";
    readonly tags: readonly ["折翼", "晶面", "城市"];
    readonly description: "多层晶面在两侧折起，中央用一道冰蓝亮边和悬浮晶石收口。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "solar-eclipse";
    readonly name: "日冕环轨";
    readonly tags: readonly ["环形", "星球", "轨道"];
    readonly description: "日冕从水平线后升起，弧形刻度、环轨和两颗卫星呼应。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "vector-drive";
    readonly name: "矢量引擎";
    readonly tags: readonly ["速度", "箭羽", "交通"];
    readonly description: "透视箭羽沿着双层轨道向内汇集，切面和短光带构成速度感。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "tidal-glass";
    readonly name: "潮汐流光";
    readonly tags: readonly ["流线", "波浪", "海洋"];
    readonly description: "两道半透明波带在标题下交汇，柔光沿曲线掠过水面。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "atlas-grid";
    readonly name: "星图经纬";
    readonly tags: readonly ["地球", "经纬线", "航线"];
    readonly description: "弧面经纬网铺在地平线上，航线跨越节点连接两侧。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "ion-circuit";
    readonly name: "离子回路";
    readonly tags: readonly ["芯片", "电路", "算力"];
    readonly description: "带有焊盘的多层线路接入中心芯片，两侧走线交替点亮。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "split-matrix";
    readonly name: "数据折屏";
    readonly tags: readonly ["左对齐", "非对称", "矩阵"];
    readonly description: "左侧标题由斜切玻璃片托起，右侧由细条、点阵和折线构成。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "pulse-wave";
    readonly name: "脉冲声场";
    readonly tags: readonly ["声波", "频谱", "通信"];
    readonly description: "疏密变化的频谱两翼与一条连续的脉冲曲线组成通信仪表。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "skyline";
    readonly name: "云端城影";
    readonly tags: readonly ["城市", "天际线", "楼宇"];
    readonly description: "两岸楼群和灯塔在中央留出天际线，地面倒映点点灯光。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "golden-arc";
    readonly name: "金弧礼序";
    readonly tags: readonly ["放射", "典礼", "几何"];
    readonly description: "双层金弧衬托中央菱形徽饰，细密放射线形成扇面。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "flight-deck";
    readonly name: "航电仪表";
    readonly tags: readonly ["仪表", "标尺", "航空"];
    readonly description: "双侧航姿仪、水平标尺和三角指示针组合成飞行仪表盘。";
    readonly config: Partial<HeaderFrameConfig>;
}, {
    readonly variant: "prism-array";
    readonly name: "棱镜列阵";
    readonly tags: readonly ["棱镜", "立体", "光学"];
    readonly description: "错落的三棱镜折射出两束光，半透明晶格在标题两侧展开。";
    readonly config: Partial<HeaderFrameConfig>;
}];
export type AdvancedHeaderVariant = typeof ADVANCED_HEADERS[number]['variant'];
interface ArtworkProps {
    width: number;
    titleWidth: number;
    config: HeaderFrameConfig;
    variant: AdvancedHeaderVariant;
}
export declare function AdvancedHeaderArtwork({ width, titleWidth, config, variant }: ArtworkProps): import("react/jsx-runtime").JSX.Element;
