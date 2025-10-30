from django.urls import path

from apps.campaigns.views.ai_views import CreateAICampaignView
from apps.campaigns.views.campaign_views import CampaignListView, CampaignDetailView

app_name = "campaigns"

urlpatterns = [
    # 캠페인 리스트
    path("list/", CampaignListView.as_view(), name="campaign-list"),
    path("list/<int:campaign_id>/", CampaignDetailView.as_view(), name="campaign-detail"),

    # AI API
    path("ai-create/", CreateAICampaignView.as_view(), name="campaign-ai-create"),
]
