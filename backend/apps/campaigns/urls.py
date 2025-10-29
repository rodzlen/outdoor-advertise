from django.urls import path

from apps.campaigns.views.ai_views import CreateAICampaignView

app_name = "campaigns"

urlpatterns = [
    path("ai-create/", CreateAICampaignView.as_view(), name="campaign-ai-create"),
]
