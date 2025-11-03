from django.db.models import Q
from drf_spectacular.utils import extend_schema, OpenApiParameter
from drf_spectacular.types import OpenApiTypes
from rest_framework import generics

from apps.common.permissions import IsAdmin
from apps.medias.models import BusStop
from rest_framework import serializers


class BusStopSearchSerializer(serializers.ModelSerializer):
    """버스 정류소 검색용 Serializer"""
    bus_stop_code = serializers.CharField(source='code')
    bus_stop_name = serializers.CharField(source='name')
    
    class Meta:
        model = BusStop
        fields = ['bus_stop_id', 'bus_stop_code', 'bus_stop_name']


@extend_schema(
    tags=["[Admins] Bus Stop"],
    summary="버스 정류소 검색",
    description="정류소명과 위치(city, district, town)로 버스 정류소를 검색합니다.",
    parameters=[
        OpenApiParameter(
            name="search",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            description="정류소명 검색어 (부분 검색)"
        ),
        OpenApiParameter(
            name="city",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            description="시/도"
        ),
        OpenApiParameter(
            name="district",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            description="시/군/구"
        ),
        OpenApiParameter(
            name="town",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            description="동/읍/면"
        ),
    ],
    responses={200: BusStopSearchSerializer(many=True)}
)
class BusStopSearchView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = BusStopSearchSerializer
    
    def get_queryset(self):
        queryset = BusStop.objects.select_related('location')
        
        search = self.request.query_params.get('search', None)
        city = self.request.query_params.get('city', None)
        district = self.request.query_params.get('district', None)
        town = self.request.query_params.get('town', None)
        
        if search:
            queryset = queryset.filter(name__icontains=search)
            
        if city:
            queryset = queryset.filter(location__city__icontains=city)
            
        if district:
            queryset = queryset.filter(location__district__icontains=district)
            
        if town:
            queryset = queryset.filter(location__town__icontains=town)
        
        return queryset.order_by('name')