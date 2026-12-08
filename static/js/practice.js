(function () {
  "use strict";

  var PRACTICE_KEY = "aifl:first-section-practice:v1";
  var QUIZ_KEY = "aifl:first-section-quizzes:v1";
  var PAGE_KEY = window.location.pathname;

  function readStore(key) {
    try { return JSON.parse(window.localStorage.getItem(key) || "{}"); }
    catch (_) { return {}; }
  }

  function writeStore(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); }
    catch (_) {}
  }

    /* Interactive practice: decompose your workday */

  var root = document.querySelector("[data-practice]");
  if (root) {

  var OPTIONS = {
    "ai": "Отдать ИИ",
    "ai_check": "ИИ + проверка",
    "self": "Сделать самому"
  };

  var TASKS = [
    {
      text: "Свести показатели из трёх Excel-файлов в одну таблицу",
      best: "ai",
      why: "ИИ может объединить таблицы по заданным правилам. Перед использованием результата проверьте, что все файлы и столбцы учтены правильно."
    },
    {
      text: "Сформулировать стратегию развития подразделения на год",
      best: "self",
      why: "Стратегию утверждает руководитель: он знает цели и ограничения подразделения и отвечает за решение. ИИ может помочь сравнить варианты и подготовить черновик."
    },
    {
      text: "Сделать первый черновик еженедельного отчёта по шаблону",
      best: "ai_check",
      why: "Поручите ИИ подготовить отчёт по шаблону. Перед отправкой сверьте цифры с источниками и проверьте выводы."
    },
    {
      text: "Решить, кого из двух сотрудников повысить",
      best: "self",
      why: "Решение о повышении принимает руководитель. ИИ может помочь структурировать критерии, но оценку сотрудников и итоговый выбор нельзя перекладывать на него."
    },
    {
      text: "Написать ответ клиенту на стандартную претензию по карте",
      best: "ai_check",
      why: "ИИ может подготовить черновик по утверждённому шаблону. Сотрудник должен проверить факты, тон и соблюдение правил работы с персональными данными."
    },
    {
      text: "Посчитать точную сумму комиссий по 10 000 операций",
      best: "ai",
      why: "Поручите расчёт коду или формулам, а не языковой модели без инструмента. Проверьте исходные данные и правило расчёта: ошибка в них повлияет на результат."
    },
    {
      text: "Разобраться в конфликте внутри команды",
      best: "self",
      why: "Руководителю нужно лично выслушать участников и разобраться в ситуации. ИИ может помочь подготовить вопросы для разговора."
    },
    {
      text: "Найти в 200-страничном регуляторе пункты, касающиеся вашего отдела",
      best: "ai",
      why: "ИИ поможет найти подходящие пункты в документе. Перед применением сверьте найденные цитаты и их контекст с оригиналом."
    }
  ];

  var VERDICTS = {
    good: { cls: "is-good", label: "Совпадает с рекомендацией" },
    part: { cls: "is-part", label: "Приемлемо, но есть точнее" },
    bad: { cls: "is-bad", label: "Лучше по-другому" }
  };

  function verdictFor(choice, best) {
    if (choice === best) return "good";
    if ((choice === "ai_check" && (best === "ai" || best === "self")) ||
        (best === "ai_check" && (choice === "ai" || choice === "self"))) return "part";
    return "bad";
  }

  var tasksBox = root.querySelector("[data-tasks]");
  var progressText = root.querySelector("[data-progress]");
  var progressBar = root.querySelector("[data-progress-bar]");
  var summary = root.querySelector("[data-summary]");
  var answered = 0;
  var hits = 0;
  var practiceStore = readStore(PRACTICE_KEY);
  var savedChoices = practiceStore[PAGE_KEY] || {};

  TASKS.forEach(function (task, index) {
    var card = document.createElement("div");
    card.className = "practice-task";

    var head = document.createElement("div");
    head.className = "practice-task-head";
    var text = document.createElement("span");
    text.className = "practice-task-text";
    text.textContent = task.text;
    head.appendChild(text);
    card.appendChild(head);

    var opts = document.createElement("div");
    opts.className = "practice-opts";

    var verdict = document.createElement("div");
    verdict.className = "practice-verdict is-hidden";

    Object.keys(OPTIONS).forEach(function (key) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "practice-opt";
      btn.textContent = OPTIONS[key];
      btn.addEventListener("click", function () {
        if (card.classList.contains("is-answered")) return;
        card.classList.add("is-answered");
        btn.classList.add("is-chosen");
        savedChoices[index] = key;
        practiceStore[PAGE_KEY] = savedChoices;
        writeStore(PRACTICE_KEY, practiceStore);

        var v = verdictFor(key, task.best);
        var verdictInfo = VERDICTS[v];
        if (v === "good") hits += 1;
        answered += 1;

        verdict.classList.remove("is-hidden", "is-good", "is-part", "is-bad");
        verdict.classList.add(verdictInfo.cls);
        var strong = document.createElement("strong");
        strong.textContent = verdictInfo.label + ". ";
        verdict.appendChild(strong);
        verdict.appendChild(document.createTextNode(task.why));

        Array.prototype.forEach.call(opts.children, function (b) { b.disabled = true; });
        progressText.textContent = answered + " / " + TASKS.length;
        progressBar.style.width = (answered / TASKS.length * 100) + "%";

        if (answered === TASKS.length) {
          var perfect = hits === TASKS.length;
          summary.innerHTML = "";
          var st = document.createElement("strong");
          st.textContent = hits + " из " + TASKS.length + " - как рекомендация.";
          var p = document.createElement("p");
          p.textContent = perfect
            ? " Отличное чутьё: вы уже мыслите как руководитель AI-first команды."
            : " Обратите внимание на разборы выше: рутинные операции с данными и поиск по документам - в сторону ИИ, решения о людях и стратегия - за вами. Задачи по шаблону - ИИ делает, вы проверяете.";
          summary.appendChild(st);
          summary.appendChild(p);
          summary.classList.remove("is-hidden");
          var reset = document.createElement("button");
          reset.type = "button";
          reset.className = "practice-reset";
          reset.textContent = "Пройти заново";
          reset.addEventListener("click", function () { resetAll(); });
          summary.appendChild(reset);
        }
      });
      opts.appendChild(btn);
    });

    card.appendChild(opts);
    card.appendChild(verdict);
    tasksBox.appendChild(card);
  });

  Object.keys(savedChoices).forEach(function (index) {
    var card = tasksBox.querySelectorAll(".practice-task")[Number(index)];
    if (!card) return;
    var choice = Array.prototype.find.call(card.querySelectorAll(".practice-opt"), function (button) {
      return button.textContent === OPTIONS[savedChoices[index]];
    });
    if (choice) choice.click();
  });

  function resetAll() {
    answered = 0;
    hits = 0;
    delete practiceStore[PAGE_KEY];
    savedChoices = {};
    writeStore(PRACTICE_KEY, practiceStore);
    progressText.textContent = "0 / " + TASKS.length;
    progressBar.style.width = "0%";
    summary.classList.add("is-hidden");
    summary.innerHTML = "";
    Array.prototype.forEach.call(tasksBox.querySelectorAll(".practice-task"), function (card) {
      card.classList.remove("is-answered");
      Array.prototype.forEach.call(card.querySelectorAll(".practice-opt"), function (b) {
        b.disabled = false;
        b.classList.remove("is-chosen");
      });
      var v = card.querySelector(".practice-verdict");
      v.classList.add("is-hidden");
      v.innerHTML = "";
    });
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  }


  /* Test questions */

  var quizzes = Array.prototype.slice.call(document.querySelectorAll(".quiz"));
  quizzes.forEach(function (quiz) {
    var answer = quiz.getAttribute("data-answer");
    var opts = Array.prototype.slice.call(quiz.querySelectorAll(".quiz-opt"));
    var fb = quiz.querySelector("[data-fb]");
    var fbLabel = quiz.querySelector("[data-fb-label]");
    var fbText = quiz.querySelector("[data-fb-text]");

    opts.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (quiz.classList.contains("is-answered")) return;
        quiz.classList.add("is-answered");
        var correct = btn.getAttribute("data-key") === answer;
        var quizStore = readStore(QUIZ_KEY);
        quizStore[PAGE_KEY] = btn.getAttribute("data-key");
        writeStore(QUIZ_KEY, quizStore);

        btn.classList.add("is-chosen");
        opts.forEach(function (b) {
          b.disabled = true;
          if (b.getAttribute("data-key") === answer) b.classList.add("is-answer");
        });

        fbLabel.textContent = correct ? "Верно." : "Неверно.";
        fb.classList.remove("is-hidden", "is-good", "is-bad");
        fb.classList.add(correct ? "is-good" : "is-bad");
      });
    });
    var previousAnswer = readStore(QUIZ_KEY)[PAGE_KEY];
    if (previousAnswer) {
      var previousButton = opts.find(function (button) {
        return button.getAttribute("data-key") === previousAnswer;
      });
      if (previousButton) previousButton.click();
    }
  });
})();
