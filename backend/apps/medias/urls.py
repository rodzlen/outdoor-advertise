from django.urls import path

from apps.medias.views.media_category_views import MediaCategoryListView

app_name = "medias"

urlpatterns = [
    # media_category
    path(
        "category/",
        MediaCategoryListView.as_view(),
        name="media_category_list",
    ),
]
