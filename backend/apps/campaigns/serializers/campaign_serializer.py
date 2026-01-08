from decimal import Decimal

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.campaigns.models import Campaign, CampaignMedia, CampaignOption
from apps.medias.models import BusStopItem, Media, Option
from apps.medias.serializers.bus_serializer import get_common_bus_images
from apps.medias.serializers.common_serializer import OptionDetailSerializer
from apps.medias.serializers.elevator_serializer import get_common_elevator_images


class ElementSerializer(serializers.Serializer):
    """캠페인 매체 요소 (좌표 포함)"""

    media_id = serializers.IntegerField()
    element_name = serializers.CharField()
    lat = serializers.DecimalField(max_digits=10, decimal_places=7)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7)


class CampaignListSerializer(serializers.ModelSerializer):
    total_price = serializers.SerializerMethodField()
    image = serializers.SerializerMethodField()

    class Meta:
        model = Campaign
        fields = ["campaign_id", "title", "status", "total_price", "type", "image"]

    @extend_schema_field(serializers.IntegerField())
    def get_total_price(self, obj):
        total = 0
        for media_obj in obj.medias.all():
            # 계획중, 문의중: 옵션 가격 사용
            if obj.status in ["계획중", "문의중"]:
                option_total = sum(option.option.price for option in media_obj.campaign_medias.all() if option.option)
                if media_obj.period_type == "주":
                    total += (option_total // media_obj.media.period_value) * media_obj.period_value
                else:
                    total += option_total * media_obj.period_value
            # 진행중, 종료: 캠페인 등록 가격 사용
            else:
                if media_obj.price is not None:
                    if media_obj.period_type == "주":
                        total += (media_obj.price // media_obj.media.period_value) * media_obj.period_value
                    else:
                        total += media_obj.price
        return total

    def get_image(self, obj):
        """
        캠페인의 첫 번째 매체 이미지 반환
        버스 디지털쉘터의 경우 S3 공통 이미지 사용
        엘리베이터의 경우 브랜드별 S3 공통 이미지 사용
        """
        first_media = obj.medias.first()
        if not first_media or not first_media.media:
            return None

        media = first_media.media

        # 버스 광고이고 디지털쉘터인 경우
        if hasattr(media, "busad") and media.busad and media.name.startswith("[디지털쉘터]"):
            import boto3
            from django.conf import settings

            try:
                s3_client = boto3.client(
                    "s3",
                    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                    region_name=settings.AWS_S3_REGION_NAME,
                )
                bucket_name = settings.AWS_STORAGE_BUCKET_NAME
                prefix = f"common/bus/"

                response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=prefix)

                if "Contents" in response:
                    cloudfront_domain = settings.AWS_S3_CUSTOM_DOMAIN
                    for obj in response["Contents"]:
                        if not obj["Key"].endswith("/"):
                            # 첫 번째 이미지 반환
                            return f"https://{cloudfront_domain}/{obj['Key']}"
            except Exception:
                pass

        # 엘리베이터인 경우 브랜드별 공통 이미지 사용
        elif hasattr(media, "elevatorad") and media.elevatorad:
            from apps.medias.serializers.elevator_serializer import (
                get_common_elevator_images,
            )

            brand = media.elevatorad.brand
            if brand:
                common_images = get_common_elevator_images(brand)
                if common_images:
                    return common_images[0]  # 첫 번째 이미지 반환

        elif hasattr(media, "elevatorpkg") and media.elevatorpkg:
            from apps.medias.serializers.elevator_serializer import (
                get_common_elevator_images,
            )

            brand = media.elevatorpkg.brand
            if brand:
                common_images = get_common_elevator_images(brand)
                if common_images:
                    return common_images[0]  # 첫 번째 이미지 반환

        # 일반적인 경우 - 매체의 첫 번째 이미지
        if media.image_url and len(media.image_url) > 0:
            return media.image_url[0]

        return None


class CampaignMediaDetailSerializer(serializers.ModelSerializer):
    """
    CampaignMedia + Media 상세 정보 (좌표 제외)
    """

    media_id = serializers.IntegerField(source="media.media_id", read_only=True)
    media_category = serializers.CharField(source="media.media_category", read_only=True)
    origin_period_value = serializers.IntegerField(source="media.period_value", read_only=True)
    media_name = serializers.CharField(source="media.name", read_only=True)
    is_package = serializers.BooleanField(source="media.is_package", read_only=True)
    image = serializers.SerializerMethodField()
    transmission_second = serializers.SerializerMethodField()
    transmission_per_day = serializers.SerializerMethodField()
    price = serializers.SerializerMethodField()
    options = serializers.SerializerMethodField()

    class Meta:
        model = CampaignMedia
        fields = [
            "campaign_item_id",
            "media_id",
            "media_category",
            "media_name",
            "is_package",
            "image",
            "price",
            "transmission_second",
            "transmission_per_day",
            "period_type",
            "period_value",
            "origin_period_value",
            "options",
        ]

    def get_image(self, obj: CampaignMedia):
        """
        공통 이미지 + 개별 이미지에서 첫 번째 URL(대표 이미지)만 반환
        """
        media = obj.media
        all_images = []

        # 엘리베이터 공통 이미지 처리
        if media.media_category in ["elevator", "elevator_pkg"]:
            brand = None
            if hasattr(media, "elevatorad"):
                brand = media.elevatorad.brand
            elif hasattr(media, "elevatorpkg"):
                brand = media.elevatorpkg.brand

            if brand:
                common_images = get_common_elevator_images(brand)
                all_images.extend(common_images)

        # 버스 공통 이미지 처리 (디지털쉘터만)
        elif media.media_category in ["bus", "bus_pkg"]:
            if hasattr(media, "busad") and media.name.startswith("[디지털쉘터]"):
                common_images = get_common_bus_images()
                all_images.extend(common_images)

        # 기존 개별 이미지 추가
        if media.image_url and isinstance(media.image_url, list):
            all_images.extend(media.image_url)

        # 첫 번째 이미지 반환
        return all_images[0] if all_images else None

    def get_transmission_second(self, obj: CampaignMedia):
        options_list = getattr(obj, "_prefetched_options_list", [])
        if options_list and options_list[0].option:
            return options_list[0].option.transmission_second
        return None

    def get_transmission_per_day(self, obj: CampaignMedia):
        options_list = getattr(obj, "_prefetched_options_list", [])
        if options_list and options_list[0].option:
            return options_list[0].option.transmission_per_day
        return None

    @extend_schema_field(serializers.IntegerField())
    def get_price(self, obj: CampaignMedia):
        if obj.price is not None:
            return obj.price
        else:
            options_list = getattr(obj, "_prefetched_options_list", [])
            option_total = sum(co.option.price for co in options_list if co.option)
            return option_total

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_options(self, obj: CampaignMedia):
        """캠페인 매체에 연결된 옵션 목록 반환"""
        options_list = getattr(obj, "_prefetched_options_list", [])
        return [OptionDetailSerializer(co.option).data for co in options_list if co.option]


class PointSerializer(serializers.Serializer):
    media_id = serializers.IntegerField()
    lat = serializers.DecimalField(max_digits=10, decimal_places=7)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7)


class CampaignDetailSerializer(serializers.ModelSerializer):
    """
    캠페인 상세 + 매체 좌표 (elements 필드)
    """

    medias = CampaignMediaDetailSerializer(many=True, read_only=True)
    elements = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Campaign
        fields = [
            "campaign_id",
            "title",
            "status",
            "medias",
            "elements",
            "ai_report",
            "budget",
            "hope_start_date",
            "is_owner",
        ]

    @extend_schema_field(ElementSerializer(many=True))
    def get_elements(self, obj: Campaign):
        elements_list = []

        for media_obj in obj.medias.all():
            media = media_obj.media
            media_id = media.media_id

            # 패키지 여부에 따라 다른 로직 적용
            if media.is_package:
                # 엘리베이터 패키지: ElevatorPKGItem의 각 elevator_ad 좌표
                if media.media_category == "elevator_pkg" and hasattr(media, "elevatorpkg"):
                    for pkg_item in media.elevatorpkg.elevatorpkgitem_set.all():
                        elevator_ad = pkg_item.elevator_ad
                        for coord in elevator_ad.media_coordinates.all():
                            if coord.coordinate and coord.coordinate.lat and coord.coordinate.lon:
                                elements_list.append(
                                    {
                                        "media_id": media_id,
                                        "element_name": elevator_ad.name,  # 엘리베이터 단일 매체 이름
                                        "lat": Decimal(str(coord.coordinate.lat)),
                                        "lon": Decimal(str(coord.coordinate.lon)),
                                    }
                                )

                # 버스 패키지: busad의 ad_items에서 정류장 이름과 좌표
                elif media.media_category == "bus_pkg" and hasattr(media, "busad"):
                    bus_stop_items = getattr(media.busad, "_prefetched_bus_stop_items", [])
                    if not bus_stop_items:  # prefetch되지 않았다면 직접 조회
                        bus_stop_items = media.busad.ad_items.all()

                    for item in bus_stop_items:
                        if item.bus_stop and item.bus_stop.lat and item.bus_stop.lon:
                            elements_list.append(
                                {
                                    "media_id": media_id,
                                    "element_name": item.bus_stop.name,  # 버스 정류장 이름
                                    "lat": Decimal(str(item.bus_stop.lat)),
                                    "lon": Decimal(str(item.bus_stop.lon)),
                                }
                            )
            else:
                # 단일 상품
                if media.media_category == "bus" and hasattr(media, "busad"):
                    # BusAd의 경우 BusStop에서 좌표 가져오기
                    bus_stop_items = getattr(media.busad, "_prefetched_bus_stop_items", [])
                    if not bus_stop_items:  # prefetch되지 않았다면 직접 조회
                        bus_stop_items = media.busad.ad_items.all()

                    for item in bus_stop_items:
                        if item.bus_stop and item.bus_stop.lat and item.bus_stop.lon:
                            elements_list.append(
                                {
                                    "media_id": media_id,
                                    "element_name": media.name,  # 단일 매체 자신의 이름
                                    "lat": Decimal(str(item.bus_stop.lat)),
                                    "lon": Decimal(str(item.bus_stop.lon)),
                                }
                            )
                else:
                    # BillboardAD, ElevatorAD의 경우 MediaCoordinate에서 좌표 가져오기
                    coordinates = getattr(media, "_prefetched_coordinates", [])
                    if not coordinates:  # prefetch되지 않았다면 직접 조회
                        coordinates = media.media_coordinates.all()

                    for coord in coordinates:
                        if coord.coordinate and coord.coordinate.lat and coord.coordinate.lon:
                            elements_list.append(
                                {
                                    "media_id": media_id,
                                    "element_name": media.name,  # 단일 매체 자신의 이름
                                    "lat": Decimal(str(coord.coordinate.lat)),
                                    "lon": Decimal(str(coord.coordinate.lon)),
                                }
                            )

        return elements_list

    def get_is_owner(self, obj: Campaign) -> bool:
        """
        현재 요청 사용자가 캠페인 소유자인지 확인
        """
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return obj.user_id == request.user.id
        return False


class CampaignMediaOptionSerializer(serializers.ModelSerializer):
    """
    campaign_media의 option 조회 Serializer
    """

    options = serializers.SerializerMethodField()

    class Meta:
        model = CampaignMedia
        fields = ["campaign_item_id", "media_id", "options"]

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_options(self, obj: CampaignMedia):
        # Prefetch된 CampaignOption -> Option 사용
        options_list = getattr(obj, "_prefetched_options_list", [])
        return [OptionDetailSerializer(co.option).data for co in options_list if co.option]


class CampaignMediaUpdateFormSerializer(serializers.Serializer):
    """
    campaign media 수정 Serializer
    """

    campaign_item_id = serializers.IntegerField()
    period_value = serializers.IntegerField(min_value=1, required=False)
    option_ids = serializers.ListField(child=serializers.IntegerField(), required=False)

    def validate(self, data):
        campaign_item_id = data.get("campaign_item_id")
        option_ids = data.get("option_ids")

        if option_ids:
            # CampaignMedia 존재 확인
            try:
                campaign_media = CampaignMedia.objects.select_related("media").get(pk=campaign_item_id)
            except CampaignMedia.DoesNotExist:
                raise serializers.ValidationError(
                    {"campaign_item_id": f"CampaignMedia ID {campaign_item_id} not found."}, code="not_found"
                )

            # 옵션 목록 유효성 검사
            selected_options = Option.objects.filter(pk__in=option_ids)
            if selected_options.count() != len(option_ids):
                raise serializers.ValidationError(
                    {"option_ids": "One or more option IDs provided are invalid."}, code="invalid_options"
                )

            # 해당 매체에 연결된 옵션인지 검증
            media_id = campaign_media.media.media_id
            media_option_ids = set(
                Option.objects.filter(media_options__media_id=media_id).values_list("option_id", flat=True)
            )
            invalid_option_ids = set(option_ids) - media_option_ids
            if invalid_option_ids:
                raise serializers.ValidationError(
                    {"option_ids": f"Options {list(invalid_option_ids)} are not linked to media {media_id}."},
                    code="invalid_media_options",
                )

            data["campaign_media"] = campaign_media
            data["selected_options"] = selected_options

        return data


class CampaignMediaUpdateSerializer(serializers.Serializer):
    campaign_items = CampaignMediaUpdateFormSerializer(many=True)


class CampaignCreateSerializer(serializers.ModelSerializer):
    """
    새로운 캠페인 생성 Serializer
    """

    campaign_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = Campaign
        fields = ["campaign_id", "title"]


class CampaignMediaAddSerializer(serializers.ModelSerializer):
    """
    기존 캠페인에 새로운 CampaignMedia 항목과 옵션을 추가하기 위한 Serializer.
    가격은 (SUM(선택된 옵션 가격) * period_value)로 계산됩니다.
    """

    # 입력 필드: media는 PK를 받음 (write_only)
    media_id = serializers.IntegerField(write_only=True, help_text="추가할 Media 모델의 ID")

    # 💡 options는 option_id 리스트를 받습니다. (write_only)
    options = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, min_length=1, help_text="선택된 Option 모델의 ID 리스트"
    )

    # 출력 필드 (read_only)
    campaign_item_id = serializers.IntegerField(source="pk", read_only=True)
    campaign = serializers.PrimaryKeyRelatedField(read_only=True)  # 출력 시 campaign_id 표시용

    class Meta:
        model = CampaignMedia
        # campaign, price는 입력 필드가 아니며, media는 media_id로 대체됩니다.
        fields = ["campaign_item_id", "campaign", "media_id", "price", "period_value", "period_type", "options"]
        read_only_fields = ["price", "campaign"]

    def validate(self, data):
        # Context에서 URL 파라미터와 사용자 정보를 가져옵니다.
        campaign_id = self.context.get("campaign_id")
        user = self.context.get("user")

        # 0. campaign_media 중복 검사 - 중복시 업데이트 모드로 변경
        existing_campaign_media = CampaignMedia.objects.filter(campaign=campaign_id, media_id=data["media_id"]).first()
        if existing_campaign_media:
            data["update_mode"] = True
            data["existing_campaign_media"] = existing_campaign_media
        else:
            data["update_mode"] = False

        # 1. Campaign 유효성 검사 (사용자 소유권 포함)
        try:
            campaign = Campaign.objects.get(pk=campaign_id, user=user)
            # 캠페인 상태 확인 (계획중인 것만 매체 추가 가능)
            if campaign.status != "계획중":
                raise serializers.ValidationError(
                    {"campaign_status": "계획중인 캠페인에만 매체를 추가할 수 있습니다."}, code="invalid_status"
                )
        except Campaign.DoesNotExist:
            raise serializers.ValidationError(
                {"campaign_id": f"Campaign ID {campaign_id} not found or unauthorized."}, code="unauthorized"
            )

        # 2. Media 유효성 검사
        media_id = data.get("media_id")
        try:
            media = Media.objects.get(pk=media_id)
        except Media.DoesNotExist:
            raise serializers.ValidationError({"media_id": f"Media ID {media_id} not found."}, code="not_found")

        # 2-1. 엘리베이터/버스 중복 검증 (업데이트 모드가 아닐 때만)
        if not data.get("update_mode"):
            # 현재 캠페인의 기존 매체들 조회
            existing_medias = (
                CampaignMedia.objects.filter(campaign=campaign)
                .select_related("media", "media__elevatorad", "media__elevatorpkg", "media__busad")
                .prefetch_related("media__elevatorpkg__elevatorpkgitem_set__elevator_ad")
            )

            # 추가하려는 매체 정보
            adding_media = media
            conflicting_medias = []

            # 엘리베이터 중복 검증
            if adding_media.media_category in ["elevator", "elevator_pkg"]:
                # 추가하려는 매체가 패키지인 경우 포함된 단일 매체 ID들 추출
                if adding_media.is_package and hasattr(adding_media, "elevatorpkg"):
                    adding_elevator_ids = set(
                        adding_media.elevatorpkg.elevatorpkgitem_set.values_list("elevator_ad_id", flat=True)
                    )
                else:
                    adding_elevator_ids = {adding_media.media_id}

                # 기존 매체들 검사
                for existing_cm in existing_medias:
                    existing_media = existing_cm.media
                    if existing_media.media_category in ["elevator", "elevator_pkg"]:
                        # 기존 매체가 패키지인 경우 포함된 단일 매체 ID들 추출
                        if existing_media.is_package and hasattr(existing_media, "elevatorpkg"):
                            existing_elevator_ids = set(
                                existing_media.elevatorpkg.elevatorpkgitem_set.values_list("elevator_ad_id", flat=True)
                            )
                        else:
                            existing_elevator_ids = {existing_media.media_id}

                        # 중복 확인
                        if adding_elevator_ids & existing_elevator_ids:
                            conflicting_medias.append(existing_media.name)

            # 버스 중복 검증 (정류장 기준)
            elif adding_media.media_category in ["bus", "bus_pkg"]:
                # 추가하려는 매체의 정류장 코드들 추출
                if hasattr(adding_media, "busad"):
                    from apps.medias.models import BusStopItem

                    adding_stop_codes = set(
                        BusStopItem.objects.filter(bus_ad=adding_media.busad).values_list("bus_stop__code", flat=True)
                    )
                else:
                    adding_stop_codes = set()

                # 기존 매체들 검사
                for existing_cm in existing_medias:
                    existing_media = existing_cm.media
                    if existing_media.media_category in ["bus", "bus_pkg"]:
                        if hasattr(existing_media, "busad"):
                            existing_stop_codes = set(
                                BusStopItem.objects.filter(bus_ad=existing_media.busad).values_list(
                                    "bus_stop__code", flat=True
                                )
                            )
                        else:
                            existing_stop_codes = set()

                        # 정류장 중복 확인
                        if adding_stop_codes & existing_stop_codes:
                            conflicting_medias.append(existing_media.name)

            # 중복이 있으면 에러 메시지 반환
            if conflicting_medias:
                error_message = f"{adding_media.name} - 중복되는 매체: {', '.join(conflicting_medias)}"
                raise serializers.ValidationError({"duplicate_media": error_message}, code="duplicate_media")

        # 3. Options 유효성 검사 및 가격 계산
        option_ids = data.get("options")

        # 옵션 목록을 가져옵니다.
        selected_options = Option.objects.filter(pk__in=option_ids)
        if selected_options.count() != len(option_ids):
            # 사용자가 전달한 ID 중 유효하지 않은 ID가 섞여있습니다.
            raise serializers.ValidationError(
                {"options": "One or more option IDs provided are invalid."}, code="invalid_options"
            )

        # 해당 매체에 연결된 옵션인지 검증
        media_option_ids = set(
            Option.objects.filter(media_options__media_id=media_id).values_list("option_id", flat=True)
        )
        invalid_option_ids = set(option_ids) - media_option_ids
        if invalid_option_ids:
            raise serializers.ValidationError(
                {"options": f"Options {list(invalid_option_ids)} are not linked to media {media_id}."},
                code="invalid_media_options",
            )

        # 💡 가격 계산: SUM(option.price) * period_value
        total_option_price = sum(option.price for option in selected_options)
        period_value = data.get("period_value")
        calculated_price = total_option_price * period_value

        # 생성에 필요한 객체와 계산된 값을 validated_data에 추가합니다.
        data["campaign_instance"] = campaign
        data["media_instance"] = media
        data["calculated_price"] = calculated_price
        data["selected_options"] = selected_options

        return data

    @transaction.atomic
    def create(self, validated_data):
        # 1. 생성에 필요한 인스턴스와 계산된 값들을 추출
        campaign = validated_data.pop("campaign_instance")
        media = validated_data.pop("media_instance")
        price = validated_data.pop("calculated_price")
        selected_options = validated_data.pop("selected_options")
        update_mode = validated_data.pop("update_mode")

        if update_mode:
            # 기존 매체가 있는 경우 - 옵션만 업데이트
            existing_campaign_media = validated_data.pop("existing_campaign_media")

            # 기존 CampaignOption 삭제
            CampaignOption.objects.filter(campaign_media=existing_campaign_media).delete()

            # period_value 업데이트 (price는 None으로 유지)
            existing_campaign_media.period_value = validated_data["period_value"]
            if "period_type" in validated_data:
                existing_campaign_media.period_type = validated_data["period_type"]
            existing_campaign_media.save()

            # 새로운 CampaignOption 생성
            campaign_options_to_create = [
                CampaignOption(campaign_media=existing_campaign_media, option=option) for option in selected_options
            ]
            CampaignOption.objects.bulk_create(campaign_options_to_create)

            return existing_campaign_media
        else:
            # 새 매체 생성 (price는 None으로 설정)
            campaign_media = CampaignMedia.objects.create(
                campaign=campaign,
                media=media,
                price=None,
                period_value=validated_data["period_value"],
                period_type=validated_data["period_type"],
            )

            # CampaignOption 인스턴스 Bulk 생성 (CampaignMedia에 종속)
            campaign_options_to_create = [
                CampaignOption(campaign_media=campaign_media, option=option) for option in selected_options
            ]
            CampaignOption.objects.bulk_create(campaign_options_to_create)

            return campaign_media


class CampaignUpdateSerializer(serializers.ModelSerializer):
    budget = serializers.IntegerField(required=False, min_value=0)
    hope_start_date = serializers.DateTimeField(required=False)
    title = serializers.CharField(required=False, max_length=30)

    class Meta:
        model = Campaign
        fields = ["budget", "hope_start_date", "title"]

    def validate(self, data):
        if not data:
            raise serializers.ValidationError("적어도 하나의 필드는 수정되어야 합니다.")
        return data

    def validate_hope_start_date(self, value):
        from django.utils import timezone

        if value and value.date() < timezone.now().date():
            raise serializers.ValidationError("현재 날짜 이전일 수 없습니다.")
        return value
