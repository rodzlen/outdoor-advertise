from django.urls import path

from apps.admins.views.billboard_views import (
    BillboardCreateView,
    BillboardDetailView,
    BillboardUpdateView,
)
from apps.admins.views.bus_package_views import (
    BusPackageCreateView,
    BusPackageDetailView,
    BusPackageUpdateView,
)
from apps.admins.views.bus_stop_views import BusStopSearchView
from apps.admins.views.bus_views import (
    BusSingleCreateView,
    BusSingleDetailView,
    BusSingleUpdateView,
)
from apps.admins.views.campaign_views import (
    AdminCampaignDetailView,
    AdminCampaignFinishView,
    AdminCampaignInfoUpdateView,
    AdminCampaignListView,
    AdminCampaignMediaAddView,
    AdminCampaignMediaBulkDeleteView,
    AdminCampaignMediaBulkUpdateView,
    AdminCampaignNotificationView,
    AdminCampaignRegisterView,
    AdminMemoUpdateView,
)
from apps.admins.views.elevator_package_views import (
    ElevatorPackageCreateView,
    ElevatorPackageDetailView,
    ElevatorPackageUpdateView,
)
from apps.admins.views.elevator_views import (
    ElevatorCreateView,
    ElevatorDetailView,
    ElevatorUpdateView,
)
from apps.admins.views.media_option_views import (
    MediaOptionCreateView,
    MediaOptionDeleteView,
    MediaOptionDetailView,
    MediaOptionListView,
    MediaOptionUpdateView,
)
from apps.admins.views.medias_views import MediaBulkDeleteView, MediaListView
from apps.admins.views.terms_views import (
    AdminTermCreateView,
    AdminTermDetailView,
    AdminTermListView,
    AdminTermUpdateView,
)
from apps.admins.views.users_views import AdminUserDeleteView, AdminUserListView
from apps.campaigns.views.campaign_views import CampaignListView

app_name = "admins"

urlpatterns = [
    # Admin User Management
    path("users/", AdminUserListView.as_view(), name="user_list"),
    path("users/delete/", AdminUserDeleteView.as_view(), name="admin-users-delete"),
    # Admin Terms Management
    path("terms/", AdminTermListView.as_view(), name="admin-terms-list"),
    path("terms/create/", AdminTermCreateView.as_view(), name="admin-terms-create"),
    path("terms/<uuid:id>/", AdminTermDetailView.as_view(), name="admin-terms-detail"),
    path("terms/<uuid:id>/update/", AdminTermUpdateView.as_view(), name="admin-terms-update"),
    # Admin Media Management
    path("medias/", MediaListView.as_view(), name="admin-media-list"),
    path("medias/delete/", MediaBulkDeleteView.as_view(), name="admin-media-bulk-delete"),
    # Billboard Management
    path("billboards/", BillboardCreateView.as_view(), name="admin-billboard-create"),
    path("billboards/<int:media_id>/", BillboardDetailView.as_view(), name="admin-billboard-detail"),
    path("billboards/<int:media_id>/update/", BillboardUpdateView.as_view(), name="admin-billboard-update"),
    # Elevator Individual Management
    path("elevators/", ElevatorCreateView.as_view(), name="admin-elevator-create"),
    path("elevators/<int:media_id>/", ElevatorDetailView.as_view(), name="admin-elevator-detail"),
    path("elevators/<int:media_id>/update/", ElevatorUpdateView.as_view(), name="admin-elevator-update"),
    # Elevator Package Management
    path("elevator-packages/", ElevatorPackageCreateView.as_view(), name="admin-elevator-package-create"),
    path(
        "elevator-packages/<int:media_id>/", ElevatorPackageDetailView.as_view(), name="admin-elevator-package-detail"
    ),
    path(
        "elevator-packages/<int:media_id>/update/",
        ElevatorPackageUpdateView.as_view(),
        name="admin-elevator-package-update",
    ),
    # Bus Single Management
    path("bus-singles/", BusSingleCreateView.as_view(), name="admin-bus-single-create"),
    path("bus-singles/<int:media_id>/", BusSingleDetailView.as_view(), name="admin-bus-single-detail"),
    path("bus-singles/<int:media_id>/update/", BusSingleUpdateView.as_view(), name="admin-bus-single-update"),
    # Bus Package Management
    path("bus-packages/", BusPackageCreateView.as_view(), name="admin-bus-package-create"),
    path("bus-packages/<int:media_id>/", BusPackageDetailView.as_view(), name="admin-bus-package-detail"),
    path("bus-packages/<int:media_id>/update/", BusPackageUpdateView.as_view(), name="admin-bus-package-update"),
    # Bus Stop Search
    path("bus-stops/search/", BusStopSearchView.as_view(), name="admin-bus-stop-search"),
    # Media Options Management
    path("medias/<int:media_id>/options/", MediaOptionListView.as_view(), name="admin-media-option-list"),
    path("medias/<int:media_id>/options/create/", MediaOptionCreateView.as_view(), name="admin-media-option-create"),
    path(
        "medias/<int:media_id>/options/<int:option_id>/",
        MediaOptionDetailView.as_view(),
        name="admin-media-option-detail",
    ),
    path(
        "medias/<int:media_id>/options/<int:option_id>/update/",
        MediaOptionUpdateView.as_view(),
        name="admin-media-option-update",
    ),
    path(
        "medias/<int:media_id>/options/<int:option_id>/delete/",
        MediaOptionDeleteView.as_view(),
        name="admin-media-option-delete",
    ),
    # Campaigns
    path("campaigns/notifications/", AdminCampaignNotificationView.as_view(), name="admin-campaign-notifications"),
    path("campaigns/", AdminCampaignListView.as_view(), name="admin-campaign-list"),
    path("campaigns/<int:campaign_id>/", AdminCampaignDetailView.as_view(), name="admin-campaign-detail"),
    path(
        "campaigns/<int:campaign_id>/update/", AdminCampaignInfoUpdateView.as_view(), name="admin-campaign-info-update"
    ),
    path("campaigns/<int:campaign_id>/register/", AdminCampaignRegisterView.as_view(), name="admin-campaign-register"),
    path("campaigns/<int:campaign_id>/memo/", AdminMemoUpdateView.as_view(), name="admin-memo-update"),
    path("campaigns/<int:campaign_id>/media/", AdminCampaignMediaAddView.as_view(), name="admin-campaign-media-add"),
    path(
        "campaigns/<int:campaign_id>/media/update/",
        AdminCampaignMediaBulkUpdateView.as_view(),
        name="admin-campaign-media-bulk-update",
    ),
    path(
        "campaigns/<int:campaign_id>/media/delete/",
        AdminCampaignMediaBulkDeleteView.as_view(),
        name="admin-campaign-media-bulk-delete",
    ),
    path("campaigns/<int:campaign_id>/finish/", AdminCampaignFinishView.as_view(), name="admin-campaign-finish"),
]
