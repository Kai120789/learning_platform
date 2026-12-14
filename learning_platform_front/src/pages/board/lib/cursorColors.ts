const cursorColors = [
    "#1746bd", "#bd2424", "#1a6e31", "#965600", "#7328a5",
    "#007786", "#a52965", "#44474e", "#c64d12", "#264578",
    "#657419", "#780e32", "#5a4634", "#2f6a58", "#5142be",
]

export function boardCursorColor(userId: number) {
    return cursorColors[userId % cursorColors.length]
}

export function boardCursorColors(userIds: number[]) {
    const participants = [...new Set(userIds)].sort((a, b) => a - b)
    return new Map(participants.map((id, index) => [
        id,
        cursorColors[index] ?? `hsl(${(index * 137.508) % 360} 75% 34%)`,
    ]))
}
