from django.urls import path

from apps.medias.views.billboard_views import BillboardListView

app_name = "medias"

urlpatterns = [
    path('billboard/', BillboardListView.as_view(), name='billboard-ad-list'),
]
