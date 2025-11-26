from django.core.cache import cache
from django.db.models import Q
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema, inline_serializer, OpenApiParameter

from apps.medias.models import Location, Media


class ExistLocationView(APIView):
    permission_classes = [AllowAny]
    
    @extend_schema(
        tags=["[Media] Location"],
        summary="미디어 카테고리별 존재하는 지역 목록 조회",
        description="선택한 미디어 카테고리(bus, elevator, billboard)에 실제로 존재하는 지역 데이터를 계층적으로 반환합니다.",
        parameters=[
            OpenApiParameter(
                name="media_category",
                location="path",
                description="미디어 카테고리 (bus, elevator, billboard)",
                required=True,
                type=str,
                enum=["bus", "elevator", "billboard"],
            )
        ],
        responses={
            200: inline_serializer(
                name="LocationDropdownResponse",
                fields={
                    "locations": serializers.ListField(
                        child=inline_serializer(
                            name="CityLocationData",
                            fields={
                                "city": serializers.CharField(),
                                "districts": serializers.ListField(
                                    child=inline_serializer(
                                        name="DistrictLocationData",
                                        fields={
                                            "district": serializers.CharField(allow_null=True),
                                            "towns": serializers.ListField(child=serializers.CharField()),
                                        }
                                    )
                                ),
                            }
                        )
                    )
                }
            )
        }
    )
    def get(self, request, media_category: str):
        media_category = media_category.lower()
        
        # Redis 캐시 키 설정
        cache_key = f"location_dropdown:{media_category}"
        
        # 캐시에서 데이터 확인
        cached_result = cache.get(cache_key)
        if cached_result:
            return Response(cached_result)
        
        # 미디어 카테고리별로 존재하는 지역 필터링
        if media_category == "bus":
            # 버스: 단일은 busad__ad_items를 통해, 패키지는 media_locations를 통해
            location_ids = set()
            # 단일 광고 지역
            single_locations = Media.objects.filter(
                busad__isnull=False, is_package=False, is_visible=True
            ).values_list("busad__ad_items__bus_stop__location_id", flat=True)
            location_ids.update(filter(None, single_locations))
            
            # 패키지 광고 지역
            package_locations = Media.objects.filter(
                busad__isnull=False, is_package=True, is_visible=True
            ).values_list("media_locations__location_id", flat=True)
            location_ids.update(filter(None, package_locations))
            
            exist_locations = Location.objects.filter(location_id__in=location_ids)
            
        elif media_category == "elevator":
            # 엘리베이터: 단일/패키지 모두 media_locations 사용
            location_ids = Media.objects.filter(
                Q(elevatorad__isnull=False) | Q(elevatorpkg__isnull=False),
                is_visible=True
            ).values_list("media_locations__location_id", flat=True)
            
            exist_locations = Location.objects.filter(location_id__in=filter(None, location_ids))
            
        elif media_category == "billboard":
            # 전광판: media_locations 사용
            location_ids = Media.objects.filter(
                billboardad__isnull=False, is_visible=True
            ).values_list("media_locations__location_id", flat=True)
            
            exist_locations = Location.objects.filter(location_id__in=filter(None, location_ids))
            
        else:
            return Response({"error": "지원하지 않는 미디어 카테고리입니다. (bus, elevator, billboard)"}, status=400)
        
        # 계층적 구조로 데이터 구성
        locations_dict = {}
        
        for location in exist_locations.distinct():
            city = location.city
            district = location.district
            town = location.town
            
            # city 초기화
            if city not in locations_dict:
                locations_dict[city] = {}
            
            # 세종특별자치시 특별 처리 (district가 null이지만 town이 있는 경우)
            if city == "세종특별자치시" and district is None and town:
                # district 없이 바로 town 추가
                if None not in locations_dict[city]:
                    locations_dict[city][None] = set()
                locations_dict[city][None].add(town)
            else:
                # 일반적인 경우
                if district not in locations_dict[city]:
                    locations_dict[city][district] = set()
                if town:
                    locations_dict[city][district].add(town)
        
        # 응답 데이터 구성
        result = []
        if locations_dict:  # 지역 데이터가 있는 경우에만 처리
            for city, districts_data in sorted(locations_dict.items()):
                city_data = {
                    "city": city,
                    "districts": []
                }
                
                for district, towns in sorted(districts_data.items(), key=lambda x: x[0] or ""):
                    district_data = {
                        "district": district,
                        "towns": sorted(list(towns)) if towns else []
                    }
                    city_data["districts"].append(district_data)
                
                result.append(city_data)
        
        response_data = {"locations": result}
        
        # 1시간 캐시 저장 (3600초)
        cache.set(cache_key, response_data, 3600)
        
        return Response(response_data)