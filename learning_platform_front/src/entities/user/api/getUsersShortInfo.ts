import { $api } from "@/app/providers/storeProvider/config/api"
import type { UserShortInfo } from "../types/types"

export async function getUsersShortInfo(userIDs: number[]) {
    const response = await $api.post<UserShortInfo[] | null>(
        `${import.meta.env.VITE_SERVER_ENDPOINT}/api/user/board`,
        { user_ids: userIDs },
    )
    return response.data ?? []
}
