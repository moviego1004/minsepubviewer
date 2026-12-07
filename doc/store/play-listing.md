# Google Play 등록 정보

Play Console에 입력할 값을 모았습니다. 작성: 2026-11-03.

## 앱 기본 정보

| 항목 | 값 |
|---|---|
| 앱 이름 (Play 제목, 30자 이내) | 모두리더 - PDF·EPUB·HWP 문서 뷰어 |
| 앱 안 표시 이름 | 모두리더 (영어: Modu Reader) |
| 패키지 이름 | `com.minsapps.reader` (첫 업로드 뒤에는 바꿀 수 없음) |
| 기본 언어 | 한국어(ko-KR). 번역: 영어 en-US·en-GB·en-AU·en-CA(2026-12-01 추가, 같은 영어 문구) |
| 앱/게임 | 앱 |
| 무료/유료 | 무료 |
| 카테고리 | 도서/참고자료 |
| 개인정보처리방침 URL | `doc/store/privacy-policy.md`를 공개 웹 페이지로 올린 주소 (아래 "남은 일") |

## 스토어 설명

**간단한 설명** (80자 이내)

> EPUB, PDF, HWP, DOCX, Markdown 문서를 한 앱에서 읽고 기록하는 리더

**자세한 설명**

> 모두리더는 휴대폰에 있는 여러 형식의 문서를 한곳에서 읽는 앱입니다.
>
> ■ 지원 형식
> - EPUB 전자책
> - PDF
> - HWP, HWPX 문서 보기(원본 쪽 보기 지원)
> - DOCX 문서 보기
> - Markdown 읽기와 편집
>
> ■ 읽기 기능
> - 읽던 위치 자동 저장, 책갈피, 형광펜과 메모
> - 문서 안 검색
> - 글꼴, 글자 크기, 화면 테마 설정
> - 다른 앱에서 "열기"나 "공유"로 바로 열기
>
> ■ 기록 옮기기
> - 클라우드 폴더에 둔 동기화 파일로 다른 기기와 읽기 기록 맞추기
> - 기록 내보내기와 가져오기
>
> ■ 개인정보
> - 회원가입이 없고, 문서와 기록은 기기 안에만 저장됩니다.
> - 광고는 목록 창 맨 아래 한 칸에만 나오며, 문서를 읽는 동안에는 광고가 없습니다.
>
> 본 제품은 한글과컴퓨터의 한/글 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다. "한글", "HWP"는 (주)한글과컴퓨터의 상표이며, 모두리더는 (주)한글과컴퓨터와 관련이 없습니다.

## 그래픽

| 항목 | 파일 |
|---|---|
| 앱 아이콘 512×512 | `doc/store/icon-512.png` |
| 그래픽 이미지 1024×500 | `doc/store/feature-1024x500.png` (영어 등록정보: `doc/store/feature-en-1024x500.png`, 원본 `src/feature-en.html`, Playwright로 렌더링) |
| 휴대폰 스크린샷 (2장 이상) | 아직 없음 |

## 앱 콘텐츠 (Play Console "정책 > 앱 콘텐츠")

| 항목 | 답변 |
|---|---|
| 개인정보처리방침 | 위 URL |
| 광고 | **예, 광고 포함** (2026-11-29 AdMob 네이티브 광고, 광고가 들어간 버전 업로드 전에 바꿈) |
| 앱 액세스 권한 | 제한 없음(로그인 불필요) |
| 콘텐츠 등급 설문 | 폭력·성적 콘텐츠·도박 등 모두 "아니요". 사용자 간 소통·공유 기능 없음. 앱 자체 콘텐츠는 없고 사용자가 고른 파일을 보여 주는 리더임. 설문 카테고리는 Console 안내를 보고 고른다 |
| 타겟층 | 제안: 만 18세 이상 (아동 대상으로 고르면 가족 정책 심사가 추가됨) |
| 뉴스 앱 | 아니요 |
| 정부 앱 | 아니요 |
| 금융 기능 | 없음 |
| 건강 앱 | 아니요 |

## 데이터 보안 양식

| 질문 | 답변 |
|---|---|
| 앱이 사용자 데이터를 수집하거나 공유하나요? | **예** (Google Mobile Ads SDK) |
| 수집·공유 데이터 유형 | **기기 또는 기타 ID**(광고 ID), **앱 활동 → 앱 상호작용**(광고 노출·클릭), **앱 정보 및 성능 → 비정상 종료 로그·진단**(SDK가 수집). 위치: SDK가 IP로 대략적 위치를 추정할 수 있으므로 Google의 [AdMob 데이터 공개 안내](https://developers.google.com/admob/android/privacy/play-data-disclosure)를 보고 최종 확인 |
| 목적 | 광고 또는 마케팅, 사기 방지·보안·규정 준수, 분석 |
| 공유 여부 | 예(Google에 전송) |
| 선택 사항인가요 | 광고 ID는 기기 설정에서 삭제 가능, EEA 등은 동의 창 |
| 전송 중 데이터 암호화 | 예(SDK는 HTTPS 사용) |
| 데이터 삭제 요청 방법 | 개발자는 보관하는 데이터 없음. 광고 ID 재설정·삭제는 기기 설정. 앱을 삭제하면 기기 안 데이터도 지워짐 |

근거: 문서·기록은 여전히 기기 밖으로 보내지 않습니다. 네트워크 전송은 광고 SDK뿐입니다. 동기화 파일은 이용자가 고른 파일에 쓰는 것이라 Play 정책상 "수집"이 아닙니다. 위 표는 Google 안내 기준 초안이며, 제출 전에 위 링크의 최신 목록과 맞춥니다.

## 남은 일

1. 개인정보처리방침의 `[연락처 이메일]`을 Play 개발자 연락처 이메일로 바꾼다.
2. 개인정보처리방침을 누구나 열 수 있는 웹 페이지로 올린다. 저장소가 공개라면 GitHub의 이 파일 주소를 써도 되고, GitHub Pages나 Google Sites도 된다(PDF는 안 됨).
3. 휴대폰 스크린샷 2장 이상.
4. (2026-11-03 완료) 앱 안 "앱 정보 및 오픈소스 라이선스" 창: 보기 설정 맨 아래, 휴대폰은 ☰ 메뉴. 버전, 개인정보 안내, HWP 출처 문구, 라이선스 전문.
5. 개인 개발자 계정이면 비공개 테스트(테스터 12명, 14일) 뒤 프로덕션 공개.

## 영어 등록정보 (2026-12-01, en-US·en-GB·en-AU·en-CA 공통)

- 출시 국가(프로덕션): 대한민국, 미국, 영국, 캐나다, 오스트레일리아, 뉴질랜드, 아일랜드.
- 앱 아이콘은 글자가 없어 언어별로 바꾸지 않음. 그래픽 이미지만 영어판. 휴대폰 스크린샷은 아직 한국어 화면(영어판 스크린샷은 남은 일).
- 한국어 자세한 설명의 "개인정보수집 전혀 없음/데이터 수집이 없습니다" 문구는 광고·데이터 보안 신고와 맞지 않아 2026-12-01 "■ 개인정보" 문단(기기 안 저장 + 광고 안내)으로 바꿈.

**앱 이름** (30자): Modu Reader: PDF, EPUB, HWP

**간단한 설명** (80자): Read EPUB, PDF, HWP, DOCX and Markdown in one app, with highlights and notes

**자세한 설명**

> Modu Reader opens the many kinds of documents on your phone in one place.
>
> ■ Supported formats
> - EPUB ebooks
> - PDF
> - HWP and HWPX documents (with original page view)
> - DOCX documents
> - Markdown, with editing
>
> ■ Reading
> - Remembers where you stopped, plus bookmarks, highlights and notes
> - Search inside documents
> - Fonts, text size and screen themes
> - Light, dark and eye-friendly paper modes
> - Open files straight from other apps with "Open" or "Share"
>
> ■ Move your records
> - Keep reading records in step across devices with a sync file in your cloud folder
> - Export and import records
>
> ■ Privacy
> - No sign-up. Your documents and reading records stay on your device and are never sent to the developer.
> - One ad appears at the bottom of the document lists only, never while you read. Google may process device information such as the advertising ID to show ads.
>
> This product was developed with reference to Hancom's published HWP document file format. "Hangul" and "HWP" are trademarks of Hancom Inc. Modu Reader is not affiliated with Hancom Inc.

## 2026-12-07 게시본 (현재) — 한국어·영어·일본어

위 절들은 이전 문구. 2026-12-07에 아래 문구로 바꿔 검토 제출. 이미지는 `doc/store/listing-20261207/{ko,en,ja}/`(스크린샷 `01~05.png` 1080×1920, `feature_graphic.png` 1024×500). 출시 국가 9개: 한국·미국·영국·캐나다·오스트레일리아·뉴질랜드·아일랜드·일본·싱가포르. 앱 화면은 한국어·영어만이라 일본어 설명에 "화면은 영어" 안내를 넣음.

### 한국어 (ko-KR, 기본)

**앱 이름** (28자): 모두리더 - 한글(HWP) 뷰어, PDF, EPUB

**간단한 설명** (55자): 카톡으로 받은 한글(HWP·HWPX) 파일, PDF, 전자책을 앱 하나로. 회원가입 없이 바로 열기

**자세한 설명**

```
한글(HWP·HWPX) 파일, PDF, EPUB 전자책, 워드(DOCX), Markdown 문서를 앱 하나에서 바로 여세요.

모두리더는 휴대폰에 있는 여러 형식의 문서를 한곳에서 읽는 앱입니다. 카카오톡이나 메일로 받은 한글 파일도 "열기"나 "공유"로 바로 볼 수 있습니다.

■ 이런 분께 맞아요
• 학교·관공서에서 받은 한글 파일을 폰에서 바로 확인해야 하는 분
• 스캔한 교재와 전자책을 출퇴근길에 이어 읽고 싶은 분
• 무거운 오피스 앱 없이 문서를 가볍게 열어 보고 싶은 분

■ 지원 형식
• EPUB 전자책
• PDF
• HWP, HWPX 문서 보기(원본 쪽 보기 지원)
• DOCX 문서 보기
• Markdown 읽기와 편집

■ 읽기 기능
• 읽던 위치 자동 저장, 책갈피, 형광펜과 메모
• 문서 안 검색
• 글꼴, 글자 크기, 화면 테마 설정
• 라이트, 다크, 눈편한 모드 제공
• 다른 앱에서 "열기"나 "공유"로 바로 열기

■ 기록 옮기기
• 클라우드 폴더에 둔 동기화 파일로 다른 기기와 읽기 기록 맞추기
• 기록 내보내기와 가져오기

■ 함께 쓰면 좋은 앱
• 같은 개발사의 '민스스캔'으로 종이책과 서류를 스캔해 PDF·EPUB으로 만들면, 모두리더에서 바로 이어 읽을 수 있습니다

■ 개인정보
• 회원가입이 없습니다. 문서와 읽기 기록은 기기 안에만 저장되고 개발자에게 보내지 않습니다.
• 광고는 목록 창 맨 아래 한 칸에만 나오며, 문서를 읽는 화면에는 광고가 없습니다. 광고를 위해 Google이 광고 ID 등 기기 정보를 처리할 수 있습니다.

본 제품은 한글과컴퓨터의 한/글 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다. "한글", "HWP"는 (주)한글과컴퓨터의 상표이며, 모두리더는 (주)한글과컴퓨터와 관련이 없습니다.
```

### 영어 (en-US·en-GB·en-AU·en-CA 공통)

**앱 이름** (28자): Modu Reader: EPUB, PDF & HWP

**간단한 설명** (75자): Read EPUB, PDF, DOCX, Markdown and Korean HWP files in one app. No sign-up.

**자세한 설명**

```
Open EPUB e-books, PDFs, Word (DOCX), Markdown and Korean HWP/HWPX documents — all in one app.

Modu Reader brings the documents on your phone together in one place. Files you receive in messaging apps or email open directly with "Open with" or "Share".

■ Supported formats
• EPUB e-books
• PDF
• HWP and HWPX documents (original page view)
• DOCX documents
• Markdown reading and editing

■ Reading
• Remembers where you stopped, plus bookmarks, highlights and notes
• Search inside documents
• Font, text size and theme settings
• Light, dark and eye-comfort modes
• Open files straight from other apps with "Open with" or "Share"

■ Move your records
• Keep reading progress in sync across devices with a sync file in a cloud folder
• Export and import your reading records

■ Works well with
• Scan paper books and documents into PDF or EPUB with "MinsScan" from the same developer, then keep reading in Modu Reader

■ Privacy
• No sign-up. Your documents and reading records stay on your device and are never sent to the developer.
• Ads appear only in one slot at the bottom of the file lists — never on the reading screen. Google may process device information such as the advertising ID to serve ads.

This product was developed with reference to Hancom's published HWP document format. "Hangul" and "HWP" are trademarks of Hancom Inc. Modu Reader is not affiliated with Hancom Inc.
```

### 일본어 (ja-JP)

**앱 이름** (26자): Modu Reader - EPUB・PDFリーダー

**간단한 설명** (44자): EPUB・PDF・Word・Markdown・韓国HWPをひとつのアプリで。会員登録不要

**자세한 설명**

```
EPUB電子書籍、PDF、Word（DOCX）、Markdown、韓国のHWP・HWPX文書を、ひとつのアプリで開けます。

※ アプリの画面表示は現在英語です（日本語表示は準備中です）。

Modu Readerは、スマホの中のさまざまな形式の文書をまとめて読めるアプリです。メッセージアプリやメールで受け取ったファイルも、「開く」「共有」からすぐに表示できます。

■ 対応形式
• EPUB電子書籍
• PDF
• HWP・HWPX文書の表示（原本ページ表示に対応）
• DOCX文書の表示
• Markdownの閲覧と編集

■ 読書機能
• 読みかけの位置を自動保存、しおり、ハイライト、メモ
• 文書内検索
• フォント、文字サイズ、テーマの設定
• ライト・ダーク・目にやさしいモード
• 他のアプリから「開く」「共有」で直接表示

■ 記録の移行
• クラウドフォルダに置いた同期ファイルで、他の端末と読書記録をそろえる
• 記録のエクスポートとインポート

■ あわせて使いたいアプリ
• 同じ開発元の「MinsScan」で紙の本や書類をPDF・EPUBにスキャンすれば、Modu Readerですぐに続きを読めます

■ プライバシー
• 会員登録はありません。文書と読書記録は端末の中だけに保存され、開発者には送信されません。
• 広告はファイル一覧の一番下の1枠だけに表示され、読書画面には表示されません。広告のため、Googleが広告IDなどの端末情報を処理する場合があります。

本製品はHancomが公開しているHWP文書形式を参考に開発しました。「Hangul」「HWP」はHancom Inc.の商標であり、Modu ReaderはHancom Inc.とは関係ありません。
```
