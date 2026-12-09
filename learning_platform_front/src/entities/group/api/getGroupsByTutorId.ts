import { translate } from "@/shared/lib/translate"
import { createAsyncThunk } from '@reduxjs/toolkit';
import { $api } from '@/app/providers/storeProvider/config/api';
import axios from 'axios';
import type { GroupResponse } from '../types/types';

export const getGroupsByTutorId = createAsyncThunk<
    GroupResponse[],
    void,
    { rejectValue: string }
>(
    'getGroupsByTutorId',
    async (_, { rejectWithValue }) => {
        try {
            const response = await $api.get<GroupResponse[]>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/group/tutor`,
            )

            return response.data ?? []
        } catch (error) {
            if (axios.isAxiosError(error)) {
                return rejectWithValue(
                    error.response?.data ?? error.message
                );
            }

            return rejectWithValue(translate("interface.errors.unknownError"));
        }
    }
)