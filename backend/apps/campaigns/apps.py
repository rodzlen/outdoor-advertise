from django.apps import AppConfig


class CampaignsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.campaigns"

    def ready(self):
        # signals.py 임포트 -> signal 등록
        import apps.campaigns.signals
