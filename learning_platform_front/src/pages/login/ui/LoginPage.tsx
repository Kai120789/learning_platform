import { LoginForm } from "@/features/LoginForm"
import { AuthShell } from "@/widgets/authShell"

export default function LoginPage() {
    return (
        <AuthShell>
            <LoginForm />
        </AuthShell>
    )
}
