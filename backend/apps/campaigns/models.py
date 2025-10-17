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
    title = models.CharField(max_length=30)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES)
    type = models.CharField(max_length=10, choices=TYPE_CHOICES, help_text="생성 타입")

    class Meta:
        db_table = "campaign"


class CampaignHistory(TimeStampedModel):
    """
    캠페인 수정 내역 테이블
    """

    STATUS_CHOICES = [("미확인", "미확인"), ("확인", "확인")]
    MODIFIED_BY_CHOICES = [
        ("user", "user"),
        ("admin", "admin"),
    ]
    campaign_history_id = models.AutoField(primary_key=True)
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, help_text="확인 상태")
    modified_by = models.CharField(max_length=30, choices=MODIFIED_BY_CHOICES, help_text="수정자")

    class Meta:
        db_table = "campaign_history"


class CampaignMedia(TimeStampedModel):
    """
    캠페인 미디어 1:N 테이블
    """

    campaign_item_id = models.AutoField(primary_key=True)
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE)
    media = models.ForeignKey(Media, on_delete=models.CASCADE)
    price = models.IntegerField(help_text="등록 시점 단가")
    start_date = models.DateField()
    end_date = models.DateField()

    class Meta:
        db_table = "campaign_media"


class CampaignOption(TimeStampedModel):
    """
    캠페인 옵션 1:N 테이블
    """

    campaign_option_id = models.AutoField(primary_key=True)
    campaign_media = models.ForeignKey(CampaignMedia, on_delete=models.CASCADE)
    option = models.ForeignKey(Option, on_delete=models.CASCADE)

    class Meta:
        db_table = "campaign_option"
