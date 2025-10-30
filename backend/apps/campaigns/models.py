from django.contrib.auth import get_user_model
from django.db import models

from apps.common.models import TimeStampedModel
from apps.medias.models import Media, Option

User = get_user_model()


class Campaign(TimeStampedModel):
    """
    캠페인 테이블
    """

    STATUS_CHOICES = [("계획중", "계획중"), ("문의중", "문의중"), ("진행중", "진행중"), ("종료", "종료")]
    TYPE_CHOICES = [("user", "user"), ("ai", "ai")]

    campaign_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    ai_report = models.TextField(null=True, blank=True, help_text="ai 생성 시 리포트")
    title = models.CharField(max_length=30)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default="계획중", help_text="진행 상태")
    type = models.CharField(max_length=10, choices=TYPE_CHOICES, default=TYPE_CHOICES[0], help_text="생성 타입")

    class Meta:
        db_table = "campaign"


class CampaignHistory(TimeStampedModel):
    """
    캠페인 수정 내역 테이블
    """

    PERIOD_TYPE_CHOICES = [("개월", "개월"), ("주", "주")]

    MODIFIED_BY_CHOICES = [
        ("user", "user"),
        ("admin", "admin"),
    ]
    campaign_history_id = models.AutoField(primary_key=True)
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE)
    period_value = models.IntegerField()
    period_type = models.CharField(max_length=10, default="개월", choices=PERIOD_TYPE_CHOICES)
    modified_by = models.CharField(max_length=10, choices=MODIFIED_BY_CHOICES, help_text="수정자")
    is_viewed = models.BooleanField(default=False, help_text="관리자 확인 유무")
    total_price = models.IntegerField(help_text="캠페인 가격")

    class Meta:
        db_table = "campaign_history"


class CampaignMedia(TimeStampedModel):
    """
    캠페인 미디어 1:N 테이블
    """

    PERIOD_CHOICES = [("개월", "개월"), ("주", "주")]
    campaign_item_id = models.AutoField(primary_key=True)
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name="medias")
    media = models.ForeignKey(Media, on_delete=models.CASCADE, related_name="items")
    price = models.IntegerField(help_text="등록 시점 단가")
    period_value = models.IntegerField(help_text="희망 기간")
    period_type = models.CharField(max_length=10, choices=PERIOD_CHOICES, help_text="희망 기간 단위")

    class Meta:
        db_table = "campaign_media"


class CampaignOption(TimeStampedModel):
    """
    캠페인 옵션 1:N 테이블
    """

    campaign_option_id = models.AutoField(primary_key=True)
    campaign_media = models.ForeignKey(CampaignMedia, on_delete=models.CASCADE, related_name="campaign_medias")
    option = models.ForeignKey(Option, on_delete=models.CASCADE, related_name="campaign_options")

    class Meta:
        db_table = "campaign_option"
