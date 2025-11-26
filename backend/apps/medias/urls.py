from django.urls import path

from apps.medias.views.billboard_views import BillboardDetailView, BillboardListView
from apps.medias.views.bookmark_views import BookmarkListView, BookmarkView
from apps.medias.views.bus_views import (
    BusAdDetailView,
    BusListView,
    BusPKGDetailView,
)
from apps.medias.views.elevator_views import (
    ElevatorADDetailView,
    ElevatorListView,
    ElevatorPKGDetailView,
)
from apps.medias.views.location_views import ExistLocationView
from apps.medias.views.media_views import MediaAddToCampaignView

app_name = "medias"

urlpatterns = [
    # 전광판 광고
    path("billboard/", BillboardListView.as_view(), name="billboard-ad-list"),
    path("billboard/<int:media_id>/", BillboardDetailView.as_view(), name="billboard-detail"),
    # 엘리베이터 광고
    path("elevator/", ElevatorListView.as_view(), name="elevator-list"),
    path("elevator/single/<int:media_id>/", ElevatorADDetailView.as_view(), name="elevator-detail"),
    path("elevator/package/<int:media_id>/", ElevatorPKGDetailView.as_view(), name="elevator-package-detail"),
    # 버스 광고
    path("bus/", BusListView.as_view(), name="bus-list"),
    path("bus/single/<int:media_id>/", BusAdDetailView.as_view(), name="bus-detail"),
    path("bus/package/<int:media_id>/", BusPKGDetailView.as_view(), name="bus-package-detail"),
    # 매체 to 캠페인
    path("media/to-campaign/", MediaAddToCampaignView.as_view(), name="media-to-campaign"),
    # 북마크 등록/해제
    path("bookmark/<int:media_id>/", BookmarkView.as_view(), name="bookmark"),
    path("bookmark/media-list/", BookmarkListView.as_view(), name="bookmark-list"),
    # 존재 매체 지역정보 조회
    path("locations/<str:media_category>/", ExistLocationView.as_view(), name="location-list"),

]
