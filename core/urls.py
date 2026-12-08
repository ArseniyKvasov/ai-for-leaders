from django.urls import path

from . import views

app_name = "core"

urlpatterns = [
    path("__dev-reload__", views.dev_reload_status, name="dev-reload-status"),
    path("", views.index, name="index"),
    path("case-selection/", views.case_selection, name="case-selection"),
    path("api/cases/draft/", views.generate_case, name="generate-case"),
    path("resources/cu-template/", views.download_cu_template, name="cu-template"),
    path("m/<slug:module_num>/", views.module_page, name="module"),
    path("m/<slug:module_num>/<slug:sub_slug>/", views.sub_page, name="sub"),
]
