export type Person = { id: number; name: string; surname: string; tgUsername?: string | null }

export function formatPersonName(person: Person | undefined, id: number, fallback: string) {
    if (!person) return `${fallback} #${id}`
    return [person.name, person.surname].filter(Boolean).join(" ") || `${fallback} #${id}`
}

export function formatPersonShort(person: Person | undefined, id: number, fallback: string) {
    if (!person) return `${fallback} #${id}`
    const surnameInitial = person.surname ? ` ${person.surname[0]}.` : ""
    return `${person.name}${surnameInitial}`.trim() || `${fallback} #${id}`
}

export function personInitials(person: Person | undefined) {
    if (!person) return "?"
    return `${person.name?.[0] ?? ""}${person.surname?.[0] ?? ""}`.toUpperCase() || "?"
}
