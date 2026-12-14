export const shapeGroups = {
    basic: [
        "RECT", "ROUNDED_RECT", "SQUARE", "ELLIPSE", "CIRCLE", "TRIANGLE", "RIGHT_TRIANGLE",
        "DIAMOND", "PARALLELOGRAM", "TRAPEZOID", "PENTAGON", "HEXAGON", "OCTAGON", "STAR", "CROSS", "CALLOUT",
    ],
    geometry: [
        "ANGLE", "ARC", "SECTOR", "RING", "COORDINATE_GRID", "NUMBER_LINE", "CUBE",
        "CUBOID", "PRISM", "PYRAMID", "CYLINDER", "CONE", "SPHERE",
    ],
    flowchart: [
        "PROCESS", "DECISION", "TERMINATOR", "SUBPROCESS", "INPUT_OUTPUT", "DOCUMENT",
        "MULTI_DOCUMENT", "DELAY", "DATABASE", "ON_PAGE_CONNECTOR", "OFF_PAGE_CONNECTOR",
    ],
} as const

export const connectionFigures = ["ARROW", "DOUBLE_ARROW", "ELBOW_ARROW", "CURVED_ARROW"] as const
export type ShapeType = (typeof shapeGroups)[keyof typeof shapeGroups][number]
export type ConnectionFigure = (typeof connectionFigures)[number]
export type FigureType = ShapeType | ConnectionFigure

export function isConnectionFigure(figure?: FigureType): figure is ConnectionFigure {
    return connectionFigures.some(type => type === figure)
}
