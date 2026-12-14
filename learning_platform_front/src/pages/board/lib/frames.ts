import type { BoardItem } from "@/entities/board"
import { moveItem, paintOrder } from "./items"

export type FramePoint = { x: number; y: number }

export function getFrames(items: BoardItem[]) {
    return new Map(items.filter(item => item.type === "FRAME").map(item => [item.object_id, item]))
}

export function toWorld(item: BoardItem, frames: Map<string, BoardItem>): BoardItem {
    const frame = item.frame_id && frames.get(item.frame_id)
    return frame ? moveItem(item, frame.left, frame.top) : item
}

export function toStorage(item: BoardItem, items: BoardItem[], point?: FramePoint): BoardItem {
    if (item.type === "FRAME") return { ...item, frame_id: undefined, angle: 0 }

    const frames = getFrames(items)
    const frame = point
        ? paintOrder([...frames.values()]).reverse().find(candidate =>
            point.x >= candidate.left && point.x <= candidate.left + candidate.width
            && point.y >= candidate.top && point.y <= candidate.top + candidate.height)
        : item.frame_id ? frames.get(item.frame_id) : undefined

    return frame
        ? { ...moveItem(item, -frame.left, -frame.top), frame_id: frame.object_id }
        : { ...item, frame_id: undefined }
}

export function framePaintOrder(items: BoardItem[]) {
    const frames = getFrames(items)
    const children = new Map<string, BoardItem[]>()
    const roots: BoardItem[] = []
    for (const item of paintOrder(items)) {
        if (item.type !== "FRAME" && item.frame_id && frames.has(item.frame_id)) {
            const siblings = children.get(item.frame_id) ?? []
            siblings.push(item)
            children.set(item.frame_id, siblings)
        } else {
            roots.push(item)
        }
    }
    return roots.flatMap(item => [item, ...(children.get(item.object_id) ?? [])])
}
