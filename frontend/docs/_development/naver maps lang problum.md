# 지도 마커 클릭 시 고정된 좌표로 이동되는 문제 해결

## 📝 문제 설명

네이버 지도에서 마커를 클릭할 때 클릭한 마커의 위치로 이동하지 않고, 항상 특정 좌표(지도 초기 중심점)로 이동하는 문제가 발생했습니다.

### 증상
- 강남역 마커 클릭 → 한남대교 등 다른 위치로 이동
- 마커별 고유 좌표가 있음에도 불구하고 같은 위치로 이동
- InfoWindow는 정상적으로 표시되나 지도 위치가 의도하지 않게 변경됨

## 🔍 문제 원인 분석

### 1. 초기 문제: 이벤트 리스너 중복 등록

```javascript
// 문제가 있었던 코드 (naver-map.tsx)

// 102-107줄: 첫 번째 클릭 이벤트
if (onMarkerClick) {
  naver.maps.Event.addListener(marker, 'click', () => {
    onMarkerClick(markerData)
  })
}

// 185-211줄: 두 번째 클릭 이벤트 (중복!)
naver.maps.Event.addListener(marker, 'click', () => {
  // InfoWindow 관련 로직
})
```

**문제점**: 마커 클릭 시 두 개의 이벤트가 동시에 실행되어 예상치 못한 동작 발생

### 2. 핵심 문제: center prop의 useEffect 의존성

```javascript
// 문제가 있었던 코드
useEffect(() => {
  if (!mapInstance) return
  mapInstance.setCenter(new naver.maps.LatLng(center.lat, center.lng))
}, [center, mapInstance])  // center가 변경될 때마다 실행됨!
```

**문제 발생 시나리오**:
1. 사용자가 마커 클릭
2. `handleMarkerClick` 함수 실행 → `setSelectedMedia(marker.id)`
3. 상태 업데이트로 인한 컴포넌트 재렌더링
4. useEffect 재실행 → `mapCenter` (추천 미디어들의 평균 좌표)로 강제 이동
5. `panTo`로 이동했던 마커 위치가 무시됨

### 3. 추가 문제: InfoWindow의 autoPan 기본 동작

```javascript
// 이전 코드: autoPan이 기본으로 활성화됨
customOverlay = new naver.maps.InfoWindow({
  content: overlayContent,
  // disableAutoPan이 없음 (기본값: false)
})
```

**문제점**: InfoWindow가 열릴 때 자동으로 전체 InfoWindow가 보이도록 지도가 이동

## ✅ 해결 방법

### 1. 이벤트 리스너 통합

```javascript
// 수정된 코드: 하나의 이벤트 리스너로 통합
naver.maps.Event.addListener(marker, 'click', () => {
  // onMarkerClick 콜백 실행
  if (onMarkerClick) {
    onMarkerClick(markerData)
  }

  // InfoWindow 로직
  if (customOverlay && customOverlay.getMap()) {
    customOverlay.setMap(null)
    customOverlay = null
  } else {
    // InfoWindow 생성 및 표시
  }
})
```

### 2. center prop useEffect 수정

```javascript
// 수정된 코드: center 의존성 제거
useEffect(() => {
  if (!mapInstance) return
  // 초기 설정 시에만 중심점 설정
  // 이후에는 사용자 인터랙션(panTo 등)으로만 중심점 변경
}, [mapInstance])  // center 의존성 제거!
```

**해결 효과**:
- 컴포넌트 재렌더링이 발생해도 지도 중심이 초기화되지 않음
- 사용자가 이동시킨 위치가 유지됨

### 3. InfoWindow autoPan 비활성화

```javascript
// 수정된 코드
customOverlay = new naver.maps.InfoWindow({
  content: overlayContent,
  borderWidth: 0,
  disableAnchor: true,
  backgroundColor: 'transparent',
  pixelOffset: new naver.maps.Point(0, -10),
  maxWidth: 300,
  disableAutoPan: true, // 자동 지도 이동 비활성화 추가!
})
```

### 4. 마커 클릭 시 해당 위치로 이동

```javascript
// 마커 클릭 이벤트 내부
naver.maps.Event.addListener(marker, 'click', () => {
  // 디버그 로그 (개발 중에만 사용)
  console.log('클릭한 마커:', {
    name: markerData.title,
    lat: markerData.lat,
    lng: markerData.lng
  })

  // 마커 위치로 부드럽게 이동
  const markerPosition = new naver.maps.LatLng(markerData.lat, markerData.lng)
  mapInstance.panTo(markerPosition)  // 클릭한 마커 위치로 이동

  // InfoWindow 표시
  customOverlay.open(mapInstance, marker)
})
```

## 📊 결과 확인

### 콘솔 로그 출력 예시
```
클릭한 마커: {
    "name": "강남역 대형 전광판",
    "lat": 37.498,
    "lng": 127.028
}
이동할 좌표: (lat:37.498,lng:127.028)
현재 지도 중심: (lat:37.49896,lng:127.0297703)
이동 후 지도 중심: (lat:37.4981258,lng:127.0282038)
```

### 개선된 동작
1. ✅ 마커 클릭 시 해당 마커 위치로 정확히 이동
2. ✅ InfoWindow가 열려도 추가적인 지도 이동 없음
3. ✅ 컴포넌트 재렌더링이 발생해도 현재 위치 유지
4. ✅ 부드러운 이동 애니메이션 적용

## 🎯 핵심 교훈

### React와 지도 API 통합 시 주의사항

1. **useEffect 의존성 배열 관리**
   - props로 받은 값을 useEffect에서 사용할 때 주의
   - 초기 설정과 업데이트를 구분해서 처리

2. **지도 API의 기본 동작 이해**
   - InfoWindow의 autoPan 같은 기본 동작 파악
   - 필요시 명시적으로 비활성화

3. **이벤트 리스너 중복 방지**
   - 여러 기능을 하나의 이벤트 리스너로 통합
   - 조건부 로직으로 분기 처리

4. **상태 관리와 부수 효과 분리**
   - 상태 변경이 의도하지 않은 부수 효과를 일으키지 않도록 주의
   - 사용자 인터랙션과 자동 동작을 명확히 구분

## 🔧 관련 파일

- `/src/components/naver-map/naver-map.tsx` - 네이버 지도 컴포넌트
- `/src/app/campaign/ai-report/_components/map-view-section.tsx` - AI 리포트 지도 섹션

## 📅 해결 일자

2025년 1월 16일