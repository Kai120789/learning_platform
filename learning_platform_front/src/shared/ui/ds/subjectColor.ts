/** Each subject gets a stable colour slot 1..5 (always paired with text, never colour alone). */
export function subjectSlot(subjectId?: number | null) {
    return (((subjectId ?? 1) - 1) % 5 + 5) % 5 + 1
}

export function subjectColor(id?: number | null) {
    return `var(--subj-${subjectSlot(id)})`
}
