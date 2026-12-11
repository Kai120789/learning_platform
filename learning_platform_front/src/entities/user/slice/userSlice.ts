import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { UserFullData, UserInfoResponse, UserSchema } from "../types/types"
import { getUserData } from "@/entities/user"
import { updateUserAvatar } from "@/entities/user"
import { updateUserInfo } from "@/entities/user"
import { updateUserSettings } from "@/entities/user"
import { updateUserTheme } from "@/entities/user"
import { login } from "@/features/LoginForm"
import { register } from "@/features/RegisterForm/api/register"
import { logout } from "@/widgets/dropdownMenu/api/logout"
import type { UserThemeEnum } from "@/shared/enums/user"

function mapUserInfo(
    info: UserInfoResponse,
    previous?: UserFullData["userInfo"],
): UserFullData["userInfo"] {
    return {
        name: info.name,
        surname: info.surname,
        patronymic: info.patronymic,
        tgLink: info.tg_username ?? info.tg_link ?? previous?.tgLink,
        city: info.city,
        about: info.about,
        avatar: info.avatar ?? previous?.avatar,
        gender: info.gender,
        birthDate: info.birth_date ? new Date(info.birth_date) : undefined,
    }
}

const initialState: UserSchema = {
    data: null,
    isAuth: false,
    isInitialized: false,
    isLoading: false,
    error: undefined
}

const userSlice = createSlice({
    name: "user",
    initialState,
    reducers: {
        setIsAuth: (state, action: PayloadAction<boolean>) => {
            state.isAuth = action.payload
        },
    },
    extraReducers: (builder) => {
        builder.addCase(getUserData.pending, (state) => {
            state.isLoading = true
            state.error = ""
        })
        builder.addCase(getUserData.rejected, (state, action) => {
            state.isLoading = false
            state.isInitialized = true
            state.isAuth = false
            state.error = action.payload as string
        })
        builder.addCase(getUserData.fulfilled, (state, action) => {
            state.isLoading = false
            state.isInitialized = true
            state.error = ""
            state.isAuth = true
            state.data = {
                user: {
                    userID: action.payload.user_id,
                    email: action.payload.email,
                    role: action.payload.role,
                    status: action.payload.status,
                },
                userInfo: mapUserInfo(action.payload.user_info),
                userSettings: {
                    is2FaEnabled: action.payload.user_settings.is_2_fa_enabled,
                    isNotificationsEnabled: action.payload.user_settings.is_notifications_enabled,
                    language: action.payload.user_settings.language,
                    theme: action.payload.user_settings.theme,
                },
            }
        })
        builder.addCase(updateUserInfo.fulfilled, (state, action) => {
            state.error = ""
            if (!state.data) return
            state.data.userInfo = mapUserInfo(action.payload, state.data.userInfo)
        })
        builder.addCase(updateUserAvatar.fulfilled, (state, action) => {
            state.error = ""
            if (!state.data) return
            state.data.userInfo.avatar = action.meta.arg
        })
        builder.addCase(updateUserSettings.pending, (state) => {
            state.isLoading = true
            state.error = ""
        })
        builder.addCase(updateUserSettings.rejected, (state, action) => {
            state.isLoading = false
            state.error = action.payload as string
        })
        builder.addCase(updateUserSettings.fulfilled, (state, action) => {
            if (!state.data) return
            state.data.userSettings = {
                is2FaEnabled: action.payload.is_2_fa_enabled,
                isNotificationsEnabled: action.payload.is_notifications_enabled,
                language: action.payload.language,
                theme: action.payload.theme || state.data.userSettings.theme,
            }
            state.isLoading = false
            state.error = ""
        })
        builder.addCase(updateUserTheme.pending, (state) => {
            state.isLoading = true
            state.error = ""
        })
        builder.addCase(updateUserTheme.rejected, (state, action) => {
            state.isLoading = false
            state.error = action.payload as string
        })
        builder.addCase(updateUserTheme.fulfilled, (state, action) => {
            if (!state.data) return
            state.data.userSettings.theme = action.meta.arg as UserThemeEnum
            state.isLoading = false
            state.error = ""
        })
        builder.addCase(login.pending, (state) => {
            state.isAuth = false
            state.isLoading = true
            state.error = ""
        })
        builder.addCase(login.rejected, (state, action) => {
            state.isAuth = false
            state.isLoading = false
            state.error = action.payload as string
        })
        builder.addCase(login.fulfilled, (state) => {
            state.isAuth = true
            state.isInitialized = true
            state.isLoading = true
            state.error = ""
        })
        builder.addCase(register.pending, (state) => {
            state.isAuth = false
            state.isLoading = true
            state.error = ""
        })
        builder.addCase(register.rejected, (state, action) => {
            state.isAuth = false
            state.isLoading = false
            state.error = action.payload as string
        })
        builder.addCase(register.fulfilled, (state) => {
            state.isAuth = true
            state.isInitialized = true
            state.isLoading = true
            state.error = ""
        })
        builder.addCase(logout.pending, (state) => {
            state.isAuth = false
            state.isLoading = true
            state.error = ""
        })
        builder.addCase(logout.rejected, (state, action) => {
            state.isAuth = false
            state.isLoading = false
            state.error = action.payload as string
        })
        builder.addCase(logout.fulfilled, (state) => {
            state.isAuth = false
            state.isLoading = true
            state.error = ""
            state.data = null
        })
    },
})

export const { actions: userActions, reducer: userReducer } = userSlice
