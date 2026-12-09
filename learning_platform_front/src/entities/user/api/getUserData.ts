import { translate } from "@/shared/lib/translate"
import { createAsyncThunk } from '@reduxjs/toolkit';
import { $api } from '@/app/providers/storeProvider/config/api';
import type { UserDataResponse } from '../types/types';
import axios from 'axios';

export const getUserData = createAsyncThunk<
    UserDataResponse,
    void,
    { rejectValue: string }
>(
    'getUserData',
    async (_, { rejectWithValue }) => {
        try {
            const response = await $api.get<UserDataResponse>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/user/data`,
            )

            return response.data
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