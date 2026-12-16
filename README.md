# To-Do List App with API Integration

Список задач, который хранит дела в браузере и работает с бесплатным [DummyJSON Todos API](https://dummyjson.com/docs/todos). Без сборки, без своего сервера и без API-ключа.

## Возможности

- Добавление, выполнение и удаление задач, кнопка **Clear completed**.
- **🎲 Idea** — случайная задача из API подставляется в поле ввода.
- **⬇ Import 5** — импорт пяти задач из API (повторы не добавляются).
- Изменения задач из API отправляются на сервер (`PATCH`, `DELETE`), новые задачи — через `POST /todos/add`.
- Задачи хранятся в `localStorage` и не пропадают после перезагрузки. При первом запуске список заполняется задачами из API.
- Индикатор загрузки и статус **API connected / API unavailable**.
- Понятные ошибки: нет интернета, API не ответил за 10 секунд, пустой ответ, слишком много запросов (429), ошибка сервера. Если API недоступно, задача всё равно сохраняется на устройстве.
- Удобно на телефоне и на компьютере.

Свои идеи (добавлены сверх задания):

- **Фильтры и прогресс**: All / Active / Done со счётчиками и полоса «3 of 7 done». Выбранный фильтр запоминается.
- **Важные задачи ★**: поднимаются в начало списка и выделяются цветом.
- **Копирование списка** в буфер обмена в виде `[x] задача`.

## Ссылки

- Сайт: https://erbol2910mus.github.io/todo-list-app/
- Макет Figma: https://www.figma.com/design/A9JEWOWpTIMMRvXjCLTz26/To-Do-List-App-with-API-Integration?node-id=1-23
- Презентация: https://erbol2910mus.github.io/todo-list-app/presentation.pdf
- Репозиторий: https://github.com/Erbol2910Mus/todo-list-app

## QR-коды

| Сайт | Макет Figma | Презентация |
|:---:|:---:|:---:|
| <img src="qr-site.png" width="200" alt="QR сайт"> | <img src="qr-figma.png" width="200" alt="QR Figma"> | <img src="qr-presentation.png" width="200" alt="QR презентация"> |

## Автор

Муслимов Эрбол, группа SCA-25A.
Ala-Too International University, курс Web Programming and Design (Frontend).

## Технологии

HTML, CSS, JavaScript (без фреймворков), Fetch API, async/await, AbortController, localStorage, Clipboard API, DummyJSON Todos API, GitHub Pages, GitHub Actions.

## Файлы

- `index.html` — разметка страницы;
- `normalize.css` — сброс стилей браузера;
- `style.css` — оформление и адаптив;
- `script.js` — запросы к API, список задач, фильтры, избранное, копирование;
- `presentation.pdf` — презентация;
- `qr-site.png`, `qr-figma.png`, `qr-presentation.png` — QR-коды;
- `.github/workflows/static.yml` — публикация на GitHub Pages.

## Как работает

1. `fetchJson()` делает запрос с таймаутом 10 секунд (AbortController) и превращает ошибки в понятные сообщения; `sendJson()` отправляет JSON методами POST / PATCH / DELETE.
2. `loadImport()` берёт 5 задач из API (`limit=5`, случайный `skip`) и добавляет новые в список.
3. `loadIdea()` получает случайную задачу и подставляет её текст в поле ввода.
4. `handleAdd()` добавляет задачу и отправляет её в API; при ошибке задача сохраняется только на устройстве.
5. `handleToggle()` и `handleDelete()` меняют задачу локально, а для задач из API вызывают `syncTask()` (PATCH / DELETE).
6. `handleImportant()` отмечает задачу звездой, `sortTasks()` ставит важные наверх, выполненные вниз.
7. `showTasks()` выводит список по фильтру, `createTaskItem()` создаёт одну строку, `showProgress()` обновляет счётчики и прогресс.
8. `handleFilterClick()`, `handleClearDone()`, `handleCopy()` — фильтр, очистка выполненных, копирование списка.
9. `loadFromStorage()` и `saveToStorage()` работают с `localStorage` в `try/catch`, поэтому сайт работает и без хранилища.
10. `checkApi()` проверяет связь с API при открытии страницы.

## Внешний API

[DummyJSON Todos](https://dummyjson.com/docs/todos) — бесплатно, без регистрации и ключа.

- `GET https://dummyjson.com/todos?limit=5&skip=10` — список задач.
  Ответ: `{ "todos": [{ "id": 1, "todo": "...", "completed": false, "userId": 152 }], "total": 254, "skip": 10, "limit": 5 }`
- `GET https://dummyjson.com/todos/random` — одна случайная задача `{ "id", "todo", "completed", "userId" }`.
- `GET https://dummyjson.com/todos?limit=1` — проверка связи при запуске.
- `POST https://dummyjson.com/todos/add` с телом `{ "todo": "...", "completed": false, "userId": 1 }` — возвращает задачу с новым `id`.
- `PATCH https://dummyjson.com/todos/{id}` с телом `{ "completed": true }` — возвращает обновлённую задачу.
- `DELETE https://dummyjson.com/todos/{id}` — возвращает задачу с `"isDeleted": true` и `deletedOn`.

Важно: DummyJSON только имитирует POST / PATCH / DELETE и ничего не сохраняет на сервере. Поэтому настоящий список хранится в `localStorage`.

## Как запустить локально

Нужен только браузер и интернет.

```bash
git clone https://github.com/Erbol2910Mus/todo-list-app.git
cd todo-list-app
python -m http.server 8000
```

Затем откройте `http://localhost:8000`. Можно и просто открыть `index.html` двойным щелчком.

## Публикация

При каждом push в ветку `main` GitHub Actions (`static.yml`) публикует сайт на GitHub Pages.
