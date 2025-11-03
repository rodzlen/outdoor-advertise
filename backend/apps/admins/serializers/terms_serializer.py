from rest_framework import serializers

from apps.admins.models import Term, UserTerm


class TermAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Term
        fields = ["id", "type", "content", "version", "created_at"]
        read_only_fields = ["id", "created_at"]


class TermUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = Term
        fields = ["id", "type", "content", "version"]
        read_only_fields = ["id", "type", "content", "version"]


class UserTermSerializer(serializers.ModelSerializer):
    term = TermUserSerializer(read_only=True)

    class Meta:
        model = UserTerm
        fields = ["id", "term", "agreed_at"]
        read_only_fields = ["id", "term", "agreed_at"]

