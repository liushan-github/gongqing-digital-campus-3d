import { type ReactNode } from 'react';
import type { DecorationConfig } from '../types.js';
export declare const ADVANCED_SECTIONS: readonly [...({
    variant: `section-${"tempest" | "loong" | "glacier" | "synth" | "hivecore" | "emerald"}`;
    name: string;
    description: string;
    tags: string[];
    config: {
        text: string;
        subtext: string;
        primaryColor: string;
        secondaryColor: string;
        count: number;
        strokeWidth: number;
    };
} | {
    variant: `section-${"warp" | "quantum" | "biosphere" | "fusion" | "abyss" | "velocity" | "astrolabe" | "twin"}`;
    name: string;
    description: string;
    tags: string[];
    config: {
        text: string;
        subtext: string;
        primaryColor: "#66F5FF" | "#EEADFF" | "#A8FF91" | "#FFE493" | "#75FFEE" | "#FFA6BB" | "#FFE8AD" | "#D4EEFF";
        secondaryColor: "#2464FF" | "#763CFF" | "#00BA91" | "#FF6329" | "#1477FC" | "#FF174D" | "#C78940" | "#5093F7";
        count: number;
        strokeWidth: number;
    };
})[], {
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
}, {
    readonly variant: "section-prism";
    readonly name: "锋棱折带";
    readonly tags: readonly ["棱镜", "折翼", "玻璃"];
    readonly description: "多层折面叠出晶蓝尖角，细光沿折带下缘划过，适合分区概览。";
    readonly config: {
        readonly text: "城市运行态势";
        readonly subtext: "CITY OVERVIEW";
        readonly primaryColor: "#56F1FF";
        readonly secondaryColor: "#3466FF";
        readonly count: 11;
    };
}, {
    readonly variant: "section-turbine";
    readonly name: "涡轮仪表";
    readonly tags: readonly ["刻度", "风机", "工业"];
    readonly description: "环形刻度包围转动的叶轮，低位折线连接右侧指示条。";
    readonly config: {
        readonly text: "动力机组监测";
        readonly subtext: "POWER UNITS";
        readonly primaryColor: "#FFD180";
        readonly secondaryColor: "#F7752B";
        readonly count: 18;
    };
}, {
    readonly variant: "section-wave";
    readonly name: "声纹脉谱";
    readonly tags: readonly ["声波", "波形", "信号"];
    readonly description: "左侧声纹随节拍起落，右侧三道波形交叠，适合实时信号分析。";
    readonly config: {
        readonly text: "实时信号分析";
        readonly subtext: "LIVE SIGNAL";
        readonly primaryColor: "#52F9CD";
        readonly secondaryColor: "#2780FF";
        readonly count: 19;
    };
}, {
    readonly variant: "section-nova";
    readonly name: "星核双翼";
    readonly tags: readonly ["居中", "星芒", "双翼"];
    readonly description: "标题居中，两翼的细光向内汇聚，在双层星芒处形成亮点。";
    readonly config: {
        readonly text: "全域感知";
        readonly subtext: "GLOBAL INSIGHTS";
        readonly primaryColor: "#AFE5FF";
        readonly secondaryColor: "#8F60FC";
        readonly count: 9;
    };
}, {
    readonly variant: "section-reactor";
    readonly name: "悬浮晶体";
    readonly tags: readonly ["立方体", "立体", "晶格"];
    readonly description: "发光晶体悬在两层等距投影台面上，右侧晶格由实转虚。";
    readonly config: {
        readonly text: "算力资源分布";
        readonly subtext: "COMPUTING RESOURCES";
        readonly primaryColor: "#6EDCFF";
        readonly secondaryColor: "#9168FF";
        readonly count: 12;
    };
}, {
    readonly variant: "section-chevron";
    readonly name: "竞速箭阵";
    readonly tags: readonly ["速度", "交通", "箭头"];
    readonly description: "穿插的箭头与右侧加速线沿同一方向运动，适合交通流量与吞吐量。";
    readonly config: {
        readonly text: "交通流量排行";
        readonly subtext: "TRAFFIC RANKING";
        readonly primaryColor: "#FC9E74";
        readonly secondaryColor: "#E93365";
        readonly count: 8;
    };
}, {
    readonly variant: "section-orbit";
    readonly name: "环行星网";
    readonly tags: readonly ["星球", "经纬线", "航天"];
    readonly description: "倾斜的卫星轨道前后穿过经纬网球，光点落在外侧弧线。";
    readonly config: {
        readonly text: "卫星链路状态";
        readonly subtext: "SATELLITE LINKS";
        readonly primaryColor: "#7EC7FF";
        readonly secondaryColor: "#425CFF";
        readonly count: 14;
    };
}, {
    readonly variant: "section-cascade";
    readonly name: "聚流光纤";
    readonly tags: readonly ["右对齐", "光纤", "数据流"];
    readonly description: "多束曲线从左侧交汇成单一光束，右对齐文案适合大屏右翼。";
    readonly config: {
        readonly text: "数据接入统计";
        readonly subtext: "DATA INGESTION";
        readonly primaryColor: "#64FFC2";
        readonly secondaryColor: "#22A0CE";
        readonly count: 10;
    };
}, {
    readonly variant: "section-pipeline";
    readonly name: "储能导管";
    readonly tags: readonly ["能量管", "电池", "分段"];
    readonly description: "分段能量槽连接两侧端子，左边的闪电符号标识能源类指标。";
    readonly config: {
        readonly text: "储能调度";
        readonly subtext: "ENERGY DISPATCH";
        readonly primaryColor: "#C3FF7E";
        readonly secondaryColor: "#1CD8AB";
        readonly count: 22;
    };
}, {
    readonly variant: "section-sonar";
    readonly name: "深海声呐";
    readonly tags: readonly ["雷达", "声呐", "扫描"];
    readonly description: "扇形扫光掠过同心波纹和定位点，远端弧线呼应回声。";
    readonly config: {
        readonly text: "海域目标追踪";
        readonly subtext: "MARINE TRACKING";
        readonly primaryColor: "#46EDEF";
        readonly secondaryColor: "#168AB9";
        readonly count: 10;
    };
}, {
    readonly variant: "section-matrix";
    readonly name: "像素光栅";
    readonly tags: readonly ["点阵", "像素", "方格"];
    readonly description: "左侧发光方块组成悬浮菱形，右侧像素矩阵形成明暗相间的波峰。";
    readonly config: {
        readonly text: "网络负载";
        readonly subtext: "NETWORK LOAD";
        readonly primaryColor: "#CD9EFF";
        readonly secondaryColor: "#6F65FF";
        readonly count: 16;
    };
}, {
    readonly variant: "section-circuit";
    readonly name: "芯片总线";
    readonly tags: readonly ["电路", "引脚", "主板"];
    readonly description: "四路电路从芯片引脚连至接点，沿细铜线传递的高光适合设备状态栏。";
    readonly config: {
        readonly text: "边缘设备在线率";
        readonly subtext: "EDGE DEVICES";
        readonly primaryColor: "#6BD2FF";
        readonly secondaryColor: "#2088E0";
        readonly count: 12;
    };
}, {
    readonly variant: "section-horizon";
    readonly name: "日晕峰线";
    readonly tags: readonly ["居中", "山峦", "日出"];
    readonly description: "半轮日晕点亮两侧山脊与水面，标题留在中央暗部。";
    readonly config: {
        readonly text: "环境质量";
        readonly subtext: "ENVIRONMENT";
        readonly primaryColor: "#FFCE85";
        readonly secondaryColor: "#DA5F84";
        readonly count: 12;
    };
}, {
    readonly variant: "section-slices";
    readonly name: "切片阵列";
    readonly tags: readonly ["分片", "仪表", "条带"];
    readonly description: "叠起的透明切片与斜向分仓组成一条光带，适合工序和产能数据。";
    readonly config: {
        readonly text: "生产线效率";
        readonly subtext: "LINE EFFICIENCY";
        readonly primaryColor: "#A9D7FF";
        readonly secondaryColor: "#467CFF";
        readonly count: 13;
    };
}, {
    readonly variant: "section-compass";
    readonly name: "航向标尺";
    readonly tags: readonly ["居中", "导航", "标尺"];
    readonly description: "成对航向针从标尺中穿出，中央游标与双行标题共用中轴。";
    readonly config: {
        readonly text: "航线调度";
        readonly subtext: "NAVIGATION";
        readonly primaryColor: "#61FFE1";
        readonly secondaryColor: "#398AD8";
        readonly count: 21;
    };
}, {
    readonly variant: "section-ribbon";
    readonly name: "悬折旗帜";
    readonly tags: readonly ["右对齐", "旗帜", "飘带"];
    readonly description: "右端金属扣压住反折的渐变旗面，左端以双层燕尾收束。";
    readonly config: {
        readonly text: "重点项目进展";
        readonly subtext: "KEY PROJECTS";
        readonly primaryColor: "#FFA9C9";
        readonly secondaryColor: "#B04CE1";
        readonly count: 10;
    };
}];
type SectionVariant = (typeof ADVANCED_SECTIONS)[number]['variant'];
type Props = {
    variant: SectionVariant;
    config: DecorationConfig;
    children?: ReactNode;
    className?: string;
};
export declare function AdvancedSection({ variant, config, children, className }: Props): import("react/jsx-runtime").JSX.Element;
export {};
