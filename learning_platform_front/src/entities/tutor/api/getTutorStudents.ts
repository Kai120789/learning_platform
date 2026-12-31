import { translate } from "@/shared/lib/translate"
import { createAsyncThunk } from "@reduxjs/toolkit"
import { $api } from "@/app/providers/storeProvider/config/api"
import axios from "axios"
import type { GetTutorStudentsRequest, GetTutorStudentsResponse } from "../types/types"

export async function fetchTutorStudents(
    {
        page,
        limit,
        search,
        interactedWithinDays,
        practiceId,
    }: GetTutorStudentsRequest & { practiceId?: number },
    signal: AbortSignal,
) {
    const { data } = await $api.get<GetTutorStudentsResponse>(
        `${import.meta.env.VITE_SERVER_ENDPOINT}/api/tutor/student`,
        {
            params: {
                page,
                limit,
                search,
                interacted_within_days: interactedWithinDays,
                practice_id: practiceId,
            },
            signal,
        },
    )
    return data
}

export const getTutorStudents = createAsyncThunk<
    GetTutorStudentsResponse,
    GetTutorStudentsRequest,
    { rejectValue: string }
>("getTutorStudents", async ({ page, limit, search, interactedWithinDays }, { rejectWithValue, signal }) => {
    try {
        const data = await fetchTutorStudents({ page, limit, search, interactedWithinDays }, signal)
        return {
            students: data?.students ?? [],
            count: data?.count ?? 0,
        }
    } catch (error) {
        if (axios.isAxiosError(error)) {
            return rejectWithValue(error.response?.data ?? error.message)
        }
        return rejectWithValue(translate("interface.errors.unknownError"))
    }
})
