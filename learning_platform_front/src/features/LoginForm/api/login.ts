import { translate } from "@/shared/lib/translate"
import { createAsyncThunk } from '@reduxjs/toolkit';
import type { LoginRequestDTO } from '..';
import { $api } from '@/app/providers/storeProvider/config/api';
import type { LoginResponseDTO } from '../types/types';
import axios from 'axios';

export const login = createAsyncThunk<
    LoginResponseDTO,
    LoginRequestDTO,
    { rejectValue: string }
>(
    'login',
    async (request: LoginRequestDTO, { rejectWithValue }) => {
        try {
            const response = await $api.post<LoginResponseDTO>(
                `${import.meta.env.VITE_SERVER_ENDPOINT}/api/auth/login`,
                request,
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