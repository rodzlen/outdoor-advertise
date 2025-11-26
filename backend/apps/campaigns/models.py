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
    type = models.CharField(max_length=10, choices=TYPE_CHOICES, default="user", help_text="생성 타입")
    registered_at = models.DateTimeField(default=None, null=True, blank=True, help_text="문의 시점")
    is_viewed = models.BooleanField(default=True, help_text="관리자 확인 여부")
    budget = models.BigIntegerField(default=0, null=True, blank=True, help_text="예산")
    hope_start_date = models.DateTimeField(default=None, null=True, blank=True, help_text="희망 시작 일자")

    class Meta:
        db_table = "campaign"


class CampaignHistory(TimeStampedModel):
    """
    캠페인 수정 내역 테이블
    """

    PREDICATE_CHOICES = [("변경", "변경"), ("추가", "추가"), ("삭제", "삭제")]

    campaign_history_id = models.AutoField(primary_key=True)
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name="history")
    object = models.CharField(max_length=30, help_text="목적어")
    adverb = models.CharField(max_length=50, null=True, blank=True, help_text="부사어")
    predicate = models.CharField(max_length=20, choices=PREDICATE_CHOICES, help_text="서술어")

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
    price = models.IntegerField(null=True, blank=True, help_text="등록 시점 단가", db_index=True)
    period_value = models.IntegerField(help_text="희망 기간", db_index=True)
    period_type = models.CharField(max_length=10, choices=PERIOD_CHOICES, help_text="희망 기간 단위", db_index=True)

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


class AdminCampaignMemo(TimeStampedModel):
    memo_id = models.AutoField(primary_key=True)
    campaign = models.ForeignKey(Campaign, unique=True, on_delete=models.CASCADE, related_name="memos")
    memo = models.TextField(null=True, blank=True)

    class Meta:
        db_table = "admin_campaign_memo"
