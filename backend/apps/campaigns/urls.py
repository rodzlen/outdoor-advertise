from django.urls import path

from apps.campaigns.views.ai_views import (
    AIUsageView,
    CreateAICampaignView,
    LocationSearchView,
)
from apps.campaigns.views.campaign_views import (
    CampaignCancelView,
    CampaignCreateAPIView,
    CampaignDeleteAPIView,
    CampaignDetailView,
    CampaignListView,
    CampaignMediaCreateView,
    CampaignMediaDeleteAPIView,
    CampaignMediaOptionListAPIView,
    CampaignMediaUpdateAPIView,
    CampaignRegisterAPIView,
)

app_name = "campaigns"

urlpatterns = [
    path("", CampaignListView.as_view(), name="campaign-list"),
    path("<int:campaign_id>/", CampaignDetailView.as_view(), name="campaign-detail"),
    path("<int:campaign_id>/delete/", CampaignDeleteAPIView.as_view(), name="campaign-delete"),
    path("<int:campaign_id>/update/", CampaignMediaUpdateAPIView.as_view(), name="campaign-media-update"),
    path(
        "<int:campaign_id>/<int:campaign_item_id>/delete/",
        CampaignMediaDeleteAPIView.as_view(),
        name="campaign-media-delete",
    ),
    path(
        "<int:campaign_id>/<int:campaign_item_id>/media-options/",
        CampaignMediaOptionListAPIView.as_view(),
        name="campaign-media-options",
    ),
    path("create/", CampaignCreateAPIView.as_view(), name="campaign-create"),
    path("<int:campaign_id>/media/", CampaignMediaCreateView.as_view(), name="campaign-media"),
    path("register/", CampaignRegisterAPIView.as_view(), name="campaign-register"),
    path("<int:campaign_id>/cancel/", CampaignCancelView.as_view(), name="campaign-cancel"),
    # AI 캠페인 생성
    path("ai-create/", CreateAICampaignView.as_view(), name="campaign-ai-create"),
    path("ai-usage/", AIUsageView.as_view(), name="campaign-ai-usage"),
    path("location-search/", LocationSearchView.as_view(), name="location-search"),
]
