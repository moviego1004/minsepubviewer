# 다른 PC에서 이어서 작업하기

최종 갱신: 2026-11-10 (한국 시간)

## 먼저 읽을 문서

1. 저장소 루트 `AGENTS.md`: 모든 PC에서 적용할 작업 및 기록 규칙.
2. 이 문서: 현재 상태, 환경과 재개 절차.
3. [NEXT_TASKS.md](NEXT_TASKS.md): 다음 작업과 미검증 항목.
4. [WORK_LOG.md](WORK_LOG.md): 실제 작업과 검증 이력.
5. [ANDROID.md](ANDROID.md): Android 구조, 빌드, 설치, 데이터 정책.
6. [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md): 기능 요구사항, 개발 방안, 완료 내역, 앞으로 할 일(전체 로드맵). 2026-10-18 전면 개편.
7. [POLARIS_OFFICE_ANALYSIS.md](POLARIS_OFFICE_ANALYSIS.md): 폴라리스 오피스 APK의 HWP 표시·글꼴 전략 분석(2026-11-02), 로드맵 A 참고 자료. 형식별(워드·시트·슬라이드·PDF) 표시 방식은 [POLARIS_OFFICE_FORMATS.md](POLARIS_OFFICE_FORMATS.md).
8. [PLAY_STORE_REVIEW.md](PLAY_STORE_REVIEW.md): Google Play 등록 적합성 검토와 등록 전 할 일(2026-11-03).

## 현재 상태

- 저장소: https://github.com/moviego1004/minsepubviewer.git
- 이번 인수인계 대상 브랜치: `master`. 정확한 커밋은 `git log -5 --oneline`으로 확인한다.
- 앱 이름은 **모두리더**(영어 Modu Reader, 2026-11-10 사용자 결정. 이전 Mins Reader, Mins EPUB Viewer). PC 설치 ID·`productName`·설치 프로그램·exe, 빌드 파일 `MinsReader_ver*`, 기록 파일 `MinsReader-*.json`은 기존 설치와 스크립트 때문에 옛 이름을 유지한다. Android 패키지(applicationId·namespace·Capacitor `appId`·Java 패키지)는 Play 등록을 위해 2026-11-03 **`com.minsapps.reader`**로 바꿨다(사용자 요청). 이전 `com.mins.epubviewer`로 설치한 APK는 다른 앱이 되어 업데이트되지 않고 기록도 옮겨지지 않는다(필요하면 기록 내보내기/가져오기). PC는 설치 프로그램 제거 레지스트리 키와 기존 설치본 업그레이드 때문에 `installer.nsi`·`package.json` `build.appId`의 `com.mins.epubviewer`와 사용자 데이터 폴더를 그대로 둔다.
- 앱 정보 창(2026-11-03, `web/about.js`): 보기 설정 맨 아래 "앱 정보 및 오픈소스 라이선스" 버튼, 휴대폰은 ☰ 메뉴. 버전(`src/core/appVersion.js`, `bump-version.cjs`가 빌드마다 갱신), 개인정보 안내, HWP 출처·상표 문구, 라이브러리·글꼴 라이선스 전문(`src/core/openSourceNotices.js`, `npm.cmd run notices`로 생성, 창을 열 때 동적 import). 라이브러리를 추가·업데이트하면 `scripts/build-notices.cjs` 목록과 함께 다시 생성(테스트가 버전 불일치·`dependencies` 누락을 잡음).
- Play 등록 문서(2026-11-03): `doc/store/play-listing.md`(앱 이름·패키지·설명·앱 콘텐츠·데이터 보안 답변), `privacy-policy.md`(한/영), `open-source-notices.md`(라이브러리·글꼴 라이선스, HWP 출처 문구).
- EPUB, Markdown에 더해 **PDF**(PDF.js 6.3.289)를 읽는다. 툴바의 **파일 열기** 하나로 세 형식을 연다. 메뉴·알림은 **한국어/영어** 지원(보기 설정 → 언어).
- Electron Windows 앱과 Capacitor Android 앱이 `web/`, `src/core/`를 공유한다. 실제 UI는 순수 JavaScript 기반이며 초기 계획의 React는 현재 구현이 아니다.
- EPUB/Markdown 열기, 읽기 설정, 위치 복원, 책갈피/주석, Markdown 편집 및 내보내기 코드가 있다.
- PDF: `web/pdf-reader.js`(PDF.js 뷰어 래퍼), `src/core/pdfLocation.js`(위치·형광펜 좌표 문자열). 이어보기(쪽·배율·위치), 목차, 검색, 책갈피, 형광펜/메모(앱 내부 저장, 원본 미수정), 테마, 두 쪽 보기, 회전, PC 전체 화면(F11). 재배치 보기(2026-11-02, `src/core/pdfReflow.js`): 글자를 화면 폭으로 다시 흘려 변환 문서 뷰어로 보여 줌, 같은 책 기록·PDF 쪽 위치 공유, 이 보기의 형광펜은 이 보기에서만 보임, 설정 키 `minsepubviewer.pdf-reflow`.
- 다국어: `src/locales/ko.js`, `en.js`(키 일치 테스트), `web/i18n.js`(`data-i18n` 적용). Electron 대화상자와 Android Java 오류(`native.*` 키)도 같은 사전을 쓴다.
- 변환 문서(읽기 전용): DOCX(docx-preview 0.4.1로 서식 유지, PC 쪽 모양·휴대폰 재배치, 실패 시 mammoth 1.13.0, 2026-11-02), HWPX·XML HWP(자체 변환기 `src/core/hwpXml.js`, 텍스트·표; HWPX는 `Contents/header.xml` 서식(글꼴·글자·문단 모양·표 테두리/배경)도 이진 HWP와 같은 클래스로 적용, 2026-11-02; 그림(BinData PNG·JPEG·GIF·BMP·WebP)도 data URL로 표시, 2026-11-02). HWP·HWPX·XML HWP의 사설 영역 기호(Wingdings 계열 U+F0xx, 한컴 확장 영역 숫자·동그라미/네모 한글)는 `src/core/hwpSymbols.js`가 유니코드나 테두리 친 글자(`.hwp-sym`)로 바꿈(2026-11-02 M7), 바이너리 HWP 5.0(PC는 Electron 메인 프로세스의 `@ohah/hwpjs@0.1.0-rc.10` 네이티브 모듈로 쪽 배치 재현, Android와 브라우저는 자체 모듈 `src/core/hwpBinary.js`로 본문·표·각주와 DocInfo 서식(글꼴·크기·색·문단 정렬·여백·표 테두리/배경, 2026-11-01)을 화면 폭에 맞춰 재배치, 압축 해제는 pako — 브라우저 `DecompressionStream`은 HWP 구역 끝의 CRC·크기 꼬리 때문에 실패). 뷰어는 `web/document-reader.js`(스크립트 없는 iframe), 위치·형광펜은 `src/core/textAnchors.js`.
- 변환 문서 글꼴(2026-11-02): 나눔고딕·나눔명조(OFL, `@fontsource/*` 5.3.0) 한국어 WOFF2 보통·굵게를 iframe `@font-face`로 동봉(1.84MB). HWP 글꼴 이름 → 명조/고딕/굵은 제목/고정폭/기호 분류는 `src/core/hwpFonts.js`. 변환 문서 형식은 내용으로 판별(`src/core/documentSniff.js`). API 36 에뮬레이터 확인, 실기기 확인 전. adb.exe 전송이 막히면 `python scripts/install_app_adb.py --tcp|--usb`([ANDROID.md](ANDROID.md)). 휴대폰 묶음은 esbuild `chrome80` 대상.
- 배포 축소: PC 패키지는 필요한 파일만 넣고(Electron 언어 ko·en만, PDF.js min, HWP는 Windows용 `.node`만), Toast UI는 devDependency로 옮겼다. 사용자 샘플 `test/sample/`은 Git 제외.
- iOS는 Mac/Xcode가 없어 보류.
- 휴대폰 터치 구역(`src/core/touchNavigation.js`): 위·아래 1/3 탭은 쪽 이동(스크롤 화면은 한 화면씩), 가운데 한 번 탭은 선택·형광펜용으로 비워 두고 가운데 두 번 탭(`isCenterTap` + 350ms)이 전체 화면 전환. PDF 탭은 `PdfReader.step`(확대한 쪽 안에서 먼저 스크롤). PDF 쪽 보기에서 쪽이 화면보다 크면 쪽 끝에 닿은 채 계속 미는 동작이 쪽 이동(`getEdgeSwipe`, `touch-reader`의 `scrollElement`/`edgePaging`; 밀기 시작 150ms 안에 스크롤이 있었거나 밀기 중 스크롤되면 무시).
- 휴대폰 두 손가락 확대: EPUB·MD·변환 문서는 움직이는 동안 화면을 바로 확대(transform)하고 손을 떼면 글자 크기/배율로 다시 배치, PDF는 `PdfReader.pinchZoom`(PDF.js `updateScale`)으로 실시간 확대. 공통 제스처는 `src/platform/touch-reader.js`의 `pinch: { begin, move, end }`.
- Android 문서 읽기 경로: EPUB(압축 해제 폴더 URL)·PDF(앱 사본 URL)는 `convertFileSrc`, DOCX·HWP·HWPX·Markdown은 플러그인 `readDocument`(base64). Capacitor 로컬 서버가 `.hwp` 등 모르는 확장자를 제공하지 못해 "Failed to fetch"가 났기 때문(2026-10-18).
- Android에는 네이티브 문서 가져오기/저장, 다른 앱의 열기/공유 수신, 앱 내부 사본과 상태 저장, 모바일 메뉴/전체 화면/터치 조작이 구현되어 있다.
- 런처 아이콘(2026-11-03): 스토어 아이콘과 같은 펼친 책. 원본 `doc/store/src/launcher.html`, `npx electron doc/store/src/render.cjs`가 스토어 이미지와 `mipmap-*/ic_launcher{,_round,_foreground}.png`를 함께 만듦. 적응형 배경색 `values/ic_launcher_background.xml` = #1D4ED8. 시작 화면도 교체: Capacitor `splash.png` 11장을 지우고 `drawable/splash.xml`(파란 배경 + 가운데 240dp 책, 늘어나지 않음), Android 12+ 시스템 시작 화면은 `styles.xml`의 `windowSplashScreenBackground` = 같은 파랑 + 런처 아이콘.
- Play용 AAB(2026-11-03): `build_aab.bat` 또는 `npm.cmd run release:aab` → `build/MinsReader_ver<버전>.aab`(버전 +1, 업로드 키 서명, `jarsigner` 검사). 업로드 키는 사용자의 기존 키(다른 앱과 공용)를 `android/keystore/`(git 무시 폴더)에 둠 — 다른 PC에서 AAB를 만들려면 이 폴더를 복사. 현재 0.1.18(versionCode 19): 2026-11-03 `build_aab.bat`로 빌드한 `build/MinsReader_ver0.1.18.aab`(8.6MB, 패키지 `com.minsapps.reader`, AAB만). 0.1.17(versionCode 18)은 같은 날 다른 PC에서 만든 옛 패키지(`com.mins.epubviewer`) AAB라 Play에 올리지 않는다. 0.1.16(versionCode 17)은 새 런처 아이콘·시작 화면이 들어간 옛 패키지 AAB. 0.1.15는 시작 화면 전, 0.1.14는 아이콘 교체 전. 0.1.13(versionCode 14)은 잠깐 만든 새 키로 서명돼 AAB를 지웠고 번호는 건너뜀. 스토어 이미지는 `doc/store/`.
- 버전과 배포 파일(2026-10-17 사용자 지시): PC와 Android는 한 버전을 쓴다(`package.json` version = Android versionName, versionCode는 빌드마다 +1). 배포 파일을 만들 때마다 마지막 자리를 1씩 올리고 `build/MinsReader_ver<버전>.exe`(PC 설치 파일), `build/MinsReader_ver<버전>.apk`로 저장한다. 모든 빌드 명령이 `scripts/release.cjs`를 거친다: `build.bat`·`npm.cmd run build`·`release`(둘 다), `makeSetup.bat`·`release:pc`, `android:apk`·`release:android`. 다음 번호는 PC 버전·Android 버전·`build/`의 기존 `MinsReader_ver*` 파일 중 가장 높은 것 +1(기존 파일 덮어쓰기 방지). 실패하면 버전을 되돌린다. Electron 폴더 빌드만 필요하면 내부용 `build:pc-dir`. 현재 0.1.12(versionCode 13): 2026-11-02 16:04에 빌드된 `build/MinsReader_ver0.1.12.apk`(10.2MB)·`.exe`. 빌드 시각이 `3443b1a`(15:59) 뒤라 M7 기호, M8 HWPX 서식, HWPX 그림까지 모두 들어 있다. 버전 올림은 2026-11-03에 커밋. 이전 0.1.11(versionCode 12, 13:09)은 M6까지.
- 화면 영역에 맞춘 반응형 배치와 ResizeObserver 기반 EPUB 재배치가 있다. Android 최소 API 24(7.0), target/compile API 36이다.
- 기기 모델 자동 분류나 전자잉크 전용 갱신/잔상 제어는 없다. Android 버전만으로 호환성을 보장할 수 없으며 WebView와 실제 기기 검증이 필요하다.

## 새 PC 준비

Git 및 Node.js 22 이상을 준비한다. 새 폴더에서는:

```powershell
git clone https://github.com/moviego1004/minsepubviewer.git
cd minsepubviewer
npm.cmd ci
npm.cmd test
```

이미 복제한 PC에서는 먼저 `git status`로 로컬 작업을 확인한다. 변경을 보존하고 작업 트리가 깨끗한 상태에서 `git pull --ff-only origin master`로 갱신한다. 분기 충돌 시 강제 초기화하지 않는다.

Codex에서 이 저장소 폴더를 열고 다음과 같이 요청하면 된다:

> AGENTS.md와 doc/HANDOFF.md, doc/NEXT_TASKS.md, doc/WORK_LOG.md를 읽고 현재 코드와 대조해 작업을 이어가 줘. 개발 계획과 결과도 해당 문서에 갱신해 줘.

Windows 앱 실행은 `npm.cmd run desktop`, 웹 개발 실행은 `npm.cmd run dev`이다.

Android는 JDK 21과 SDK Platform 36이 필요하다. 설치가 안 되어 있으면 `scripts/setup-android.ps1` 또는 Android Studio로 준비한다. SDK 라이선스는 확인 후 수락한다. 자세한 내용은 [ANDROID.md](ANDROID.md)를 따른다.

```powershell
npm.cmd run android:sync
npm.cmd run android:apk   # 버전 +1, build/MinsReader_ver<버전>.apk
# 선택: USB 디버깅 기기 설치(가장 높은 버전 APK)
npm.cmd run android:install
```

## PC 간 전달 범위와 주의점

- Git에는 소스, 잠금 파일, Android Gradle wrapper, 문서가 포함된다. `node_modules`, SDK/JDK, `android/local.properties`, 생성된 `dist`/`build`/APK는 새 PC에서 준비한다.
- GitHub 인증도 새 PC에서 별도로 설정한다. 토큰/키를 문서에 넣지 않는다.
- 기본 디버그 서명키는 PC마다 달라질 수 있다. 다른 PC의 APK로 기존 설치를 업데이트할 때 서명 불일치가 생길 수 있다. 기존 앱을 무조건 삭제하지 말고 중요한 문서를 먼저 내보내고 서명 정책을 확인한다. 키를 Git에 넣지 않는다.
- 앱 내부 책/주석/읽기 기록과 Codex 채팅은 이 저장소 문서 동기화와 별개다. 앱 데이터의 PC 간 자동 동기화는 구현되지 않았다.
- 테스트 화면 캡처는 과거 UI 참고 자료이며 현재 버전의 실기기 검증 증거로 간주하지 않는다.

## 최신 상태 (2026-12-07)

- 스토어 등록정보 개편(한국어·영어 4개·일본어 새로), 출시 국가 9개(일본·싱가포르 추가), 변경 27건 검토 제출(사용자가 직접 제출). 코드 변경 없음. 이미지 `doc/store/listing-20261207/`, 문구 `doc/store/play-listing.md` 마지막 절. 다음 할 일은 [NEXT_TASKS.md](NEXT_TASKS.md) 첫 항목(사용자 늘리기 1~9).
- 커밋: PC 셸이 없어 GitHub에서 받은 작업 공간 저장소에서 문서·이미지만 커밋·푸시. PC 작업 트리는 이전 커밋과 같았으므로(줄바꿈만 다름) PC에서는 `git pull --ff-only origin master`만 하면 된다.

## 이전 상태 (2026-12-01)

- 0.1.22(광고 포함) 프로덕션 검토 제출됨. 국가 7개(한국+영어권 6), 영어 등록정보(en-US·GB·AU·CA), 앱 콘텐츠(광고·타겟층 13세 이상·데이터 보안·광고 ID·개인정보처리방침 URL) 같이 제출. 자세한 내용은 [NEXT_TASKS.md](NEXT_TASKS.md) 첫 항목.

## 이전 상태 (2026-11-29)

- 광고 A안(AdMob 네이티브) 코드 구현, **빌드·실기기 확인 전**. 자세한 내용·다음 단계는 [NEXT_TASKS.md](NEXT_TASKS.md) 첫 항목. 새 파일: `ReaderAdsPlugin.java`, `src/platform/ad-slot.js`, `android/admob.properties`(실제 ID 입력 전에는 release 광고 꺼짐).
- AdMob 콘솔(2026-11-29): 앱 ID `ca-app-pub-1172694784911004~1067605741`, 네이티브 광고 단위 `ca-app-pub-1172694784911004/8967770352`(이미지만), 앱 수준 광고 등급 G(계정 수준 MA 유지), 유럽 동의 메시지는 "민스스캔 유럽 동의 메시지"에 모두리더를 추가해 함께 씀. 앱 인증은 아직 "확인 안됨"(Play 웹사이트 반영 대기).
- 웹사이트·개인정보처리방침: GitHub `LuminSoftLab/luminsoftlab.github.io`(GitHub Pages)에 `modureader/privacy.html` 추가, `app-ads.txt`는 민스스캔과 공용. Play 스토어 설정 웹사이트 = `https://luminsoftlab.github.io`(게시됨). 앱 콘텐츠의 개인정보처리방침 URL은 새 주소로 **저장만** 하고 검토 제출 안 함(0.1.21 검토 중이라 광고 버전과 함께 제출 예정).
- Play: 0.1.21 프로덕션 출시와 스토어 정보 변경이 검토 중(2026-11-29 기준, 관리형 게시 꺼짐 → 승인되면 자동 공개). 광고 버전(0.1.22)은 승인 뒤 올린다.
- 커밋: 이 세션은 PC 셸이 없어 PC 파일을 작업 공간 저장소로 옮겨 커밋·푸시했다. PC는 `git stash push -u -m before-pull` → `git pull --ff-only origin master` → `git status` 확인 → `git stash drop`으로 맞춘다.

## 이전 상태 (2026-11-26)

- 이날 작업은 커밋·푸시됨(작업 공간에서 커밋). 이 PC의 작업 폴더는 같은 내용이 커밋 안 된 변경으로 남아 있으므로 `git stash push -u -m before-pull` → `git pull --ff-only origin master` → `git status`가 깨끗한지 확인 → `git stash drop`.
- 새 문서 기본 보기 = 연속 스크롤. 에뮬레이터 실행은 저장소 맨 위 `emulator.bat`([ANDROID.md](ANDROID.md)). 휴대폰 PDF.js는 `scripts/build-mobile.js`가 round() 대체·CSS 중첩 풀기를 적용해 복사.
- 다음 배포: `build_aab.bat`(0.1.20, versionCode 21) → Play Console. 빌드가 올린 버전 파일(`package.json`, `android/app/build.gradle`, `src/core/appVersion.js`)은 커밋.

- Google Play 프로덕션 등록 완료(사용자 알림).
- 같은 날 구현(미커밋, 버전 그대로 0.1.19): 눈 편한 모드 테마(`paper`), PDF 아래쪽 탭·관성 스크롤 중 탭 수정, PDF 탭 스크롤 부드럽게·이전 쪽 깜박임 제거·휴대폰 쪽 테두리 없음, 재배치 보기 바로가기(하단 "글자 맞춤" 버튼, 확대 시 제안, 그림 PDF는 원본으로). 세부는 [NEXT_TASKS.md](NEXT_TASKS.md) 첫 항목.
- 계획만 추가: 광고 A안(이어 읽기·열린 문서 목록 맨 아래 AdMob 네이티브 광고, 전체 이용가만), PDF 아래쪽 탭 오작동 수정, PDF 넘김·보기 개선 3단계. [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) 5.1의 0번, [NEXT_TASKS.md](NEXT_TASKS.md) 첫 항목. 사용자가 "지금 당장 반영하지는 말자"고 해서 구현 전.

## 이전 상태 (2026-11-10)

- 휴대폰 UI: 보기 설정 패널 X 버튼·바깥 탭 닫기, 문서 없는 첫 화면 버전 표시(`#welcomeVersion`), ☰ 메뉴를 아이콘·묶음·스위치·선택 버튼의 하단 시트로 교체(`src/platform/mobile-ui.js`, `web/mobile.css`).
- 앱 이름 `모두리더`(영어 `Modu Reader`). 현재 0.1.19(versionCode 20): `build/MinsReader_ver0.1.19.aab`(8.6MB, 업로드 키 서명, `npm.cmd run release:aab`). Play Console 업로드 전.
- `npm.cmd test` 185개, `test:reader`, `android:sync` 통과. API 35 에뮬레이터에서 설치·실행과 메뉴 표시 확인, 실기기는 아직. 세부는 [WORK_LOG.md](WORK_LOG.md) 끝, 남은 일은 [NEXT_TASKS.md](NEXT_TASKS.md) 첫 항목.

## 최신 상태 (2026-11-03)

- 커밋: `3ac6af5` 0.1.12 기록 → M9 원본 쪽 보기 커밋(`git log -3`으로 확인).
- M9: 휴대폰 HWP 원본 쪽 보기. 해석기는 `web/vendor/hwp/hwp_core.wasm`(커밋된 빌드 결과물, 다른 PC는 그대로 쓰면 됨). 원본은 `native/hwp-wasm`(래퍼 Rust 크레이트)과 `scripts/build-hwp-wasm.cjs`(hwpjs 태그 `@ohah/hwpjs@0.1.0-rc.10`을 `node_modules/.cache/hwpjs-src/`에 받아 `cargo build --release --locked --target wasm32-unknown-unknown`). `package.json`의 hwpjs 판을 올리면 스크립트의 TAG·COMMIT도 같이 바꾸고 다시 빌드한다.
- 이날 결과: `npm.cmd test` 168개 통과, `test:documents`·`test:reader`(원본 쪽 보기·실패 시 재배치 단계 추가)·`test:pdf` 통과, `android:sync` 통과, `gradlew assembleDebug` 성공(디버그 APK 10.6MB, 이 PC는 `ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk`를 직접 지정해야 했음), API 36 Pixel_7 에뮬레이터에서 원본 쪽 보기 확인. 실기기는 다음 APK(0.1.13)로 확인.
- 에뮬레이터 조작 시 주의: Git Bash에서 `/data/...` 같은 기기 경로 인자는 `MSYS_NO_PATHCONV=1`로 경로 변환을 꺼야 한다.
- 후속(같은 날): PC 앱도 `web/hwp-wasm.js`로 HWP를 변환(네이티브 `@ohah/hwpjs`는 개발 의존성, 설치본에서 빠짐). WASM 래퍼가 변환 전에 쪽을 넘어가는 문단을 나눔(`native/hwp-wasm/src/split.rs`) → 출력이 네이티브와 일부 문서에서 달라지는 것이 정상. 비교는 `node scripts/compare-hwp-wasm.cjs <파일...>`("DIFFERENT"는 쪽 나눔 수정 때문일 수 있으니 쪽 수로 판단).
- 엑셀·PPT는 사용자 결정으로 제외(2026-11-03).
- 같은 날 마지막 추가: 기록 자동 동기화(보기 설정 → 자동 동기화, 클라우드 폴더의 동기화 파일), 휴대폰 Markdown 원본 저장. 에뮬레이터 확인은 WebView 원격 디버깅으로 함: `adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>` 후 `http://127.0.0.1:9333/json`의 웹소켓으로 `Runtime.evaluate`(디버그 빌드에서만). 이 PC에서 `adb push`는 에뮬레이터를 죽이기도 해서 파일 전송은 `scripts/install_app_adb.py`와 같은 adb-shell 방식을 씀.
- 같은 날 추가: 설치본 로그 위치(프로필 폴더), 휴대폰 재배치 HWP의 그림·번호·글머리표·머리말·꼬리말·장평·문단 테두리, BMP→PNG 재압축, 검색 개선, Markdown 상대 경로 그림(PC 읽기 모드), 기록 옮기기(보기 설정). 시험 생성기 `createSampleHwp`에 `picture`, `lists`, `spanning`, `controls` 선택. Google Play 검토는 [PLAY_STORE_REVIEW.md](PLAY_STORE_REVIEW.md).
- 이날 마지막 결과: `npm.cmd test` 179개, `test:documents`·`test:reader`·`test:pdf` 통과(`test:reader`는 한 번 DOCX 두 손가락 확대 단계에서 시간 초과 후 재실행 2번 통과 — 간헐), `android:sync`·`assembleDebug` 성공(10.7MB), `build:pc-dir` 설치본 폴더에서 HWP 열기와 프로필 폴더 로그 확인.
- 다음 후보: 실기기 확인용 0.1.13 빌드, 조절 문자가 있는 문단의 쪽 넘김, 알려진 epub.js `bounds` 오류.

## 최신 상태와 재개 절차 (2026-11-02)

- 마지막 커밋: `c8e4f34`(`origin/master`와 일치). 이날 커밋: `34972e9` 나눔 글꼴·내용 판별·adb 없는 설치 → `48f42b3` M5 DOCX 서식 → `be3c242` M6 PDF 재배치 → `f2f83e4` M8 HWPX 서식 → `704fc1a` 0.1.11 버전 기록 → `08bd5b1` M7 한글 기호(PUA) → `c8e4f34` HWPX 그림·화면 시험 2개 수정.
- 새 PC에서는 반드시 `npm.cmd ci`(이날 `docx-preview` 0.4.1, `@fontsource/noto-sans-symbols-2` 5.3.0이 추가됨). 그다음 확인 순서와 이날 결과:
  - `npm.cmd test` 163개 통과
  - `npm.cmd run test:documents` 통과(DOCX·HWPX 서식·그림·XML HWP)
  - `npm.cmd run test:reader` 통과(약 100~107초 걸림; 전체 제한 180초)
  - `npm.cmd run test:pdf` 통과(재배치 보기 포함)
  - `npm.cmd run android:sync` 통과. 뒤에 생기는 줄바꿈만 다른 변경은 `git checkout -- android/app/capacitor.build.gradle android/capacitor.settings.gradle web/vendor/`로 되돌린다.
  - Android 빌드: `android` 폴더에서 `gradlew.bat assembleDebug`(SDK 경로는 `ANDROID_HOME` 또는 `android/local.properties`, 커밋 안 함).
- 에뮬레이터 확인(adb.exe가 막힌 PC): AVD를 `emulator -avd <이름> -no-window -no-audio -no-snapshot-save -no-boot-anim`으로 띄우고 `python scripts/install_app_adb.py --tcp [--no-launch]`(첫 부팅은 `MINS_BOOT_TIMEOUT=400`). 이날은 API 36 `Pixel_7`에서 HWP·HWPX 서식, 기호, 그림, DOCX, PDF 재배치를 확인. 실기기는 아직 확인 전.
- 개인 시험 문서는 저장소에 없다: `test/*.hwp`, `test/*.hwpx`, `test/*.docx`, `test/*.pdf`, `test/sample/`, `test/*.apk`는 `.gitignore` 대상(예: `test/트러스트기획_화주 중심 무역 증빙 관리 서비스.hwpx`, `test/PolarisOffice.apk`). 다른 PC에서는 각자 가진 파일로 확인한다. 자동 시험은 `scripts/sample-*.cjs`가 만드는 시험 파일만 쓴다.
- 배포 파일: 현재 버전 0.1.12(2026-11-02 16:04 빌드, M7·M8·HWPX 그림 포함). 실기기 확인은 이 APK로 한다. 다음 빌드는 `npm.cmd run android:apk`로 0.1.13이 된다(버전이 자동으로 올라감).
- 알려진 문제: `test:reader` 중 가끔(2026-11-02 6번 중 1번) epub.js 콘솔 오류 `Cannot read properties of undefined (reading 'bounds')`가 공유 Markdown → EPUB 다시 열기 직후 나서 마지막 "콘솔 오류 없음" 검사가 실패할 수 있다. 2026-09-28에도 같은 오류가 기록됨(아래). 원인 미확정.
- 남은 일과 순서는 [NEXT_TASKS.md](NEXT_TASKS.md) 첫 항목, 단계별 근거는 [WORK_LOG.md](WORK_LOG.md) 끝부분, 전체 로드맵(M1~M9 표)은 [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) 5.1.

## 이전 검증 (2026-10-17)

- 시작 시 `git fetch` 후 로컬 `master`와 `origin/master`가 `39cef44`로 일치했다.
- `npm.cmd test`: 119개 통과.
- `npm.cmd run test:reader`: 통과(모의 Android 연결부, PDF URL 열기·탭 이동·재실행 복원, 한/영 전환 포함). 2026-09-28의 `bounds` 오류는 5회 실행에서 재현되지 않았다.
- `npm.cmd run test:pdf`(신규): 통과(열기, 목차, 쪽 이동, 책갈피, 형광펜, 검색, 다크 테마, 배율, 재시작 복원, 언어 전환).
- `npm.cmd run android:sync`: 통과. 실제 `npx electron .`에 PDF 경로를 넘겨 열리는 것을 로그로 확인했다.
- 이후 같은 날 JDK 21과 Android SDK를 이 PC 사용자 공용 위치(`%LOCALAPPDATA%ProgramsEclipse Adoptiumjdk-21`, `%LOCALAPPDATA%AndroidSdk`)에 설치했다. `npm.cmd run android:apk` 성공(8.0MB), `gradlew testDebugUnitTest` 5개 통과. 다른 프로젝트(YTHelper 등)도 같은 `JAVA_HOME`/`ANDROID_HOME`을 쓴다.
- **미검증**: 처음에는 JDK/SDK가 없어 `android:apk`를 실행하지 못했으나 위와 같이 해결했다. 실기기, 패키지된 설치본(NSIS 업그레이드, 프로필 폴더 유지), Electron 파일 대화상자 문구는 확인하지 않았다.

## 이전 검증 (2026-09-28)

- `npm.cmd test`: 107개 통과.
- `node --check web/app.js`: 통과.
- `npm.cmd run android:sync`: 모바일 빌드 및 Capacitor 동기화 통과. 샌드박스의 상위 폴더 읽기 제한으로 첫 실행이 실패하여 권한을 확장한 재실행으로 확인했다.
- `npm.cmd run test:reader`: 실패. 문서 위치 복원 이후 `Uncaught TypeError: Cannot read properties of undefined (reading 'bounds')`가 수집되어 `scripts/smoke-reader.cjs:256`의 오류 없음 검사가 실패했다. 원인은 미확정이며 다음 작업에서 우선 진단한다.
- 이번 인수인계에서는 실기기 검사와 APK/Java 검사 재실행을 하지 않았다. 기존 Android 문서의 2026-09-26 빌드 완료 기록은 과거 기록이다.

## EPUB 열기 실패 조사 (2026-10-25)

- 사용자 요청: 제공한 투자 이야기 EPUB이 안 열리는 원인부터 파악. 원본 파일·제품 코드 수정과 빌드는 하지 않음. 시작 Git 작업 트리는 깨끗했음.
- 원인: `OEBPS/content.opf` manifest에는 `chap001`~`chap010`만 있으나 spine 앞부분에 존재하지 않는 `c0`~`c9` 참조 10개가 남아 있음. 뒤에는 정상 chap 참조 10개도 있어 총 20개로 해석됨.
- 검증: JSZip CRC 검사 통과(6,965,026바이트, 150항목), XML/XHTML/OPF 파싱 오류 미검출. 설치된 epubjs의 Packaging → Spine.unpack → 첫 Section.load → Archive.request 경로를 Node에서 재현: 원본 첫 href가 undefined이고 `Cannot read properties of undefined (reading indexOf)` 발생. 잘못된 itemref 10개를 메모리에서만 제거하면 spine 10개·첫 href chap001.xhtml·첫 장 로딩 성공. 이는 렌더링 전체 성공이나 정식 EPUB 적합성 검사 결과는 아님.
- Electron 별도 진단 프로세스는 유효한 출력이 없어 UI 재현 증거로 사용하지 않음. Android 실기기 및 전체 책 표시 미검증. 기능 변경이 없으므로 빌드·단위 시험은 실행하지 않음.
- 다음 단계(제안, 미착수): EPUB 생성기의 오래된 spine 참조 누적을 수정하거나 원본과 별도 교정 사본에서 잘못된 참조를 제거. 뷰어에는 누락 manifest 참조 사전 검증과 명확한 오류 안내 검토. 자동으로 추측하여 장을 연결하지 않음.
- 재현: 로컬 샘플 ZIP의 OEBPS/content.opf에서 manifest item id와 spine itemref idref 집합을 비교한 뒤, 설치된 epubjs/lib/{packaging,spine,archive}.js로 첫 Section.load를 실행. 개인 EPUB은 저장소에 복사하지 않음.

## EPUB 교정본 생성 완료 (2026-10-25)

- 사용자 요청에 따라 원본 옆 `포즈랑 의 투자 이야기_교정본.epub` 생성(6,965,277바이트). 원본 보존.
- OPF spine의 존재하지 않는 c0~c9 참조 10개만 제거. OPF 외 모든 파일의 압축 해제 바이트가 원본과 동일함을 확인. mimetype은 첫 항목·무압축 유지.
- 검증: 교정 ZIP CRC 통과, spine 10개 모두 manifest에 존재, 설치된 epubjs Packaging/Spine/Archive/Section으로 전체 10개 장 로딩 성공. 원본 바이트 불변 확인.
- 미검증: 실제 뷰어 화면·Android 실기기 표시 및 정식 EPUBCheck. 뷰어 코드 변경·빌드·커밋 없음. 개인 EPUB은 저장소에 넣지 않음.
- 남은 제안: 생성기 spine 갱신 문제 및 뷰어 오류 안내 개선은 미착수. 이번 EPUB 교정 요청 완료.

## 휴대폰 HWP 원본 서식 표시 (2026-11-01)

- 사용자 요청: 휴대폰 HWP의 글꼴·색 등이 원본과 너무 다름. 시작 시 미커밋 변경은 doc 3개(2026-10-25 EPUB 조사 기록)뿐이었고 보존함.
- 변경: `src/core/hwpBinary.js`가 `DocInfo`를 읽어(`readDocInfo`) 글자 모양 `.hcN`, 문단 모양 `.hpN`, 테두리/배경 `.hbN` 클래스를 담은 `<style>`을 문서 앞에 붙이고, 문단(PARA_CHAR_SHAPE 구간)·표 칸에 적용. 크기는 rem(1rem = 원본 10pt = 14px, 읽기 배율로 추가 확대). DocInfo를 못 읽으면 예전처럼 서식 없이 표시. `web/document-reader.js`는 `.hwp-styled` 문서에 `has-own-colors`를 붙여 다크 테마에서 밝게 그린 뒤 반전.
- 확인한 형식 사실(실제 샘플과 PC hwpjs 출력 대조): 글자 크기·칸 크기는 1/100pt, 문단 여백·들여쓰기는 2배 값(/200pt), 자간은 값/200em, 음영 0xFFFFFFFF는 없음, 테두리선 종류 0은 없음, 칸 안쪽 여백 0xFFFF는 표 기본값(TABLE 레코드 10~17바이트) 사용, 테두리/배경 ID는 1부터.
- 2026-11-01 `npm.cmd run android:apk` 성공: `build/MinsReader_ver0.1.10.apk`(7.5MB, versionCode 11). 실기기 설치·표시 확인은 사용자 몫(미검증).
- PC는 바뀌지 않음(계속 hwpjs 쪽 배치). 서식은 바이너리 HWP 5.0과 HWPX(2026-11-02 M8)에 적용되고 XML HWP(HWPML)는 아직 텍스트·표만.
- 다음 작업(사용자 결정 대기): HWP 원본 모양 재현. 글꼴 동봉(A) → hwpjs WASM 직접 빌드(C-1) → 자체 쪽 배치(C-2) 순서 제안. 상세는 DEVELOPMENT_PLAN.md 5.1 "원본 모양 재현 로드맵", NEXT_TASKS.md 첫 항목.
