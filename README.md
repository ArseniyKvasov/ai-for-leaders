# AI for Leaders

Сайт проекта **AI for Leaders** - площадки о том, как руководители применяют
искусственный интеллект в работе.

Каркас на Django: курс с разделами и подразделами.
Каждый подраздел - отдельная страница (`/m/<модуль>/<подраздел>/`).
В курсе есть первый модуль «Основы работы с ИИ» и раздел «Навыки» со сквозной практикой создания скилла для презентаций.

## Стек

- Python 3.14
- Django 6.0
- SQLite (по умолчанию)
- Шаблоны Django + обычный CSS, шрифт Montserrat подключён локально (`static/fonts`)

## Быстрый старт

```bash
cd ai-for-leaders
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Сайт откроется на <http://127.0.0.1:8000/> и перенаправит на первый модуль. Админка - на
<http://127.0.0.1:8000/admin/> (нужен суперпользователь:
`python manage.py createsuperuser`).

## Запуск в Docker

Нужны Docker Engine и Docker Compose v2. Если `.env` ещё нет, создайте его из примера. Если файл уже есть, добавьте в него недостающие переменные, сохранив существующие ключи:

```bash
cp .env.example .env  # только если .env ещё не существует
python3 -c 'import secrets; print(secrets.token_urlsafe(48))'
```

Скопируйте выведенное значение в `DJANGO_SECRET_KEY` в `.env`. Затем соберите образ и запустите сайт:

```bash
docker compose up --build -d
```

Сайт будет доступен на <http://127.0.0.1:8000/>. Compose при старте применяет миграции,
Gunicorn обслуживает Django, а WhiteNoise раздаёт собранные статические файлы. SQLite хранится
в постоянном Docker-томе `sqlite-data` и сохраняется между перезапусками контейнера.
На сервере укажите домен в `DJANGO_ALLOWED_HOSTS` (без `https://`); внешний порт задаётся
переменной `PORT`.

Остановить контейнеры, сохранив данные:

```bash
docker compose down
```

Чтобы удалить также SQLite-базу, используйте `docker compose down -v`.

## Структура

```
ai-for-leaders/
├── config/          # настройки проекта и корневые URL
├── core/            # приложение с главной страницей
├── templates/       # base.html, страницы модулей и подразделов
├── static/css/      # стили и @font-face
├── static/fonts/    # Montserrat (woff2, latin + кириллица)
├── static/js/       # интерактивные задания и практика
├── manage.py
└── requirements.txt
```

## Переменные окружения

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | dev-ключ | секретный ключ |
| `DJANGO_DEBUG` | `1` | `0` выключает DEBUG |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1,[::1]` | список хостов через запятую |
| `API_KEY` | - | API-ключ OpenCode Console для генерации кейсов |
| `BASE_URL` | `https://opencode.ai/inference/go/openai/v1` | базовый URL API |
| `MODEL` | `glm-5.3-flash` | модель для генерации кейсов |

Для генерации кейсов добавьте `API_KEY` в файл `.env` в корне проекта.
При необходимости `BASE_URL` и `MODEL` также можно переопределить в `.env`.

## Команды

```bash
python manage.py check      # проверка конфигурации
python manage.py test       # тесты
python manage.py migrate    # миграции
```
