import { translate } from "@/shared/lib/translate"
import { createAsyncThunk } from "@reduxjs/toolkit"
import { $api } from "@/app/providers/storeProvider/config/api"
import axios from "axios"
import type { OneTutorResponse } from "../types/types"

export type GetOneTutorRequest = {
    tutorId: number
    purpose?: "profile" | "teaching"
}

export async function fetchTutorProfile(tutorId: number, signal?: AbortSignal) {
    const { data } = await $api.get<OneTutorResponse | null>(
        `${import.meta.env.VITE_SERVER_ENDPOINT}/api/tutor/${tutorId}`, { signal },
    )
    return data
}

export const getOneTutor = createAsyncThunk<
    OneTutorResponse,
    GetOneTutorRequest,
    { rejectValue: string }
>(
    "getOneTutor",
    async ({ tutorId }, { rejectWithValue }) => {
        try {
            const data = await fetchTutorProfile(tutorId)
            if (!data?.tutor_info?.tutor) {
                return rejectWithValue(translate("interface.errors.tutorNotFound"))
            }
            return data
        } catch (error) {
            if (axios.isAxiosError(error)) {
                return rejectWithValue(error.response?.data ?? error.message)
            }
            return rejectWithValue(translate("interface.errors.unknownError"))
        }
    }
)
