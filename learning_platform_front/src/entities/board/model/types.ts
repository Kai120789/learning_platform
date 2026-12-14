import type { FigureType } from "./figureTypes"
export type { FigureType } from "./figureTypes"

export type Board = {
    id: number
    title: string
    tutorId: number
}

export type BoardResponse = {
    id: number
    title: string
    tutor_id: number
}

export type TutorBoardLimitResponse = {
    tutor_id: number
    board_limit: number
}

export type BoardSchema = {
    data: Board[] | null
    limit: number | null
    isLoading: boolean
    error?: string
}

export type BoardAction = "add" | "update" | "delete" | "snapshot" | "presence" | "cursor"

export type BoardItemType = "LINE" | "FIGURE" | "TEXT" | "IMAGE" | "FRAME"

export interface BoardPoint {
    left: number
    top: number
}

export interface BoardItem {
    object_id: string
    author_id: number
    type: BoardItemType
    left: number
    top: number
    width: number
    height: number
    z_index?: number
    angle: number
    frame_id?: string
    title?: string
    frame_title?: string
    figure_type?: FigureType
    points?: BoardPoint[]
    color?: string
    fill?: string
    stroke_width?: number
    text?: string
    font_size?: number
    image_url?: string
}

export interface BoardEnvelope {
    type: BoardAction
    board_id: number
    version: number
}

export interface SnapshotMessage {
    envelope: BoardEnvelope
    items: BoardItem[] | null
}

export interface AddMessage {
    envelope: BoardEnvelope
    item: BoardItem
}

export interface UpdateMessage {
    envelope: BoardEnvelope
    item: BoardItem
}

export interface DeleteMessage {
    envelope: BoardEnvelope
    object_ids: string[]
}

export interface PresenceMessage {
    envelope: BoardEnvelope
    user_ids: number[] | null
}

export type BoardCursorPosition = { x: number; y: number }

export interface BoardCursorUpdate {
    envelope: BoardEnvelope & { type: "cursor" }
    position: BoardCursorPosition | null
}

export interface BoardCursorMessage extends BoardCursorUpdate {
    user_id: number
}

export type BoardClientMessage = AddMessage | UpdateMessage | DeleteMessage

export type BoardSocketMessage = SnapshotMessage | BoardClientMessage | PresenceMessage | BoardCursorMessage
