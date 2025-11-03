from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()


class AdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "company_name", "phone", "name", "last_login", "created_at"]


class UserDeleteSerializer(serializers.Serializer):
    user_ids = serializers.ListField(child=serializers.UUIDField())

    def validate(self, attrs):
        user_ids = attrs.get("user_ids")

        # 한 번의 쿼리로 존재하는 유저 ID들만 가져옴
        existing_users = User.objects.filter(id__in=user_ids)
        existing_ids = set(existing_users.values_list("id", flat=True))
        requested_ids = set(user_ids)

        # 존재하지 않는 ID들 찾기
        non_existing_ids = requested_ids - existing_ids

        if non_existing_ids:
            raise serializers.ValidationError(f"다음 유저 ID가 존재하지 않습니다: {sorted(non_existing_ids)}")
        
        # 관리자 계정 삭제 방지
        admin_ids = set(existing_users.filter(role="admin").values_list("id", flat=True))
        if admin_ids:
            raise serializers.ValidationError(f"관리자 계정은 삭제할 수 없습니다: {sorted(admin_ids)}")

        # 검증된 ID들 저장
        attrs["validated_user_ids"] = existing_ids
        return attrs


class UserDeleteResponseSerializer(serializers.Serializer):
    deleted_count = serializers.IntegerField(help_text="삭제된 유저 수")
    deleted_ids = serializers.ListField(child=serializers.UUIDField(), help_text="삭제된 유저 ID 목록")
