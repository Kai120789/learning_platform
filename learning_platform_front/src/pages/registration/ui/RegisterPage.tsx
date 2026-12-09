import { RegisterForm } from "@/features/RegisterForm"
import { AuthShell } from "@/widgets/authShell"

export default function RegisterPage() {
    return (
        <AuthShell>
            <RegisterForm />
        </AuthShell>
    )
}
