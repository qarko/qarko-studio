# QARKO STUDIO — Web Design & Development Portfolio

> 에이전시급 미감과 100% 반응형 고전환 웹사이트·랜딩페이지 쇼케이스

[![Live Showcase](https://img.shields.io/badge/Live_Showcase-GitHub_Pages-22c55e?style=for-the-badge&logo=github)](https://qarko.github.io/qarko-studio/)

## 🌐 라이브 데모 바로가기

- **[포트폴리오 메인 허브](https://qarko.github.io/qarko-studio/)**
- **[01 | QARKO STUDIO 에이전시 랜딩 데모](https://qarko.github.io/qarko-studio/agency-landing/)**: 다크 에디토리얼 테마, 4열 비대칭 벤토 그리드, 모바일 375px 독 바 및 접근성 견적 모달 시트.
- **[02 | CALM AI 모던 SaaS 쇼케이스 데모](https://qarko.github.io/qarko-studio/saas-showcase/)**: 웜 미니멀 테마, 인터랙티브 텍스트 요약 시뮬레이터, 키보드 접근성 탭 및 비교 요금제 매트릭스.

---

## 🛠️ 품질 검증 및 기술 스펙

- **100% 무의존 자립 실행**: 빌드나 서버 없이 단독 HTML/CSS/JS로 즉시 렌더링
- **WCAG 웹 접근성 통과**: axe-core 접근성 위반 0건 준수
- **실리콘밸리 인터랙션 디자인 시스템**: Aceternity UI 인터랙션 컴포넌트 아키텍처 및 벤토 그리드 표준 준수
- **64개 해상도 검증**: Chromium/WebKit 기반 320px ~ 1920px 완벽 반응형 대응
- **Zero AI Slop**: 교과서식 AI 주석 및 불필요한 번들 제거, 프론트엔드 개인정보 노출 차단

---

## 🎬 히어로 — 실시간 WebGL 레이어

메인 허브의 히어로는 Three.js(WebGL2) · GSAP ScrollTrigger · Lenis로 구성된 실시간 3D 레이어를 씁니다.

| 항목 | 값 |
|---|---|
| 렌더 | Three.js r187 · ACESFilmic 톤매핑 · PMREM 환경광 |
| 번들 | `shared/vendor/hero-vendor.min.js` 678KB (gzip 190KB) — three/gsap/lenis 트리셰이킹 1파일 |
| 로딩 | 첫 페인트 이후 동적 import · 텍스트 → 포스터 → 3D 순서 |
| 픽셀비율 | 상한 2 (모바일 1.75) · 화면 밖/탭 비활성 시 렌더 중단 |
| 폴백 | `prefers-reduced-motion`·WebGL2 미지원·스크립트 실패 시 정지 포스터(`assets/hero-poster-*.webp`) |
| 폰트 | 페이지 글리프만 서브셋한 Pretendard 4웨이트 (36KB/웨이트) — 외부 CDN 요청 0건 |

시각 회귀·콘솔 에러·LCP·가로 오버플로를 320~1920px 8개 뷰포트에서 Playwright로 검사했고, axe-core WCAG 2.2 AA 위반 0건입니다.

---

## 프로젝트 구조

```
qarko-studio/
├── index.html                  # 포트폴리오 메인 허브 (히어로 + Bento Showcase)
├── agency-landing/             # 01호: 에이전시 공식 랜딩 데모
├── saas-showcase/              # 02호: 모던 SaaS 프로덕트 쇼케이스 데모
├── assets/                     # 히어로 포스터, 케이스 썸네일 (WebP)
├── shared/                     # hub.css · hero.js · 서브셋 폰트 · 벤더 번들
├── tests/                      # Playwright 멀티 해상도 & 접근성 자동화 검증
└── validation/                 # HTML/CSS 무결성 검증 스크립트
```

## 라이선스 & 권리

&copy; 2026 QARKO STUDIO. All rights reserved.
모든 프로젝트 및 서비스 구성은 포트폴리오 데모 목적으로 제작되었습니다.
