import json

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.campaigns.models import (
    AdminCampaignMemo,
    Campaign,
    CampaignHistory,
    CampaignMedia,
    CampaignOption,
)
from apps.medias.models import Media, MediaOption, Option


class CampaignNoticeSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="user.company_name", read_only=True)

    class Meta:
        model = Campaign
        fields = ["campaign_id", "title", "company_name"]


class AdminCampaignNoticeListSerializer(serializers.Serializer):
    """
    status=문의중, is_viewed=False인 캠페인 Serializer
    """

    count = serializers.IntegerField(default=0)
    campaigns = CampaignNoticeSerializer(many=True, read_only=True)


class AdminCampaignSerializer(serializers.ModelSerializer):
    """
    캠페인 리스트 Serializer
    """

    media_count = serializers.IntegerField(default=0)
    company_name = serializers.CharField(source="user.company_name", read_only=True)

    class Meta:
        model = Campaign
        fields = [
            "campaign_id",
            "title",
            "registered_at",
            "status",
            "media_count",
            "company_name",
            "budget",
            "hope_start_date",
        ]


class CampaignHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = CampaignHistory
        fields = ["campaign_history_id", "created_at", "object", "adverb", "predicate"]


class CampaignInfoSerializer(serializers.Serializer):
    campaign_id = serializers.IntegerField()
    budget = serializers.IntegerField()
    title = serializers.CharField()
    media_count = serializers.IntegerField()
    registered_at = serializers.DateTimeField()
    updated_at = serializers.DateTimeField()
    hope_start_date = serializers.DateTimeField()
    status = serializers.CharField()


class UserInfoSerializer(serializers.Serializer):
    name = serializers.CharField()
    company_name = serializers.CharField()
    email = serializers.EmailField()
    phone = serializers.CharField()


class MediaOptionSerializer(serializers.Serializer):
    option_id = serializers.IntegerField()
    price = serializers.IntegerField()
    period_value = serializers.IntegerField()
    period_type = serializers.CharField()
    description = serializers.CharField()


class MediaInfoSerializer(serializers.Serializer):
    media_id = serializers.IntegerField()
    name = serializers.CharField()
    options = MediaOptionSerializer(many=True)


class AdminCampaignDetailSerializer(serializers.Serializer):
    campaign_info = CampaignInfoSerializer()
    campaign_history = CampaignHistorySerializer(many=True)
    user_info = UserInfoSerializer()
    memo = serializers.CharField(allow_null=True)
    media_info = MediaInfoSerializer(many=True)


class MemoSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdminCampaignMemo
        fields = ["memo_id", "memo"]

    def create(self, validated_data):
        campaign_id = self.context["campaign_id"]
        campaign = Campaign.objects.get(campaign_id=campaign_id)
        memo, created = AdminCampaignMemo.objects.update_or_create(
            campaign=campaign, defaults={"memo": validated_data["memo"]}
        )
        return memo


class AdminCampaignMediaAddSerializer(serializers.Serializer):
    media_id = serializers.IntegerField()
    options = serializers.ListField(child=serializers.IntegerField(), min_length=1, help_text="Option ID 리스트")
    period_value = serializers.IntegerField(min_value=1)
    period_type = serializers.ChoiceField(choices=[("개월", "개월"), ("주", "주")])

    def validate_options(self, value):
        if isinstance(value, str):
            try:
                data = json.loads(value)
            except json.JSONDecodeError:
                raise serializers.ValidationError("올바른 JSON 형식이 아닙니다.")
        else:
            data = value
        
        if not isinstance(data, list):
            raise serializers.ValidationError("options는 배열이어야 합니다.")
        
        for item in data:
            if not isinstance(item, int):
                raise serializers.ValidationError("모든 option은 정수여야 합니다.")
        
        return data

    def validate(self, data):
        media_id = data["media_id"]
        option_ids = data["options"]

        # Media 존재 확인
        try:
            media = Media.objects.get(media_id=media_id)
        except Media.DoesNotExist:
            raise serializers.ValidationError(f"Media ID {media_id}가 존재하지 않습니다.")

        # Option들이 존재하는지 확인
        existing_options = Option.objects.filter(option_id__in=option_ids)
        if existing_options.count() != len(option_ids):
            raise serializers.ValidationError("일부 옵션 ID가 존재하지 않습니다.")

        # MediaOption을 통해 해당 미디어에 연결된 옵션인지 확인
        valid_option_ids = set(
            MediaOption.objects.filter(media_id=media_id, option_id__in=option_ids).values_list("option_id", flat=True)
        )
        invalid_options = set(option_ids) - valid_option_ids
        if invalid_options:
            raise serializers.ValidationError(
                f"옵션 {list(invalid_options)}은(는) Media ID {media_id}에 연결되지 않은 옵션입니다."
            )

        # Campaign 존재 확인 (context에서)
        campaign_id = self.context.get("campaign_id")
        try:
            campaign = Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            raise serializers.ValidationError("캠페인이 존재하지 않습니다.")

        # 문의중 상태만 수정 가능
        if campaign.status != "문의중":
            raise serializers.ValidationError("문의중인 캠페인만 매체를 추가할 수 있습니다.")

        # 이미 해당 미디어가 캠페인에 추가되어 있는지 확인
        if CampaignMedia.objects.filter(campaign=campaign, media_id=media_id).exists():
            raise serializers.ValidationError(f"Media ID {media_id}는 이미 이 캠페인에 추가되어 있습니다.")

        data["media"] = media
        data["campaign"] = campaign
        data["existing_options"] = existing_options
        return data

    @transaction.atomic
    def create(self, validated_data):
        campaign = validated_data["campaign"]
        media = validated_data["media"]
        existing_options = validated_data["existing_options"]

        # CampaignMedia 생성 (price는 None으로 설정)
        campaign_media = CampaignMedia.objects.create(
            campaign=campaign,
            media=media,
            price=None,
            period_value=validated_data["period_value"],
            period_type=validated_data["period_type"],
        )

        # CampaignOption 생성
        campaign_options = [CampaignOption(campaign_media=campaign_media, option=option) for option in existing_options]
        CampaignOption.objects.bulk_create(campaign_options)

        # CampaignHistory 생성
        CampaignHistory.objects.create(
            campaign=campaign, object=f"{media.name}을(를)", adverb=None, predicate="추가하였습니다."
        )

        return campaign_media


class MediaUpdateItemSerializer(serializers.Serializer):
    media_id = serializers.IntegerField()
    options = serializers.ListField(child=serializers.IntegerField(), min_length=1, help_text="Option ID 리스트")
    period_value = serializers.IntegerField(min_value=1, required=False, help_text="기간 값")

    def validate_options(self, value):
        if isinstance(value, str):
            try:
                data = json.loads(value)
            except json.JSONDecodeError:
                raise serializers.ValidationError("올바른 JSON 형식이 아닙니다.")
        else:
            data = value
        
        if not isinstance(data, list):
            raise serializers.ValidationError("options는 배열이어야 합니다.")
        
        for item in data:
            if not isinstance(item, int):
                raise serializers.ValidationError("모든 option은 정수여야 합니다.")
        
        return data


class AdminCampaignMediaBulkUpdateSerializer(serializers.Serializer):
    media_updates = MediaUpdateItemSerializer(many=True, min_length=1)

    def validate(self, data):
        campaign_id = self.context.get("campaign_id")

        # Campaign 존재 확인
        try:
            campaign = Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            raise serializers.ValidationError("캠페인이 존재하지 않습니다.")

        # 문의중 상태만 수정 가능
        if campaign.status != "문의중":
            raise serializers.ValidationError("문의중인 캠페인만 매체를 수정할 수 있습니다.")

        media_updates = data["media_updates"]
        validated_updates = []

        for update_item in media_updates:
            media_id = update_item["media_id"]
            option_ids = update_item["options"]

            # 해당 Media가 Campaign에 존재하는지 확인
            try:
                campaign_media = CampaignMedia.objects.get(campaign=campaign, media_id=media_id)
            except CampaignMedia.DoesNotExist:
                raise serializers.ValidationError(f"Media ID {media_id}가 이 캠페인에 존재하지 않습니다.")

            # Media 객체 가져오기
            try:
                media = Media.objects.get(media_id=media_id)
            except Media.DoesNotExist:
                raise serializers.ValidationError(f"Media ID {media_id}가 존재하지 않습니다.")

            # Option들이 존재하는지 확인
            existing_options = Option.objects.filter(option_id__in=option_ids)
            if existing_options.count() != len(option_ids):
                raise serializers.ValidationError(f"Media ID {media_id}의 일부 옵션 ID가 존재하지 않습니다.")

            # MediaOption을 통해 해당 미디어에 연결된 옵션인지 확인
            valid_option_ids = set(
                MediaOption.objects.filter(media_id=media_id, option_id__in=option_ids).values_list(
                    "option_id", flat=True
                )
            )
            invalid_options = set(option_ids) - valid_option_ids
            if invalid_options:
                raise serializers.ValidationError(
                    f"옵션 {list(invalid_options)}은(는) Media ID {media_id}에 연결되지 않은 옵션입니다."
                )

            validated_updates.append(
                {
                    "campaign_media": campaign_media,
                    "media": media,
                    "existing_options": existing_options,
                    "option_ids": option_ids,
                    "period_value": update_item.get("period_value"),
                }
            )

        data["validated_updates"] = validated_updates
        data["campaign"] = campaign
        return data

    @transaction.atomic
    def update(self, instance, validated_data):
        campaign = validated_data["campaign"]
        validated_updates = validated_data["validated_updates"]

        # 1. 모든 CampaignMedia ID 수집 후 한 번에 삭제
        campaign_media_ids = [update_data["campaign_media"].campaign_item_id for update_data in validated_updates]
        CampaignOption.objects.filter(campaign_media_id__in=campaign_media_ids).delete()

        # 2. CampaignMedia의 period_value 업데이트 (있는 경우)
        for update_data in validated_updates:
            campaign_media = update_data["campaign_media"]
            period_value = update_data.get("period_value")

            if period_value is not None:
                campaign_media.period_value = period_value
                campaign_media.save(update_fields=["period_value"])

        # 3. 모든 새로운 CampaignOption을 한 번에 생성
        all_campaign_options = []
        for update_data in validated_updates:
            campaign_media = update_data["campaign_media"]
            existing_options = update_data["existing_options"]

            campaign_options = [
                CampaignOption(campaign_media=campaign_media, option=option) for option in existing_options
            ]
            all_campaign_options.extend(campaign_options)

        if all_campaign_options:
            CampaignOption.objects.bulk_create(all_campaign_options)

        # 3. 모든 히스토리를 한 번에 생성
        all_histories = []
        updated_media_list = []

        for update_data in validated_updates:
            media = update_data["media"]
            option_ids = update_data["option_ids"]

            all_histories.append(
                CampaignHistory(
                    campaign=campaign, object=f"{media.name}의", adverb="옵션을", predicate="수정하였습니다."
                )
            )

            updated_media_list.append(
                {"media_id": media.media_id, "media_name": media.name, "updated_options": option_ids}
            )

        if all_histories:
            CampaignHistory.objects.bulk_create(all_histories)

        return {"updated_media": updated_media_list}


class AdminCampaignMediaBulkDeleteSerializer(serializers.Serializer):
    media_ids = serializers.ListField(
        child=serializers.IntegerField(), min_length=1, help_text="삭제할 Media ID 리스트"
    )

    def validate_media_ids(self, value):
        if isinstance(value, str):
            try:
                data = json.loads(value)
            except json.JSONDecodeError:
                raise serializers.ValidationError("올바른 JSON 형식이 아닙니다.")
        else:
            data = value
        
        if not isinstance(data, list):
            raise serializers.ValidationError("media_ids는 배열이어야 합니다.")
        
        for item in data:
            if not isinstance(item, int):
                raise serializers.ValidationError("모든 media_id는 정수여야 합니다.")
        
        return data

    def validate(self, data):
        campaign_id = self.context.get("campaign_id")
        media_ids = data["media_ids"]

        # Campaign 존재 확인
        try:
            campaign = Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            raise serializers.ValidationError("캠페인이 존재하지 않습니다.")

        # 문의중 상태만 삭제 가능
        if campaign.status != "문의중":
            raise serializers.ValidationError("문의중인 캠페인만 매체를 삭제할 수 있습니다.")

        # CampaignMedia 존재 확인 (해당 캠페인에 있는 미디어들)
        existing_campaign_medias = CampaignMedia.objects.filter(
            campaign=campaign, media_id__in=media_ids
        ).select_related("media")

        existing_media_ids = set(existing_campaign_medias.values_list("media_id", flat=True))
        missing_media_ids = set(media_ids) - existing_media_ids

        if missing_media_ids:
            raise serializers.ValidationError(f"Media ID {list(missing_media_ids)}가 이 캠페인에 존재하지 않습니다.")

        data["campaign"] = campaign
        data["campaign_medias"] = list(existing_campaign_medias)
        return data

    @transaction.atomic
    def delete(self, validated_data):
        campaign = validated_data["campaign"]
        campaign_medias = validated_data["campaign_medias"]

        # 삭제할 CampaignMedia ID 수집
        campaign_item_ids = [cm.campaign_item_id for cm in campaign_medias]

        # 히스토리 기록을 위한 미디어 정보 수집
        deleted_media_list = []
        all_histories = []

        for campaign_media in campaign_medias:
            deleted_media_list.append(
                {"media_id": campaign_media.media.media_id, "media_name": campaign_media.media.name}
            )

            all_histories.append(
                CampaignHistory(
                    campaign=campaign,
                    object=f"{campaign_media.media.name}을(를)",
                    adverb=None,
                    predicate="삭제하였습니다.",
                )
            )

        # 1. CampaignOption 삭제 (CampaignMedia 삭제 전에)
        CampaignOption.objects.filter(campaign_media_id__in=campaign_item_ids).delete()

        # 2. CampaignMedia 삭제
        CampaignMedia.objects.filter(campaign_item_id__in=campaign_item_ids).delete()

        # 3. 히스토리 생성
        if all_histories:
            CampaignHistory.objects.bulk_create(all_histories)

        return {"deleted_media": deleted_media_list}


class AdminCampaignInfoUpdateSerializer(serializers.Serializer):
    budget = serializers.IntegerField(
        min_value=0, max_value=2147483647, required=False, help_text="캠페인 예산 (21억까지 가능)"  # BigInteger 최대값
    )
    hope_start_date = serializers.DateTimeField(required=False, help_text="희망 시작일자")

    def validate(self, data):
        if not data:
            raise serializers.ValidationError("수정할 데이터가 없습니다.")

        campaign_id = self.context.get("campaign_id")
        try:
            campaign = Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            raise serializers.ValidationError("캠페인이 존재하지 않습니다.")

        data["campaign"] = campaign
        return data

    def update(self, instance, validated_data):
        campaign = validated_data.pop("campaign")

        # 기존 값 저장
        original_budget = campaign.budget
        original_hope_start_date = campaign.hope_start_date

        # 업데이트할 필드들과 실제 변경된 필드들 추출
        update_fields = []
        changed_fields = []
        histories_to_create = []

        if "budget" in validated_data:
            new_budget = validated_data["budget"]
            if original_budget != new_budget:
                campaign.budget = new_budget
                update_fields.append("budget")
                changed_fields.append("budget")

                # 히스토리 기록
                budget_formatted = f"{new_budget:,}"  # 천 단위 콤마 추가
                histories_to_create.append(
                    CampaignHistory(
                        campaign=campaign,
                        object="예산을",
                        adverb=f"{budget_formatted}원으로",
                        predicate="변경하였습니다.",
                    )
                )

        if "hope_start_date" in validated_data:
            new_hope_start_date = validated_data["hope_start_date"]
            # 날짜 비교 시 날짜 부분만 비교 (시간 무시)
            original_date = original_hope_start_date.date() if original_hope_start_date else None
            new_date = new_hope_start_date.date()

            if original_date != new_date:
                campaign.hope_start_date = new_hope_start_date
                update_fields.append("hope_start_date")
                changed_fields.append("hope_start_date")

                # 히스토리 기록
                date_formatted = new_hope_start_date.strftime("%Y-%m-%d")
                histories_to_create.append(
                    CampaignHistory(
                        campaign=campaign,
                        object="시작일자를",
                        adverb=f"{date_formatted}로",
                        predicate="변경하였습니다.",
                    )
                )

        # 실제로 변경된 필드가 있을 때만 저장
        if update_fields:
            campaign.save(update_fields=update_fields)

        # 히스토리 기록
        if histories_to_create:
            CampaignHistory.objects.bulk_create(histories_to_create)

        return {
            "campaign_id": campaign.campaign_id,
            "budget": campaign.budget,
            "hope_start_date": campaign.hope_start_date,
            "updated_fields": update_fields,
        }


class AdminCampaignRegisterSerializer(serializers.Serializer):
    """
    캠페인을 문의중에서 진행중으로 변경하는 시리얼라이저
    각 CampaignMedia의 price를 연결된 옵션 price의 합으로 설정
    """

    def validate(self, data):
        campaign_id = self.context.get("campaign_id")
        try:
            campaign = Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            raise serializers.ValidationError("캠페인이 존재하지 않습니다.")

        # 문의중 상태만 진행중으로 변경 가능
        if campaign.status != "문의중":
            raise serializers.ValidationError("문의중인 캠페인만 진행중으로 등록할 수 있습니다.")

        data["campaign"] = campaign
        return data

    @transaction.atomic
    def register(self, validated_data):
        campaign = validated_data["campaign"]

        # 1. 캠페인의 모든 CampaignMedia 가져오기
        campaign_medias = CampaignMedia.objects.filter(campaign=campaign).prefetch_related("campaign_medias__option")

        if not campaign_medias.exists():
            raise serializers.ValidationError("캠페인에 매체가 없어서 진행중으로 등록할 수 없습니다.")

        # 2. 각 CampaignMedia의 price를 연결된 옵션들의 price 합으로 설정
        for campaign_media in campaign_medias:
            option_price_sum = sum(
                campaign_option.option.price for campaign_option in campaign_media.campaign_medias.all()
            )
            campaign_media.price = option_price_sum
            campaign_media.save(update_fields=["price"])

        # 3. 캠페인 상태를 진행중으로 변경
        campaign.status = "진행중"
        campaign.save(update_fields=["status"])

        # 4. 히스토리 기록
        CampaignHistory.objects.create(
            campaign=campaign, object="해당 캠페인을", adverb="진행중으로", predicate="등록하였습니다."
        )

        return {
            "campaign_id": campaign.campaign_id,
            "status": campaign.status,
            "updated_media_count": len(campaign_medias),
        }


class AdminCampaignFinishSerializer(serializers.Serializer):
    """
    캠페인을 종료로 변경하는 시리얼라이저
    계획중 상태는 종료 처리 불가
    """

    def validate(self, data):
        campaign_id = self.context.get("campaign_id")
        try:
            campaign = Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            raise serializers.ValidationError("캠페인이 존재하지 않습니다.")

        # 계획중 상태는 종료 처리 불가
        if campaign.status == "계획중":
            raise serializers.ValidationError("계획중인 캠페인은 종료 처리할 수 없습니다.")

        # 이미 종료된 캠페인은 처리 불가
        if campaign.status == "종료":
            raise serializers.ValidationError("이미 종료된 캠페인입니다.")

        data["campaign"] = campaign
        return data

    @transaction.atomic
    def finish(self, validated_data):
        campaign = validated_data["campaign"]

        # 캠페인 상태를 종료로 변경
        campaign.status = "종료"
        campaign.save(update_fields=["status"])

        # 히스토리 기록
        CampaignHistory.objects.create(
            campaign=campaign, object="해당 캠페인을", adverb="종료로", predicate="처리하였습니다."
        )

        return {"campaign_id": campaign.campaign_id, "status": campaign.status}
