import type { ShapeType } from "@/entities/board/model/figureTypes"

type ShapePaths = {
    outline?: string
    details?: string
    hidden?: string
}

const rect = "M 3 3 H 97 V 97 H 3 Z"
const ellipse = "M 50 3 A 47 47 0 1 1 50 97 A 47 47 0 1 1 50 3 Z"
const diamond = "M 50 3 L 97 50 L 50 97 L 3 50 Z"
const parallelogram = "M 23 3 H 97 L 77 97 H 3 Z"
const document = "M 3 3 H 97 V 81 Q 74 67 50 83 T 3 94 Z"
const axes = "M 3 50 H 97 M 50 3 V 97 M 91 45 L 97 50 L 91 55 M 45 9 L 50 3 L 55 9"

export const numberLineTicks = [14, 32, 50, 68, 86]

const cube: ShapePaths = {
    outline: "M 5 31 L 31 5 H 95 V 69 L 69 95 H 5 Z",
    details: "M 5 31 H 69 V 95 M 69 31 L 95 5",
    hidden: "M 31 5 V 69 H 95 M 31 69 L 5 95",
}

export const shapePaths: Record<ShapeType, ShapePaths> = {
    RECT: { outline: rect },
    ROUNDED_RECT: { outline: "M 14 3 H 86 Q 97 3 97 14 V 86 Q 97 97 86 97 H 14 Q 3 97 3 86 V 14 Q 3 3 14 3 Z" },
    SQUARE: { outline: rect },
    ELLIPSE: { outline: ellipse },
    CIRCLE: { outline: ellipse },
    TRIANGLE: { outline: "M 50 3 L 97 97 H 3 Z" },
    RIGHT_TRIANGLE: { outline: "M 3 3 V 97 H 97 Z" },
    DIAMOND: { outline: diamond },
    PARALLELOGRAM: { outline: parallelogram },
    TRAPEZOID: { outline: "M 22 3 H 78 L 97 97 H 3 Z" },
    PENTAGON: { outline: "M 50 3 L 97 38 L 79 97 H 21 L 3 38 Z" },
    HEXAGON: { outline: "M 25 3 H 75 L 97 50 L 75 97 H 25 L 3 50 Z" },
    OCTAGON: { outline: "M 28 3 H 72 L 97 28 V 72 L 72 97 H 28 L 3 72 V 28 Z" },
    STAR: { outline: "M 50 3 L 63 35 L 97 36 L 71 59 L 80 94 L 50 74 L 20 94 L 29 59 L 3 36 L 37 35 Z" },
    CROSS: { outline: "M 35 3 H 65 V 35 H 97 V 65 H 65 V 97 H 35 V 65 H 3 V 35 H 35 Z" },
    CALLOUT: { outline: "M 12 3 H 88 Q 97 3 97 12 V 68 Q 97 77 88 77 H 43 L 23 97 V 77 H 12 Q 3 77 3 68 V 12 Q 3 3 12 3 Z" },
    ANGLE: { details: "M 5 10 L 5 93 H 97 M 5 70 A 23 23 0 0 1 28 93" },
    ARC: { details: "M 4 88 C 11 8 89 8 96 88" },
    SECTOR: { outline: "M 50 50 L 50 3 A 47 47 0 1 1 3 50 Z" },
    RING: { outline: ellipse + " M 50 26 A 24 24 0 1 0 50 74 A 24 24 0 1 0 50 26 Z" },
    COORDINATE_GRID: { details: axes, hidden: "M 3 25 H 97 M 3 75 H 97 M 25 3 V 97 M 75 3 V 97" },
    NUMBER_LINE: { details: ["M 3 50 H 97 M 92 44 L 97 50 L 92 56", ...numberLineTicks.map(x => `M ${x} 43 V 57`)].join(" ") },
    CUBE: cube,
    CUBOID: { outline: "M 3 26 L 25 7 H 97 V 75 L 75 93 H 3 Z", details: "M 3 26 H 75 V 93 M 75 26 L 97 7", hidden: "M 25 7 V 75 H 97 M 25 75 L 3 93" },
    PRISM: { outline: "M 5 95 L 28 38 L 54 5 L 96 65 L 69 95 Z", details: "M 28 38 L 69 95", hidden: "M 5 95 L 34 65 H 96 M 54 5 L 34 65" },
    PYRAMID: { outline: "M 49 4 L 96 78 L 66 96 L 4 80 Z", details: "M 49 4 L 66 96", hidden: "M 4 80 L 36 65 L 96 78 M 49 4 L 36 65" },
    CYLINDER: { outline: "M 6 19 A 44 14 0 0 1 94 19 V 81 A 44 14 0 0 1 6 81 Z", details: "M 6 19 A 44 14 0 0 0 94 19", hidden: "M 6 81 A 44 14 0 0 1 94 81" },
    CONE: { outline: "M 50 4 L 95 81 A 45 14 0 0 1 5 81 Z", hidden: "M 5 81 A 45 14 0 0 1 95 81" },
    SPHERE: { outline: ellipse, details: "M 3 50 A 47 13 0 0 0 97 50", hidden: "M 3 50 A 47 13 0 0 1 97 50 M 50 3 A 18 47 0 1 1 50 97" },
    PROCESS: { outline: rect },
    DECISION: { outline: diamond },
    TERMINATOR: { outline: "M 23 15 H 77 A 20 35 0 0 1 77 85 H 23 A 20 35 0 0 1 23 15 Z" },
    SUBPROCESS: { outline: rect, details: "M 16 3 V 97 M 84 3 V 97" },
    INPUT_OUTPUT: { outline: parallelogram },
    DOCUMENT: { outline: document },
    MULTI_DOCUMENT: { outline: "M 3 24 H 77 V 82 Q 61 74 43 85 T 3 96 Z", details: "M 13 24 V 13 H 87 V 74 L 77 77 M 24 13 V 3 H 97 V 65 L 87 69" },
    DELAY: { outline: "M 3 3 H 55 C 111 3 111 97 55 97 H 3 Z" },
    DATABASE: { outline: "M 6 19 A 44 16 0 0 1 94 19 V 81 A 44 16 0 0 1 6 81 Z", details: "M 6 19 A 44 16 0 0 0 94 19 M 6 50 A 44 16 0 0 0 94 50" },
    ON_PAGE_CONNECTOR: { outline: ellipse },
    OFF_PAGE_CONNECTOR: { outline: "M 3 3 H 97 V 65 L 50 97 L 3 65 Z" },
}
