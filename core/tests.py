from django.test import SimpleTestCase
from django.urls import reverse

from .views import MODULES

MODULE_TITLES = [m["title"] for m in MODULES]

SUB_SLUGS = [sub["slug"] for sub in MODULES[0]["sections"][0]["subs"]]
SUB_TITLES = [sub["title"] for sub in MODULES[0]["sections"][0]["subs"]]


class CoursePagesTests(SimpleTestCase):
    def test_index_redirects_to_first_module(self):
        response = self.client.get(reverse("core:index"))

        self.assertRedirects(response, reverse("core:module", args=["01"]))

    def test_all_module_pages_render(self):
        for module in MODULES:
            with self.subTest(module=module["num"]):
                response = self.client.get(reverse("core:module", args=[module["num"]]))

                self.assertEqual(response.status_code, 200)
                self.assertContains(response, module["title"])

    def test_module_one_overview_lists_subsections(self):
        response = self.client.get(reverse("core:module", args=["01"]))

        self.assertEqual(len(SUB_SLUGS), 7)
        for title in SUB_TITLES:
            with self.subTest(title=title):
                self.assertContains(response, title)

    def test_all_subsection_pages_render(self):
        for slug, title in zip(SUB_SLUGS, SUB_TITLES):
            with self.subTest(slug=slug):
                response = self.client.get(reverse("core:sub", args=["01", slug]))

                self.assertEqual(response.status_code, 200)
                self.assertContains(response, title)

    def test_each_subsection_has_test_question(self):
        for slug in SUB_SLUGS[:-1]:
            with self.subTest(slug=slug):
                response = self.client.get(reverse("core:sub", args=["01", slug]))

                self.assertContains(response, 'class="quiz" data-answer=')
                self.assertEqual(
                    response.content.decode("utf-8").count('class="quiz"'), 1
                )

    def test_real_cases_present(self):
        cases = {
            "kak-llm-generiruet-otvety": "Air Canada",
            "obuchenie-i-istochniki-znaniy": "Morgan Stanley",
            "tokeny-i-kontekstnoe-okno": "Lost in the Middle",
            "rassuzhdayushchie-modeli": "OpenAI o1",
            "ispolzovanie-instrumentov": "Klarna",
            "ogranicheniya-i-bezopasnost": "Samsung",
        }
        for slug, marker in cases.items():
            with self.subTest(slug=slug, case=marker):
                response = self.client.get(reverse("core:sub", args=["01", slug]))

                self.assertContains(response, marker)

    def test_visuals_without_captions(self):
        response = self.client.get(reverse("core:sub", args=["01", "kak-llm-generiruet-otvety"]))
        content = response.content.decode("utf-8")

        self.assertContains(response, "viewBox")
        self.assertNotIn("<figcaption>", content)

    def test_practice_widget_on_practice_page(self):
        response = self.client.get(reverse("core:sub", args=["01", "praktika-rabochiy-den"]))

        self.assertContains(response, "data-practice")
        self.assertContains(response, "practice-task")

    def test_pager_links_between_pages(self):
        response = self.client.get(reverse("core:sub", args=["01", "kak-llm-generiruet-otvety"]))

        self.assertContains(response, "pager-link")
        self.assertContains(response, SUB_TITLES[1])

    def test_sidebar_marks_active_subsection(self):
        response = self.client.get(reverse("core:sub", args=["01", "tokeny-i-kontekstnoe-okno"]))

        self.assertContains(response, "subnav-link is-current")

    def test_unknown_subsection_404(self):
        response = self.client.get(reverse("core:sub", args=["01", "no-such-page"]))

        self.assertEqual(response.status_code, 404)

    def test_no_long_dashes_in_pages(self):
        pages = [reverse("core:module", args=["01"])] + [
            reverse("core:sub", args=["01", slug]) for slug in SUB_SLUGS
        ]
        for url in pages:
            with self.subTest(url=url):
                content = self.client.get(url).content.decode("utf-8")
                self.assertNotIn("\u2014", content)
                self.assertNotIn("\u2013", content)
