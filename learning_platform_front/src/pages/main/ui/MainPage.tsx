import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserRole } from "@/entities/user"
import { UserRoleEnum } from "@/shared/enums/user"
import { InlineLoader } from "@/shared/ui/States"
import { StudentHome } from "./StudentHome"
import { TutorHome } from "./TutorHome"

export default function MainPage() {
    const role = useAppSelector(getUserRole)
    if (!role) return <InlineLoader className="min-h-[60vh]" />
    // Admin has every tutor capability; platform management lives under /admin.
    if (role === UserRoleEnum.ADMIN || role === UserRoleEnum.TUTOR) return <TutorHome />
    return <StudentHome />
}
