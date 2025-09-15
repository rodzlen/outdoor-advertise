# 🔍 무한 루프 문제 정확한 원인 분석

## 📅 분석 정보
- **날짜**: 2025-09-14
- **문제**: 위치 선택 버튼 클릭 시 Maximum update depth exceeded 에러
- **발생 위치**: Enterprise Campaign Wizard - Step 1 (위치 선택)

## 🎯 문제의 핵심 원인

### 무한 루프 발생 메커니즘

```
1. 사용자가 "전국" 버튼 클릭
   ↓
2. handleQuickSelect() 실행
   ↓
3. updateLocationSelection() 호출 (store 함수)
   ↓
4. store 상태 업데이트
   ↓
5. validateStep(1) 자동 실행
   ↓
6. setStepCompleted(1, validation.isValid) 실행
   ↓
7. completedSteps 상태 변경
   ↓
8. 모든 컴포넌트 재렌더링
   ↓
9. 어딘가에서 updateLocationSelection이 다시 트리거됨
   ↓
10. 2-9 무한 반복
```

## 🔬 상세 분석

### 1. 직접적인 원인: Store의 updateLocationSelection 함수

```typescript
// enterprise-wizard-store.ts (line 139-151)
updateLocationSelection: (locationSelection: Partial<LocationSelection>) => {
  set((state) => ({
    currentCampaign: {
      ...state.currentCampaign,
      locationSelection: { ...(state.currentCampaign.locationSelection || { selectedAreas: [] }), ...locationSelection } as LocationSelection,
    },
    isSaved: false,
  }))
  // 🚨 문제 지점: 매번 validation과 setStepCompleted 호출
  const { validateStep, setStepCompleted } = get()
  const validation = validateStep(1)
  setStepCompleted(1, validation.isValid)
}
```

### 2. 문제가 되는 부분

1. **과도한 부수 효과(Side Effects)**
   - `updateLocationSelection`은 단순히 위치를 업데이트하는 것이 아니라
   - 매번 validation을 실행하고
   - completedSteps 상태를 변경함

2. **setStepCompleted의 문제**
   ```typescript
   // line 424-431
   setStepCompleted: (step: number, completed: boolean) => {
     if (step < 1 || step > 5) return  // 🚨 여전히 5로 체크
     set((state) => {
       const newCompletedSteps = [...state.completedSteps]
       newCompletedSteps[step - 1] = completed
       return { completedSteps: newCompletedSteps }
     })
   }
   ```

3. **재렌더링 트리거 체인**
   - completedSteps 변경 → 모든 컴포넌트 재렌더링
   - WizardHeader, WizardNavigation 등 모든 컴포넌트가 completedSteps를 구독
   - 재렌더링 중 어떤 컴포넌트가 다시 updateLocationSelection을 호출할 가능성

### 3. 추가 문제점

1. **Step 범위 불일치**
   - `setStepCompleted`와 `isStepCompleted`는 여전히 step 5까지 체크
   - 실제로는 4단계만 존재

2. **불필요한 validation 호출**
   - 매 업데이트마다 validation 실행
   - validation 결과가 변경되지 않아도 setStepCompleted 호출

## 🛠️ 해결 방안

### 즉시 수정 (Quick Fix)

1. **updateLocationSelection에서 자동 validation 제거**
```typescript
updateLocationSelection: (locationSelection: Partial<LocationSelection>) => {
  set((state) => ({
    currentCampaign: {
      ...state.currentCampaign,
      locationSelection: { ...(state.currentCampaign.locationSelection || { selectedAreas: [] }), ...locationSelection } as LocationSelection,
    },
    isSaved: false,
  }))
  // validation 호출 제거
}
```

2. **명시적 validation 호출**
   - 필요한 시점(예: 다음 버튼 클릭)에만 validation 실행

### 근본적 해결 (Long-term Fix)

1. **상태 업데이트와 validation 분리**
   - 상태 업데이트 함수는 순수하게 상태만 변경
   - validation은 별도의 effect나 computed value로 처리

2. **React 18 useSyncExternalStore 활용**
   - Zustand의 상태 구독을 최적화
   - 불필요한 재렌더링 방지

3. **Step 범위 통일**
   - 모든 곳에서 4단계로 통일
   - Magic number 제거하고 상수로 관리

## 📊 영향 범위

### 현재 영향
- Step 1 위치 선택 기능 완전 불능
- 전체 위자드 진행 불가
- 사용자 경험 치명적 손상

### 잠재적 영향
- 다른 Step의 update 함수들도 같은 패턴 사용 중
- updateDuration, updateAdRange 등도 동일한 문제 가능성

## 🎯 권장 조치

### 1단계: 긴급 수정
- updateLocationSelection에서 validation 로직 제거
- Step 범위 4로 통일

### 2단계: 전체 검토
- 모든 update 함수 패턴 검토
- 불필요한 side effect 제거

### 3단계: 구조 개선
- 상태 관리 로직 리팩토링
- validation을 computed value로 변경 고려

## 📝 결론

무한 루프의 근본 원인은 **상태 업데이트 함수 내부에서 또 다른 상태를 변경하는 부수 효과**입니다. 이는 React의 기본 원칙인 "순수 함수" 원칙을 위반하며, 예측 불가능한 동작을 야기합니다.

즉시 수정이 필요하며, 장기적으로는 상태 관리 구조 자체를 개선해야 합니다.