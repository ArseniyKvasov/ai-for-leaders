import json
import os
import uuid
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.http import Http404, JsonResponse
from django.http import FileResponse
from django.shortcuts import redirect, render
from django.urls import reverse
from django.views.decorators.http import require_POST
from pathlib import Path

MODULES = [
    {
        "num": "01",
        "title": "Основы работы с ИИ",
        "sections": [
            {
                "title": "Принципы работы LLM",
                "intro": (
                    "Чтобы осознанно делегировать задачи ИИ, нужно понимать, как он "
                    "устроен: почему модель «придумывает» ответы, что такое токены и "
                    "контекстное окно, когда она рассуждает, а когда вызывает "
                    "инструменты - и где проходит граница допустимого при работе с "
                    "данными банка."
                ),
                "subs": [
                    {"slug": "kak-llm-generiruet-otvety", "title": "Как LLM генерирует ответы"},
                    {"slug": "obuchenie-i-istochniki-znaniy", "title": "Обучение моделей и источники знаний"},
                    {"slug": "tokeny-i-kontekstnoe-okno", "title": "Токены и контекстное окно"},
                    {"slug": "rassuzhdayushchie-modeli", "title": "Рассуждающие модели"},
                    {"slug": "ispolzovanie-instrumentov", "title": "Использование инструментов"},
                    {"slug": "ogranicheniya-i-bezopasnost", "title": "Ограничения и безопасность"},
                    {"slug": "praktika-rabochiy-den", "title": "Практика. Разложите свой рабочий день"},
                ],
            },
        ],
    },
    {
        "num": "02",
        "title": "Навыки",
        "sections": [
            {
                "title": "Скилл для презентаций",
                "intro": "Соберите скилл в Codex и примените его дважды: сначала защитите проект перед руководителем, затем представьте одобренный проект команде.",
                "subs": [
                    {"slug": "vybor-shablona", "title": "Выберите шаблон"},
                    {"slug": "sozdanie-skilla", "title": "Создайте скилл"},
                    {"slug": "pervaya-proverka", "title": "Презентация руководителю"},
                    {"slug": "novyy-chat-novaya-zadacha", "title": "Презентация команде"},
                    {"slug": "sravnenie-stiley", "title": "Другие задачи и каталоги скиллов"},
                ],
            },
        ],
    },
    {
        "num": "03",
        "title": "Инструменты",
        "sections": [
            {
                "title": "Подберите инструменты для своего кейса",
                "intro": "Познакомьтесь с инструментами для поиска, работы с файлами, анализа и действий в системах. Разберите, что каждый принимает и отдаёт, а затем спланируйте набор для своего кейса.",
                "subs": [
                    {"slug": "obzor-instrumentov", "title": "Overview инструментов"},
                    {"slug": "rabota-s-faylami", "title": "Работа с файлами"},
                    {"slug": "raschety-i-tablicy", "title": "Code Interpreter и таблицы"},
                    {"slug": "deystviya-v-sistemah", "title": "Коннекторы и MCP"},
                    {"slug": "rag", "title": "RAG: поиск по базе знаний"},
                    {"slug": "instrumenty-dlya-keysa", "title": "Спланируйте набор tools"},
                ],
            },
        ],
    },
    {
        "num": "04",
        "title": "Проект",
        "sections": [],
        "project_case": {
            "title": "Разбор спорного списания",
            "description": "Специалист клиентского сервиса получает обращение по спорному списанию. Чтобы разобраться, ему нужно изучить историю контактов, найти актуальное правило во внутренних инструкциях и сверить операцию со статусом проверки. ИИ-ассистент должен собрать подтверждённые факты, подготовить черновик ответа клиенту или задачу профильной команде. Специалист проверяет результат и решает, что отправить.",
        },
    },
    {
        "num": "05",
        "title": "Примеры ИИ-агентов",
        "sections": [
            {
                "title": "ИИ-агенты в работе",
                "intro": "Посмотрите, как ИИ-ассистенты и агенты помогают в образовании, финансах и дизайне: какие задачи берут на себя, с какими данными работают и где остаётся человек.",
                "subs": [
                    {"slug": "obrazovanie", "title": "Образование"},
                    {"slug": "finansy", "title": "Финансы"},
                    {"slug": "dizayn", "title": "Дизайн"},
                ],
            },
        ],
    },
]


def _project_setting(name, default=""):
    """Read a simple KEY=VALUE entry from .env, falling back to process env."""
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if env_path.is_file():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                if key.strip() == name:
                    return value.strip().strip("\"'")
    return os.environ.get(name, default)


def dev_reload_status(request):
    """Return a source-tree fingerprint for browser live reload in DEBUG."""
    from django.conf import settings

    if not settings.DEBUG:
        raise Http404
    root = Path(settings.BASE_DIR)
    watched = (root / "templates", root / "static", root / "core", root / "config")
    stamp = 0
    for folder in watched:
        for file in folder.rglob("*"):
            if file.is_file() and "__pycache__" not in file.parts and file.suffix != ".pyc":
                stat = file.stat()
                stamp = max(stamp, stat.st_mtime_ns + stat.st_size)
    return JsonResponse({"stamp": stamp})


def _find_module(module_num):
    return next((m for m in MODULES if m["num"] == module_num), None)


def _sequence():
    """Линейный порядок страниц курса: выбор кейса, обзоры модулей и подразделы."""
    entries = [{"kind": "case-selection"}]
    for module in MODULES:
        entries.append({"kind": "module", "module": module})
        for section in module["sections"]:
            for sub in section["subs"]:
                entries.append({"kind": "sub", "module": module, "sub": sub})
    return entries


def _entry_url(entry):
    if entry["kind"] == "case-selection":
        return reverse("core:case-selection")
    if entry["kind"] == "module":
        return reverse("core:module", kwargs={"module_num": entry["module"]["num"]})
    return reverse(
        "core:sub",
        kwargs={
            "module_num": entry["module"]["num"],
            "sub_slug": entry["sub"]["slug"],
        },
    )


def _entry_title(entry):
    if entry["kind"] == "case-selection":
        return "Выбор кейса"
    if entry["kind"] == "module":
        return entry["module"]["title"]
    return entry["sub"]["title"]


def _neighbors(entries, idx):
    prev_entry = next_entry = None
    if idx > 0:
        prev_entry = {
            "url": _entry_url(entries[idx - 1]),
            "title": _entry_title(entries[idx - 1]),
        }
    if idx + 1 < len(entries):
        next_entry = {
            "url": _entry_url(entries[idx + 1]),
            "title": _entry_title(entries[idx + 1]),
        }
    return prev_entry, next_entry


def index(request):
    """Главная страница: редирект на первый модуль курса."""
    return redirect(reverse("core:module", kwargs={"module_num": MODULES[0]["num"]}))


def case_selection(request):
    ready_cases = [
        {
            "title": "Разбор спорного списания",
            "area": "Клиентский сервис",
            "preview": "Специалист разбирает спорное списание в карточке обращения: история контактов, операция и статус проверки.",
            "details": "Рядом открыт чат с ИИ-ассистентом. Он ищет правило в базе знаний и проверяет операцию через банковский инструмент. По команде добавляет подтверждённые факты в карточку и готовит черновик ответа или задачу профильной команде. Специалист проверяет результат и отвечает клиенту.",
        },
        {
            "title": "Jira",
            "area": "ИТ и разработка",
            "preview": "ИИ-ассистент помогает управлять Jira через переписку.",
            "details": "Рабочая область Jira и чат с ассистентом открыты рядом. В чате можно попросить его найти и прочитать задачи, добавить новые, изменить или удалить старые. Результат сразу виден на рабочей доске.",
        },
        {
            "title": "Проверка комплекта документов",
            "area": "Операции",
            "preview": "В рабочей области собраны ипотечная заявка и загруженные документы.",
            "details": "Ассистент отвечает на вопросы по базе знаний и помогает заполнить заявку. При отправке он сверяет указанные данные с документами и шаблоном. Пропуски и несовпадения он отмечает и показывает, что нужно исправить.",
        },
        {
            "title": "Подготовка предложения партнёру",
            "area": "Продажи и развитие бизнеса",
            "preview": "В редактируемом документе собраны карточка компании, продукты и план встречи.",
            "details": "Ассистент отвечает на вопросы по содержанию и находит нужные сведения. По команде он редактирует документ: обновляет разделы, добавляет продукты или меняет план встречи. Все изменения сразу видны в рабочей области.",
        },
        {
            "title": "Реестр регуляторных изменений",
            "area": "Риски и безопасность",
            "preview": "В рабочую область загружают документ с новым регуляторным требованием.",
            "details": "Ассистент изучает его и просматривает страницы Т-Банка, чтобы найти затронутые продукты. Затем он формирует отчёт: какие продукты и страницы нужно проверить, каким командам и какие материалы обновить. К выводам он добавляет ссылки на источники.",
        },
        {
            "title": "Запуск нового банковского продукта",
            "area": "Продажи и развитие бизнеса",
            "preview": "Команда ведёт план запуска продукта в общей рабочей области.",
            "details": "Ассистент проверяет условия по базе знаний и находит материалы прошлых запусков. По запросу он обновляет этапы, показатели и список рисков. После согласования создаёт задачи для профильных команд.",
        },
    ]
    for case in ready_cases:
        case["description"] = f'{case["preview"]} {case["details"]}'
    entries = _sequence()
    idx = next(i for i, entry in enumerate(entries) if entry["kind"] == "case-selection")
    prev_entry, next_entry = _neighbors(entries, idx)
    return render(
        request,
        "core/case_selection.html",
        {
            "modules": MODULES,
            "active_module": None,
            "active_sub": None,
            "ready_cases": ready_cases,
            "prev": prev_entry,
            "next": next_entry,
            "progress_key": "case-selection",
        },
    )


@require_POST
def generate_case(request):
    """Generate a structured case draft using the configured chat API."""
    try:
        payload = json.loads(request.body or b"{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Не удалось прочитать данные формы."}, status=400)
    if not isinstance(payload, dict):
        return JsonResponse({"error": "Ожидались данные формы в формате JSON."}, status=400)

    area = str(payload.get("area", "")).strip()[:100]
    task = str(payload.get("task", "")).strip()[:700]
    if not area or not task:
        return JsonResponse({"error": "Укажите направление и рабочую задачу."}, status=400)

    examples = payload.get("examples", [])
    if not isinstance(examples, list):
        examples = []
    safe_examples = []
    for example in examples[:8]:
        if not isinstance(example, dict):
            continue
        safe_examples.append({
            "title": str(example.get("title", ""))[:120],
            "area": str(example.get("area", ""))[:100],
            "description": str(example.get("description", ""))[:1800],
        })

    api_key = _project_setting("API_KEY") or _project_setting("OPENAI_API_KEY")
    if not api_key:
        return JsonResponse(
            {"error": "API-ключ не настроен. Добавьте API_KEY в .env и перезапустите сервер."},
            status=503,
        )

    base_url = _project_setting("BASE_URL", "https://opencode.ai/inference/go/openai/v1").rstrip("/")
    model = _project_setting("MODEL") or _project_setting("OPENAI_MODEL", "glm-5.3-flash")
    instructions = (
        "Ты помогаешь руководителю превратить рабочую задачу в короткий, конкретный учебный кейс, "
        "который может помочь в операционных процессах банка. Используй примеры только как образцы "
        "детализации и структуры, не копируй их предметную область. "
        "Верни только корректный JSON с двумя строковыми полями: title (название кейса) "
        "и description (описание кейса). Без обрамления Markdown и дополнительного текста."
    )
    prompt = json.dumps(
        {"направление": area, "рабочая задача": task, "примеры готовых кейсов": safe_examples},
        ensure_ascii=False,
    )
    body = json.dumps(
        {
            "model": model,
            "messages": [
                {"role": "system", "content": instructions},
                {"role": "user", "content": prompt},
            ],
            "stream": False,
        },
        ensure_ascii=False,
    ).encode("utf-8")
    api_request = Request(
        f"{base_url}/chat/completions",
        data=body,
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json",
                 "User-Agent": "ai-for-leaders/1.0", "x-opencode-session": str(uuid.uuid4())},
        method="POST",
    )
    try:
        with urlopen(api_request, timeout=60) as response:
            result = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        try:
            error_payload = json.loads(exc.read().decode("utf-8"))
            message = error_payload.get("error", {}).get("message", "")
        except (json.JSONDecodeError, UnicodeDecodeError, AttributeError):
            message = ""
        safe_message = str(message).strip()[:300] or "Проверьте адрес API и настройки ключа."
        return JsonResponse({"error": f"Сервис ИИ вернул ошибку ({exc.code}): {safe_message}"}, status=502)
    except (URLError, TimeoutError, json.JSONDecodeError, UnicodeDecodeError) as exc:
        return JsonResponse({"error": f"Не удалось связаться с API ИИ: {str(exc)[:200]}"}, status=502)

    text = result.get("choices", [{}])[0].get("message", {}).get("content", "")
    if not text.strip():
        return JsonResponse({"error": "Модель вернула пустой ответ. Попробуйте уточнить рабочую задачу."}, status=502)
    text = text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
    try:
        draft = json.loads(text)
    except (json.JSONDecodeError, TypeError):
        return JsonResponse({"error": "Модель вернула ответ в неверном формате. Попробуйте ещё раз."}, status=502)
    if not isinstance(draft, dict) or not all(isinstance(draft.get(key), str) and draft[key].strip() for key in ("title", "description")):
        return JsonResponse({"error": "В ответе модели нет названия или описания кейса. Попробуйте ещё раз."}, status=502)
    return JsonResponse({key: draft[key].strip().replace("—", "-").replace("–", "-") for key in ("title", "description")})


def download_cu_template(request):
    template_path = Path(__file__).resolve().parent.parent / "static" / "files" / "cu-presentation-template.pptx"
    if not template_path.is_file():
        raise Http404("Шаблон не найден")
    return FileResponse(
        template_path.open("rb"),
        as_attachment=True,
        filename="Шаблон-презентации-ЦУ.pptx",
        content_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
    )


def module_page(request, module_num):
    """Обзорная страница модуля с карточками подразделов."""
    module = _find_module(module_num)
    if module is None:
        raise Http404("Модуль не найден")

    entries = _sequence()
    idx = next(
        i for i, e in enumerate(entries) if e["kind"] == "module" and e["module"] is module
    )
    prev_entry, next_entry = _neighbors(entries, idx)

    return render(
        request,
        "core/module.html",
        {
            "modules": MODULES,
            "active_module": module["num"],
            "active_sub": None,
            "module": module,
            "prev": prev_entry,
            "next": next_entry,
            "progress_key": f"module-{module['num']}",
        },
    )


def sub_page(request, module_num, sub_slug):
    """Страница подраздела: один подраздел - одна страница."""
    module = _find_module(module_num)
    if module is None:
        raise Http404("Модуль не найден")

    sub = None
    for section in module["sections"]:
        sub = next((s for s in section["subs"] if s["slug"] == sub_slug), None)
        if sub:
            break
    if sub is None:
        raise Http404("Подраздел не найден")

    entries = _sequence()
    idx = next(
        i
        for i, e in enumerate(entries)
        if e["kind"] == "sub" and e["module"] is module and e["sub"] is sub
    )
    prev_entry, next_entry = _neighbors(entries, idx)

    return render(
        request,
        "core/sub.html",
        {
            "modules": MODULES,
            "active_module": module["num"],
            "active_sub": sub["slug"],
            "module": module,
            "sub": sub,
            "content_template": f"core/modules/{module['num']}/{sub['slug']}.html",
            "prev": prev_entry,
            "next": next_entry,
            "progress_key": f"sub-{module['num']}-{sub['slug']}",
        },
    )
