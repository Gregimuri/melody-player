# Оркестровый проигрыватель партитур

Веб-проигрыватель оркестровых партитур. Он читает LilyPond и обычные MIDI Type 0/1, затем исполняет каждую партию отдельным семплированным тембром GeneralUser GS.

Сайт: https://gregimuri.github.io/melody-player/

Плеер открывается пустым. Партитуру LilyPond или MIDI нужно загрузить самостоятельно.

## Запуск

```bash
npm install
npm run dev
```

Сборка для GitHub Pages использует базу `/melody-player/`. Локально откройте `http://127.0.0.1:4173/melody-player/` после `npm run build && npm run preview`. Проверка разбора партитуры: `npm test`.

После слияния в `main` workflow публикует сайт на https://gregimuri.github.io/melody-player/. В настройках репозитория источником GitHub Pages должен быть GitHub Actions.

## Что можно загрузить

- `.ly` — партитура с партиями `\new Staff` / `\new DrumStaff` и именами `instrumentName`. Поддерживаются `\relative`, длительности, паузы, `R1*8`, `\repeat unfold`, `\tuplet`, `\tempo`, `\drummode`, аккорды и динамика.
- Имена партий вроде `fl1` и ссылки на музыку без обратной косой черты тоже читаются.
- `.mid` / `.midi` — партии берутся из дорожек и каналов, тембр — из Program Change.

Интерфейс на русском: загрузка, пуск, пауза, стоп, перемотка, громкость, темп, выключение и соло партий.
