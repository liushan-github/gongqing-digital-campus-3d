import type { FrameArt } from './shared.js';
export declare const NEON_FRAMES: readonly [{
    readonly variant: "neon-warp";
    readonly name: "跃迁翼舱";
    readonly tags: readonly ["深空跃迁", "光翼", "太空", "飞船"];
    readonly description: "两组升力翼片沿面板上缘张开，分段引擎在底部收拢成一条明亮的航迹。";
    readonly config: {
        readonly title: "供能构成";
        readonly subtitle: "POWER MIX";
        readonly badge: "PWR";
        readonly primaryColor: "#66F5FF";
        readonly secondaryColor: "#2464FF";
        readonly backgroundColor: "#031631";
        readonly cornerSize: 22;
    };
    readonly sample: "holo-pie";
}, {
    readonly variant: "neon-quantum";
    readonly name: "量子冰棱";
    readonly tags: readonly ["量子晶格", "棱镜", "折射", "紫晶"];
    readonly description: "对角的晶簇切开紫色玻璃面，两束光线在晶体之间穿行。";
    readonly config: {
        readonly title: "节点分布";
        readonly subtitle: "NODE DISTRIBUTION";
        readonly badge: "QNT";
        readonly primaryColor: "#EEADFF";
        readonly secondaryColor: "#763CFF";
        readonly backgroundColor: "#190D35";
        readonly cornerSize: 24;
    };
    readonly sample: "bubble-field";
}, {
    readonly variant: "neon-biosphere";
    readonly name: "叶脉光合";
    readonly tags: readonly ["万物共生", "森林", "生态", "叶片"];
    readonly description: "透亮的叶片沿弧形轮廓生长，分叉脉络接入绿色光带，适合生态与能源数据。";
    readonly config: {
        readonly title: "分区碳汇";
        readonly subtitle: "CARBON SINKS";
        readonly badge: "CO₂";
        readonly primaryColor: "#A8FF91";
        readonly secondaryColor: "#00BA91";
        readonly backgroundColor: "#042321";
        readonly cornerSize: 26;
    };
    readonly sample: "twin-columns";
}, {
    readonly variant: "neon-fusion";
    readonly name: "熔核反应舱";
    readonly tags: readonly ["聚变熔芯", "反应堆", "合金", "工业"];
    readonly description: "合金扣件压住两侧的高温导管，炽热的散热鳍片排列在底部聚变核心两侧。";
    readonly config: {
        readonly title: "输出功率";
        readonly subtitle: "POWER OUTPUT";
        readonly badge: "CORE";
        readonly primaryColor: "#FFE493";
        readonly secondaryColor: "#FF6329";
        readonly backgroundColor: "#291411";
        readonly cornerSize: 14;
    };
    readonly sample: "power-dial";
}, {
    readonly variant: "neon-abyss";
    readonly name: "蓝鲸回声";
    readonly tags: readonly ["深海潜航", "声呐", "鲸鱼", "海洋"];
    readonly description: "鲸群穿过青蓝声呐波纹。细光沿海浪移动，圆角玻璃外沿映出水下光束。";
    readonly config: {
        readonly title: "海域波幅";
        readonly subtitle: "WAVE AMPLITUDE";
        readonly badge: "SEA";
        readonly primaryColor: "#75FFEE";
        readonly secondaryColor: "#1477FC";
        readonly backgroundColor: "#031933";
        readonly cornerSize: 28;
    };
    readonly sample: "strata-wave";
}, {
    readonly variant: "neon-velocity";
    readonly name: "极速尾翼";
    readonly tags: readonly ["极速赛道", "赛车", "赛旗", "速度"];
    readonly description: "斜切边框、电光红尾翼和方格旗帜组合出冲线动势，右侧速度标沿直轨逐级收窄。";
    readonly config: {
        readonly title: "车队进度";
        readonly subtitle: "TEAM PROGRESS";
        readonly badge: "LAP";
        readonly primaryColor: "#FFA6BB";
        readonly secondaryColor: "#FF174D";
        readonly backgroundColor: "#260B1D";
        readonly cornerSize: 22;
    };
    readonly sample: "pace-lanes";
}, {
    readonly variant: "neon-astrolabe";
    readonly name: "黄道星盘";
    readonly tags: readonly ["黄金星盘", "天文", "星座", "时钟"];
    readonly description: "黄铜弧尺环抱四角，星座与菱形光标沿细金线延伸，底部嵌入一枚罗盘星。";
    readonly config: {
        readonly title: "时段分布";
        readonly subtitle: "HOURLY PROFILE";
        readonly badge: "24H";
        readonly primaryColor: "#FFE8AD";
        readonly secondaryColor: "#C78940";
        readonly backgroundColor: "#1E1922";
        readonly cornerSize: 28;
    };
    readonly sample: "polar-clock";
}, {
    readonly variant: "neon-twin";
    readonly name: "孪生云城";
    readonly tags: readonly ["数字孪生", "等距", "楼群", "方块"];
    readonly description: "悬浮的方块楼群立在透视网格上，白银金属立柱沿面板边缘排布。";
    readonly config: {
        readonly title: "机柜占用";
        readonly subtitle: "RACK USAGE";
        readonly badge: "IDC";
        readonly primaryColor: "#D4EEFF";
        readonly secondaryColor: "#5093F7";
        readonly backgroundColor: "#0C1E38";
        readonly cornerSize: 18;
    };
    readonly sample: "voxel-matrix";
}];
export type NeonVariant = typeof NEON_FRAMES[number]['variant'];
export declare function NeonMark({ variant, p, s }: {
    variant: NeonVariant;
    p: string;
    s: string;
}): import("react/jsx-runtime").JSX.Element;
export declare function NeonArt(a: FrameArt): import("react/jsx-runtime").JSX.Element | null;
