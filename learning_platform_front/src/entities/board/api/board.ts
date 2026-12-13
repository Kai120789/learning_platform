import { translate } from "@/shared/lib/translate"
import { $api } from "@/app/providers/storeProvider/config/api"
import { createAsyncThunk } from "@reduxjs/toolkit"
import axios from "axios"
import type { BoardResponse, TutorBoardLimitResponse } from "../model/types"

function rejectMessage(error: unknown) {
    if (axios.isAxiosError(error)) {
        return error.response?.data ?? error.message
    }
    return translate("interface.errors.unknownError")
}

export async function uploadBoardMedia(boardId: number, files: File[], signal: AbortSignal) {
    const formData = new FormData()
    files.forEach((file) => formData.append("files", file))
    const response = await $api.post<string[]>(
        `${import.meta.env.VITE_SERVER_ENDPOINT}/api/board/media/${boardId}`,
        formData,
        { signal },
    )
    const ids = response.data
    if (!Array.isArray(ids) || ids.length !== files.length || ids.some(id => typeof id !== "string" || !id.trim())) {
        throw new Error("Invalid board media response")
    }
    return ids
}

export const getBoard = createAsyncThunk<
    BoardResponse,
    number,
    { rejectValue: string }
>(
    "getBoard",
    async (boardId, { rejectWithValue }) => {
        try {
            const response = await $api.get<BoardResponse>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/board/${boardId}`,
            )
            return response.data
        } catch (error) {
            return rejectWithValue(rejectMessage(error))
        }
    },
)

export const getTutorBoards = createAsyncThunk<
    BoardResponse[],
    void,
    { rejectValue: string }
>(
    "getTutorBoards",
    async (_, { rejectWithValue }) => {
        try {
            const response = await $api.get<BoardResponse[] | null>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/board`,
            )
            return response.data ?? []
        } catch (error) {
            return rejectWithValue(rejectMessage(error))
        }
    },
)

export const getTutorBoardLimit = createAsyncThunk<
    TutorBoardLimitResponse,
    void,
    { rejectValue: string }
>(
    "getTutorBoardLimit",
    async (_, { rejectWithValue }) => {
        try {
            const response = await $api.get<TutorBoardLimitResponse>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/tutor/board-limit`,
            )
            return response.data
        } catch (error) {
            return rejectWithValue(rejectMessage(error))
        }
    },
)

export const createBoard = createAsyncThunk<
    BoardResponse,
    { title: string },
    { rejectValue: string }
>(
    "createBoard",
    async ({ title }, { rejectWithValue }) => {
        try {
            const response = await $api.post<BoardResponse>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/board`,
                { title },
            )
            return response.data
        } catch (error) {
            return rejectWithValue(rejectMessage(error))
        }
    },
)

export const updateBoard = createAsyncThunk<
    BoardResponse,
    { boardId: number; title: string },
    { rejectValue: string }
>(
    "updateBoard",
    async ({ boardId, title }, { rejectWithValue }) => {
        try {
            const response = await $api.put<BoardResponse>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/board/${boardId}`,
                { title },
            )
            return response.data
        } catch (error) {
            return rejectWithValue(rejectMessage(error))
        }
    },
)

export const deleteBoard = createAsyncThunk<
    number,
    number,
    { rejectValue: string }
>(
    "deleteBoard",
    async (boardId, { rejectWithValue }) => {
        try {
            await $api.delete(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/board/${boardId}`,
            )
            return boardId
        } catch (error) {
            return rejectWithValue(rejectMessage(error))
        }
    },
)
