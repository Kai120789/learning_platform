import { translate } from "@/shared/lib/translate"
import { createAsyncThunk } from "@reduxjs/toolkit"
import { $api } from "@/app/providers/storeProvider/config/api"
import axios from "axios"
import type { MaterialResponse } from "../types/types"

export const createMaterials = createAsyncThunk<
    MaterialResponse[],
    { folderID: number; files: File[]; onProgress?: (progress: number) => void },
    { rejectValue: string; rejectedMeta: { tooLarge: boolean } }
>(
    "createMaterials",
    async ({ folderID, files, onProgress }, { rejectWithValue, signal }) => {
        try {
            const formData = new FormData()
            files.forEach((file) => {
                formData.append("files", file)
            })

            const response = await $api.post<MaterialResponse[]>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/material/${folderID}`,
                formData,
                {
                    signal,
                    onUploadProgress: ({ progress }) => onProgress?.(progress ?? 0),
                },
            )
            return response.data ?? []
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const tooLarge = error.response?.status === 413
                const message = tooLarge ? translate("v2.materials.tooLarge") : error.response?.data ?? error.message
                return rejectWithValue(message, { tooLarge })
            }
            return rejectWithValue(translate("interface.errors.unknownError"), { tooLarge: false })
        }
    }
)
