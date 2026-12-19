import type { DecorationConfig } from '../../types.js';
export declare const ORNAMENT_GROUPS: {
    core: string;
    signal: string;
    line: string;
};
export type OrnamentGroup = keyof typeof ORNAMENT_GROUPS;
interface Spec {
    variant: string;
    name: string;
    group: OrnamentGroup;
    description: string;
    tags: string[];
    config: Pick<DecorationConfig, 'primaryColor' | 'secondaryColor' | 'text' | 'subtext' | 'count'>;
}
export declare const NEON_ORNAMENTS: readonly [Spec & {
    variant: "art-warp";
}, Spec & {
    variant: "art-quantum";
}, Spec & {
    variant: "art-biosphere";
}, Spec & {
    variant: "art-fusion";
}, Spec & {
    variant: "art-abyss";
}, Spec & {
    variant: "art-velocity";
}, Spec & {
    variant: "art-astrolabe";
}, Spec & {
    variant: "art-twin";
}];
export declare const SHOWCASE_ORNAMENTS: readonly [Spec & {
    variant: "art-tempest";
}, Spec & {
    variant: "art-loong";
}, Spec & {
    variant: "art-glacier";
}, Spec & {
    variant: "art-synth";
}, Spec & {
    variant: "art-hivecore";
}, Spec & {
    variant: "art-emerald";
}];
export declare const ORNAMENTS: readonly [Spec & {
    variant: "art-tempest";
}, Spec & {
    variant: "art-loong";
}, Spec & {
    variant: "art-glacier";
}, Spec & {
    variant: "art-synth";
}, Spec & {
    variant: "art-hivecore";
}, Spec & {
    variant: "art-emerald";
}, Spec & {
    variant: "art-warp";
}, Spec & {
    variant: "art-quantum";
}, Spec & {
    variant: "art-biosphere";
}, Spec & {
    variant: "art-fusion";
}, Spec & {
    variant: "art-abyss";
}, Spec & {
    variant: "art-velocity";
}, Spec & {
    variant: "art-astrolabe";
}, Spec & {
    variant: "art-twin";
}, Spec & {
    variant: "aegis-crest";
}, Spec & {
    variant: "cloud-pavilion";
}, Spec & {
    variant: "relay-satellite";
}, Spec & {
    variant: "jade-hourglass";
}, Spec & {
    variant: "helix-strand";
}, Spec & {
    variant: "alarm-beacon";
}, Spec & {
    variant: "orbit-beacon";
}, Spec & {
    variant: "aurora-ribbon";
}, Spec & {
    variant: "prism-tag";
}, Spec & {
    variant: "laurel-crest";
}, Spec & {
    variant: "pulse-divider";
}, Spec & {
    variant: "corner-hud";
}, Spec & {
    variant: "hex-badge";
}, Spec & {
    variant: "mountain-ridge";
}, Spec & {
    variant: "data-ticker";
}, Spec & {
    variant: "radar-ring";
}, Spec & {
    variant: "flow-conduit";
}, Spec & {
    variant: "vector-flag";
}, Spec & {
    variant: "sky-dome";
}, Spec & {
    variant: "equalizer";
}, Spec & {
    variant: "title-wing";
}];
export type OrnamentVariant = typeof ORNAMENTS[number]['variant'];
export declare const ornamentSpec: (variant: string) => (Spec & {
    variant: "art-warp";
}) | (Spec & {
    variant: "art-quantum";
}) | (Spec & {
    variant: "art-biosphere";
}) | (Spec & {
    variant: "art-fusion";
}) | (Spec & {
    variant: "art-abyss";
}) | (Spec & {
    variant: "art-velocity";
}) | (Spec & {
    variant: "art-astrolabe";
}) | (Spec & {
    variant: "art-twin";
}) | (Spec & {
    variant: "art-tempest";
}) | (Spec & {
    variant: "art-loong";
}) | (Spec & {
    variant: "art-glacier";
}) | (Spec & {
    variant: "art-synth";
}) | (Spec & {
    variant: "art-hivecore";
}) | (Spec & {
    variant: "art-emerald";
}) | (Spec & {
    variant: "aegis-crest";
}) | (Spec & {
    variant: "cloud-pavilion";
}) | (Spec & {
    variant: "relay-satellite";
}) | (Spec & {
    variant: "jade-hourglass";
}) | (Spec & {
    variant: "helix-strand";
}) | (Spec & {
    variant: "alarm-beacon";
}) | (Spec & {
    variant: "orbit-beacon";
}) | (Spec & {
    variant: "aurora-ribbon";
}) | (Spec & {
    variant: "prism-tag";
}) | (Spec & {
    variant: "laurel-crest";
}) | (Spec & {
    variant: "pulse-divider";
}) | (Spec & {
    variant: "corner-hud";
}) | (Spec & {
    variant: "hex-badge";
}) | (Spec & {
    variant: "mountain-ridge";
}) | (Spec & {
    variant: "data-ticker";
}) | (Spec & {
    variant: "radar-ring";
}) | (Spec & {
    variant: "flow-conduit";
}) | (Spec & {
    variant: "vector-flag";
}) | (Spec & {
    variant: "sky-dome";
}) | (Spec & {
    variant: "equalizer";
}) | (Spec & {
    variant: "title-wing";
}) | undefined;
export declare function sceneDecorationLabels(variant: string, badge: string, moduleNumber: number): {
    text: string;
    subtext: string;
};
export declare function ornamentBox(variant: OrnamentVariant): {
    width: number;
    height: number;
};
export {};
