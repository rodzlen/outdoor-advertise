name: "기본 PRP 템플릿 v2 - 검증 루프를 갖춘 컨텍스트 중심"
description: |

## 목적
AI 에이전트가 반복적 개선을 통해 작동하는 코드를 달성하기 위한 충분한 컨텍스트와 자체 검증 기능으로 기능을 구현할 수 있도록 최적화된 템플릿이다.

## 핵심 원칙
1. **컨텍스트가 핵심이다**: 모든 필요한 문서, 예시, 주의사항을 포함한다
2. **검증 루프**: AI가 실행하고 수정할 수 있는 실행 가능한 테스트/린트를 제공한다
3. **정보 밀도**: 코드베이스의 키워드와 패턴을 사용한다
4. **점진적 성공**: 간단하게 시작하고, 검증한 후, 향상시킨다
5. **전역 규칙**: CLAUDE.md의 모든 규칙을 반드시 따른다

---

## 목표
[무엇을 구축해야 하는지 - 최종 상태와 요구사항을 구체적으로 명시한다]

## 이유
- [비즈니스 가치와 사용자 영향]
- [기존 기능과의 통합]
- [이것이 해결하는 문제와 대상]

## 무엇
[사용자에게 보이는 동작과 기술적 요구사항]

### 성공 기준
- [ ] [구체적이고 측정 가능한 결과]

## 필요한 모든 컨텍스트

### 문서 및 참조 (기능 구현에 필요한 모든 컨텍스트를 나열한다)
```yaml
# 반드시 읽어야 함 - 컨텍스트 창에 포함한다
- url: [공식 API 문서 URL]
  why: [필요한 특정 섹션/메서드]
  
- file: [path/to/example.py]
  why: [따라야 할 패턴, 피해야 할 함정]
  
- doc: [라이브러리 문서 URL] 
  section: [일반적인 함정에 대한 특정 섹션]
  critical: [일반적인 오류를 방지하는 핵심 통찰력]

- docfile: [PRPs/ai_docs/file.md]
  why: [사용자가 프로젝트에 붙여넣은 문서]

```

### 현재 코드베이스 트리 (프로젝트 루트에서 `tree` 실행하여 코드베이스 개요를 얻는다)
```bash

```

### 추가할 파일과 파일의 책임이 포함된 원하는 코드베이스 트리
```bash

```

### 우리 코드베이스의 알려진 주의사항 및 라이브러리 특이사항
```python
# 중요: [라이브러리 이름]은 [특정 설정]을 요구한다
# 예: FastAPI는 엔드포인트에 비동기 함수를 요구한다
# 예: 이 ORM은 1000개 이상의 레코드 일괄 삽입을 지원하지 않는다
# 예: 우리는 pydantic v2를 사용하고  
```

## 구현 청사진

### 데이터 모델 및 구조

핵심 데이터 모델을 생성하여 타입 안전성과 일관성을 보장한다.
```python
예시: 
 - ORM 모델
 - pydantic 모델
 - pydantic 스키마
 - pydantic 검증자

```

### PRP를 완료하기 위해 수행해야 할 작업 목록을 완료 순서대로 나열한다

```yaml
작업 1:
MODIFY src/existing_module.py:
  - FIND 패턴: "class OldImplementation"
  - INJECT "def __init__"를 포함하는 줄 뒤에
  - PRESERVE 기존 메서드 시그니처

CREATE src/new_feature.py:
  - MIRROR 패턴 출처: src/similar_feature.py
  - MODIFY 클래스 이름과 핵심 로직
  - KEEP 오류 처리 패턴을 동일하게

...(...)

작업 N:
...

```


### 각 작업에 필요에 따라 추가되는 작업별 의사 코드
```python

# 작업 1
# 중요한 세부사항이 포함된 의사 코드 - 전체 코드를 작성하지 않는다
async def new_feature(param: str) -> Result:
    # 패턴: 항상 입력을 먼저 검증한다 (src/validators.py 참조)
    validated = validate_input(param)  # ValidationError를 발생시킨다
    
    # 주의사항: 이 라이브러리는 연결 풀링을 요구한다
    async with get_connection() as conn:  # src/db/pool.py 참조
        # 패턴: 기존 재시도 데코레이터 사용
        @retry(attempts=3, backoff=exponential)
        async def _inner():
            # 중요: API는 10 req/sec 초과 시 429를 반환한다
            await rate_limiter.acquire()
            return await external_api.call(validated)
        
        result = await _inner()
    
    # 패턴: 표준화된 응답 형식
    return format_response(result)  # src/utils/responses.py 참조
```

### 통합 지점
```yaml
DATABASE:
  - migration: "users 테이블에 'feature_enabled' 컬럼 추가"
  - index: "CREATE INDEX idx_feature_lookup ON users(feature_id)"
  
CONFIG:
  - 추가 위치: config/settings.py
  - 패턴: "FEATURE_TIMEOUT = int(os.getenv('FEATURE_TIMEOUT', '30'))"
  
ROUTES:
  - 추가 위치: src/api/routes.py  
  - 패턴: "router.include_router(feature_router, prefix='/feature')"
```

## 검증 루프

### 레벨 1: 구문 및 스타일
```bash
# 이것을 먼저 실행한다 - 진행하기 전에 모든 오류를 수정한다
ruff check src/new_feature.py --fix  # 가능한 것은 자동 수정
mypy src/new_feature.py              # 타입 검사

# 예상: 오류 없음. 오류가 있으면 오류를 읽고 수정한다.
```

### 레벨 2: 각 새 기능/파일/함수에 대한 단위 테스트 - 기존 테스트 패턴을 사용한다
```python
# 다음 테스트 케이스로 test_new_feature.py를 생성한다:
def test_happy_path():
    """기본 기능이 작동한다"""
    result = new_feature("valid_input")
    assert result.status == "success"

def test_validation_error():
    """유효하지 않은 입력은 ValidationError를 발생시킨다"""
    with pytest.raises(ValidationError):
        new_feature("")

def test_external_api_timeout():
    """타임아웃을 우아하게 처리한다"""
    with mock.patch('external_api.call', side_effect=TimeoutError):
        result = new_feature("valid")
        assert result.status == "error"
        assert "timeout" in result.message
```

```bash
# 통과할 때까지 실행하고 반복한다:
uv run pytest test_new_feature.py -v
# 실패하면: 오류를 읽고, 근본 원인을 이해하고, 코드를 수정하고, 재실행한다 (통과를 위해 모의 객체를 사용하지 않는다)
```

### 레벨 3: 통합 테스트
```bash
# 서비스를 시작한다
uv run python -m src.main --dev

# 엔드포인트를 테스트한다
curl -X POST http://localhost:8000/feature \
  -H "Content-Type: application/json" \
  -d '{"param": "test_value"}'

# 예상: {"status": "success", "data": {...}}
# 오류가 있으면: logs/app.log에서 스택 추적을 확인한다
```

## 최종 검증 체크리스트
- [ ] 모든 테스트 통과: `uv run pytest tests/ -v`
- [ ] 린팅 오류 없음: `uv run ruff check src/`
- [ ] 타입 오류 없음: `uv run mypy src/`
- [ ] 수동 테스트 성공: [특정 curl/명령]
- [ ] 오류 케이스가 우아하게 처리됨
- [ ] 로그가 유익하지만 장황하지 않음
- [ ] 필요시 문서가 업데이트됨

---

## 피해야 할 안티패턴
- ❌ 기존 패턴이 작동할 때 새 패턴을 만들지 않는다
- ❌ "작동해야 한다"고 검증을 건너뛰지 않는다  
- ❌ 실패한 테스트를 무시하지 않는다 - 수정한다
- ❌ 비동기 컨텍스트에서 동기 함수를 사용하지 않는다
- ❌ 설정이어야 할 값을 하드코딩하지 않는다
- ❌ 모든 예외를 잡지 않는다 - 구체적으로 한다