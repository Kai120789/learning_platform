import { translate } from "@/shared/lib/translate"

const titleKeys = new Map([
    ["Математика профильная", "advancedMath"],
    ["Профильная математика", "profileMath"],
    ["Математика базовая", "basicMath"],
    ["Математика", "math"],
    ["Русский язык", "russian"],
    ["Физика", "physics"],
    ["Химия", "chemistry"],
    ["Биология", "biology"],
    ["Информатика", "computerScience"],
    ["Обществознание", "socialStudies"],
    ["История", "history"],
    ["География", "geography"],
    ["Литература", "literature"],
    ["Английский язык", "english"],
])

const typeKeys = new Map([
    ["ЕГЭ", "ege"],
    ["ОГЭ", "oge"],
    ["Повышение успеваемости", "improve"],
])

export function subjectTitle(title: string) {
    const key = titleKeys.get(title)
    return key ? translate(`catalogSubjects.titles.${key}`) : title
}

export function subjectType(type: string) {
    const key = typeKeys.get(type)
    return key ? translate(`catalogSubjects.types.${key}`) : type
}

export function subjectLabel(subject: { title: string; type: string }) {
    return `${subjectTitle(subject.title)} · ${subjectType(subject.type)}`
}
