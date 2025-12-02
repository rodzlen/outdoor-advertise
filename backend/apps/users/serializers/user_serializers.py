from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

User = get_user_model()


class UserSignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    terms_agreed = serializers.DictField(child=serializers.BooleanField(), write_only=True, required=False)
    is_profile_completed = serializers.BooleanField(default=True)
    email = serializers.EmailField(validators=[])
    phone = serializers.CharField(validators=[])

    class Meta:
        model = User
        fields = [
            "email",
            "password",
            "password_confirm",
            "company_name",
            "name",
            "phone",
            "terms_agreed",
            "is_profile_completed",
        ]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("이미 사용중인 이메일입니다.")
        return value

    def validate_phone(self, value):
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("이미 사용중인 번호입니다.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError("비밀번호가 일치하지 않습니다.")
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm", None)
        validated_data.pop("terms_agreed", {})  # 약관 데이터는 뷰에서 처리

        user = User.objects.create_user(**validated_data)
        return user


class UserLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, attrs):
        email = attrs.get("email")
        password = attrs.get("password")

        if email and password:
            user = authenticate(request=self.context.get("request"), email=email, password=password)
            if not user:
                raise serializers.ValidationError("이메일 또는 비밀번호가 잘못되었습니다.")
            if not user.is_active:
                raise serializers.ValidationError("비활성화된 계정입니다.")
        else:
            raise serializers.ValidationError("이메일과 비밀번호를 입력해주세요.")

        attrs["user"] = user
        return attrs


class UserProfileSerializer(serializers.ModelSerializer):
    """일반 사용자용 프로필 시리얼라이저 - 최소한의 정보만 노출"""

    class Meta:
        model = User
        fields = ["id", "email", "company_name", "name", "phone", "role"]
        read_only_fields = ["id", "email"]


class UserUpdateSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(required=False)
    name = serializers.CharField(required=False)
    phone = serializers.CharField(required=False, validators=[])
    
    class Meta:
        model = User
        fields = ["company_name", "name", "phone"]

    def validate_phone(self, value):
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("이미 사용중인 번호입니다.")
        return value
    def update(self, instance, validated_data):
        instance.company_name = validated_data.get("company_name", instance.company_name)
        instance.name = validated_data.get("name", instance.name)
        instance.phone = validated_data.get("phone", instance.phone)
        instance.save()
        return instance


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField()
    new_password = serializers.CharField(validators=[validate_password])
    new_password_confirm = serializers.CharField()

    def validate_current_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("현재 비밀번호가 올바르지 않습니다.")
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError("새 비밀번호가 일치하지 않습니다.")
        return attrs

    def save(self, **kwargs):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save()
        return user


class UserProfileCompleteSerializer(serializers.ModelSerializer):
    phone = serializers.CharField(validators=[])

    class Meta:
        model = User
        fields = ["company_name", "name", "phone"]
        read_only_fields = ["id", "email"]

    def validate_phone(self, value):
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("이미 사용중인 번호입니다.")
        return value

    def validate(self, attrs):
        if attrs["company_name"].strip() == "":
            raise serializers.ValidationError("회사명을 입력해 주세요")
        if attrs["name"].strip() == "":
            raise serializers.ValidationError("이름을 입력해 주세요")
        if attrs["phone"].strip() == "":
            raise serializers.ValidationError("전화번호를 입력해 주세요")
        return attrs

    def update(self, instance, validated_data):
        instance.company_name = validated_data.get("company_name", instance.company_name)
        instance.name = validated_data.get("name", instance.name)
        instance.phone = validated_data.get("phone", instance.phone)
        instance.is_profile_completed = True
        instance.save()
        return instance
