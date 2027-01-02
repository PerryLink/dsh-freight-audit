# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness(DSH)용 완전 로컬 운임 청구서 대조 및 과청구 회수 감사 플러그인입니다. 운송사 요율표 버전 관리, 중량·유류할증료 비율 기반 정수 센트 단위 기대 운임 계산, 과청구/과소청구 집계, `.xlsx` 감사 조서 및 이의제기 CSV 내보내기를 지원합니다.

![dsh-freight-audit 도구 카드](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## 소개

`dsh-freight-audit`는 8개의 오프라인 운임 감사 도구를 등록하여 운송사 요율표 버전 관리와 기간 중복 차단, 청구서 CSV 건별 산출(`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), 과청구·과소청구·순회수액 요약, 수식 인젝션 방지 이의제기 CSV 내보내기, `.xlsx` 조서 생성, 공개 존 요율 조회, 요율표 검증 및 12종 부대비용 점검을 네트워크나 외부 모델 호출 없이 로컬에서 처리합니다.

## 빠른 시작

1. DSH 프로필에 플러그인을 설치합니다:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### 설치 후 첫 질문 예시

> 운송사 청구서를 요율표 기준으로 건별 대조해서 과청구·과소청구 차액과 회수 대상 금액을 계산해 줘.

*(내장 샘플: `samples/quickstart/input/bills.csv`)*

2. 내장 합성 샘플로 오프라인 자가 점검을 실행합니다(끝에 `quickstart ok` 출력):

```bash
node samples/quickstart/run.mjs --check
```

3. `freight_ratecard`로 요율표를 등록하고 `freight_audit`으로 청구서 CSV를 감사한 뒤 `freight_recovery_summary`, `freight_dispute`, `freight_export`를 호출합니다.

![dsh-freight-audit 빠른 시작 출력](docs/assets/quickstart.png)

## 핵심 기능

- **버전별 요율표 및 충돌 차단**: `freight_ratecard`가 동일 운송사의 유효기간 중복(`E_FREIGHT_RATE_OVERLAP`) 및 중복 버전(`E_FREIGHT_RATE_DUPLICATE`, 덮어쓰기 시 `replace: true`)을 차단합니다.
- **정수 센트 감사 및 회수 요약**: `freight_audit`이 기대 운임과 차액을 로컬 `bills` 테이블에 저장하고 `freight_recovery_summary`가 과청구·과소청구·순회수액을 읽기 전용으로 요약합니다.
- **이의제기 CSV 및 `.xlsx` 조서 내보내기**: `freight_dispute`는 차액이 0이 아닌 건을 안전한 CSV로 내보내며 `freight_export`는 `billed/expected/variance` `.xlsx` 워크북을 생성합니다.
- **읽기 전용 보조 점검 도구**: `freight_zone_lookup`, `freight_ratecard_validate`, `freight_accessorial_check`(12종 부대비용 검증).

## 동작 원리

![dsh-freight-audit 워크플로 다이어그램](docs/assets/dsh-freight-audit-flow-v5-light.svg)

청구서 CSV와 요율표 JSON이 로컬 엔진에 입력되면 건별 기대 운임과 `billed - expected` 차액을 계산해 `$DSH_HOME/storages/dsh-freight-audit`(`rates`, `bills`)에 저장합니다. 두 R1 내보내기 도구는 `realpath` 경계 내 `exports/`에만 파일을 기록합니다.

## 명령어, 도구 및 UI

8개 도구(R0 읽기 전용, R1 로컬 쓰기)를 등록합니다:

| 도구 이름 | 위험 수준 | 역할 |
| --- | --- | --- |
| `freight_ratecard` | R1(`set`) / R0(`list`) | 버전별 운송사 요율표 등록 및 조회 |
| `freight_audit` | R1(로컬 쓰기) | 요율표 기준 청구서 CSV 감사 및 차액 저장 |
| `freight_zone_lookup` | R0(읽기 전용) | 공개 존 요율 CSV 조회 |
| `freight_recovery_summary` | R0(읽기 전용) | 과청구·과소청구·순회수액 집계 |
| `freight_dispute` | R1(로컬 쓰기) | 차액 건 이의제기 CSV 내보내기 |
| `freight_export` | R1(로컬 쓰기) | 건별 `billed/expected/variance` `.xlsx` 조서 내보내기 |
| `freight_ratecard_validate` | R0(읽기 전용) | 요율표 금액·유류비율·유효기간 검증 |
| `freight_accessorial_check` | R0(읽기 전용) | 12종 부대비용·상한·중복 검증 |

상세 스키마와 오류 코드는 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 구성

Schemastery `Config` 키는 없으며 환경 변수로 로컬 저장 경로를 재정의할 수 있습니다:

| 환경 변수 | 기본값 | 설명 |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | 로컬 저장 루트(`rates`, `bills`, `exports/`) |

자세한 내용은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 보안 경계, 권한 및 알려진 제한 사항

- **완전 오프라인**: HTTP/DNS/WebSocket 호출이 없으며 TMS나 운송사 포털에 연결하지 않고 원본 CSV를 수정하지 않습니다.
- **경로 순회 및 CSV 수식 인젝션 방어**: 파일명은 `[A-Za-z0-9._-]{1,120}` 규칙과 `realpath` 검증을 거치며 이의제기 CSV는 `=`, `+`, `-`, `@` 시작 셀을 무력화합니다.
- **범위 제한**: 합성 샘플 기반 `alpha` 단계로 공식 클레임이나 법적 절차를 대체하지 않습니다. 권장 배치 크기는 CSV 5 MB 이하입니다.

## 호환성

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC 기본 모드 지원) · License: Apache-2.0
<!-- /automd:compat -->

런타임 의존성: `fflate`, `xlsx`, `zod`.

## 확장 및 고급 사용법

- **물류 미지급금 파이프라인**: `freight_ratecard_validate`와 `freight_accessorial_check`로 사전 점검한 뒤 `.xlsx` 조서를 `dsh-excel-reconcile`, `dsh-ap-three-way`와 연계하세요.
- **사업부별 저장소 분리**: `DSH_FREIGHT_HOME`을 다르게 지정해 감사 기간별로 격리할 수 있습니다.

## FAQ

**원본 운송사 청구서 CSV가 수정되나요?**
아니요. 모든 상태와 출력 파일은 `DSH_FREIGHT_HOME` 및 `exports/`에만 저장됩니다.

**왜 존 요율과 부대비용이 `freight_audit`에 자동 합산되지 않나요?**
`freight_audit`은 요율표의 중량+유류비만 결정론적으로 계산하며 존 조회와 부대비용 점검은 독립된 R0 도구로 분리되어 있습니다.

**`E_FREIGHT_RATE_OVERLAP` 또는 `E_FREIGHT_RATE_DUPLICATE`는 어떻게 해결하나요?**
이전 요율표에서 `effective_to`를 생략했는지(`9999-12-31` 무기한 처리) 확인하고, 기존 버전 갱신 시 `replace: true`를 전달하세요.

## 생태계 및 상호 운용성

PerryLink DSH 플러그인 제품군에 속하며 `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger`, `dsh-deliverables`와 함께 작동합니다. 전체 목록은 [docs/family.md](docs/family.md)를 참고하세요.

## 개발 및 라이선스

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) 라이선스로 배포됩니다.
