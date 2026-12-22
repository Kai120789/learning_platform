package enum

type PracticeItemType string

const (
	Theory         PracticeItemType = "THEORY"           // Теоретический блок
	SelectOne      PracticeItemType = "SELECT_ONE"       // Выбор одного варианта ответа
	SelectMany     PracticeItemType = "SELECT_MANY"      // Выбор нескольких вариантов ответа
	TextInput      PracticeItemType = "TEXT_INPUT"       // Короткий текстовый ответ
	NumberInput    PracticeItemType = "NUMBER_INPUT"     // Числовой ответ
	OpenAnswer     PracticeItemType = "OPEN_ANSWER"      // Развернутый ответ с возможностью прикрепить файлы
	Matching       PracticeItemType = "MATCHING"         // Сопоставление пар
	FillGapsSelect PracticeItemType = "FILL_GAPS_SELECT" // Заполнение пропусков из списка вариантов
	FillGapsInput  PracticeItemType = "FILL_GAPS_INPUT"  // Заполнение пропусков вручную
	Ordering       PracticeItemType = "ORDERING"         // Расстановка элементов по порядку
	AudioAnswer    PracticeItemType = "AUDIO_ANSWER"     // Голосовой ответ
	Rating         PracticeItemType = "RATING"           // Оценка по шкале
)
