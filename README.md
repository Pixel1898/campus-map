# 캠퍼스 3D 지도

충남대, 한밭대, 우송대, 순천향대 3D 지도입니다. 링크만 있으면 누구나 초대나 로그인 없이 학생을 추가하고, 추가한 학생은 지도를 여는 모두에게 보입니다.

컴퓨터 브라우저에서 아래 순서대로 하면 됩니다. 프로그램 설치는 필요 없습니다.

## 1. 지도 올리기 (GitHub Pages)

1. [github.com/new](https://github.com/new)에서 저장소를 만듭니다. 이름은 예를 들어 `campus-map`, 공개 범위는 **Public**.
2. 저장소 첫 화면의 **uploading an existing file**을 누르고, 압축을 푼 폴더 **안의 내용물 전부**를 끌어다 놓은 뒤 **Commit changes**.
3. **Settings > Pages**에서 Source는 **Deploy from a branch**, Branch는 **main**과 **/ (root)**로 두고 **Save**.
4. 잠시 뒤 `https://내아이디.github.io/campus-map/`이 열립니다. 아직은 만든 학생이 각자 기기에만 저장됩니다.

## 2. 학생 목록 저장소 만들기 (Firebase)

1. [console.firebase.google.com](https://console.firebase.google.com/)에서 프로젝트를 만듭니다. 애널리틱스는 꺼도 됩니다. 요금제는 기본인 **Spark(무료)** 그대로 둡니다.
2. [Realtime Database](https://console.firebase.google.com/project/_/database)에서 **데이터베이스 만들기**. 위치는 싱가포르(asia-southeast1), 규칙은 **잠금 모드**.
3. [Authentication](https://console.firebase.google.com/project/_/authentication)을 시작하고 **로그인 방법** 탭에서 **익명**과 **Google**을 켭니다.
4. 같은 화면의 **설정 > 승인된 도메인**에서 `내아이디.github.io`를 추가합니다.
5. **프로젝트 설정(톱니바퀴) > 내 앱**에서 웹 앱(`</>`)을 등록하면 `const firebaseConfig = { ... };`가 나옵니다. 이 부분을 복사합니다.

꼭 2번 다음에 5번을 하세요. 순서가 바뀌면 `databaseURL` 줄이 빠질 수 있습니다.

## 3. 둘을 연결하기

1. GitHub 저장소에서 `config.js`를 열고 연필 버튼을 누른 뒤, `const firebaseConfig = {`부터 `};`까지를 복사한 것으로 바꾸고 **Commit changes**.
2. 1~2분 뒤 `https://내아이디.github.io/campus-map/admin.html`을 열고 내 구글 계정으로 로그인합니다. 이 계정이 관리자가 됩니다.
3. **보안 규칙 복사**를 누르고, Realtime Database의 **규칙** 탭 내용을 전부 지운 뒤 붙여 넣고 **게시**.
4. admin.html에서 **다시 점검**을 눌러 모두 ‘됨’이면 끝입니다.

바꾼 내용이 안 보이면 새로 고침(Ctrl+Shift+R)을 하거나 10분쯤 기다려 주세요.

## 운영

- `admin.html`에서 학생을 골라 지우거나, 한 사람이 만든 것을 한꺼번에 지우거나, 추가를 잠글 수 있습니다.
- 한 사람(기기)당 학생은 지도마다 10명까지입니다. 이 제한은 화면뿐 아니라 보안 규칙에서도 막습니다.
- `config.js`의 `apiKey`는 비밀번호가 아니라 프로젝트를 가리키는 값이라 공개돼도 됩니다. 저장 권한은 보안 규칙이 정합니다.

## 출처

- 지도: © [OpenStreetMap](https://www.openstreetmap.org/copyright) 기여자 (ODbL). 고도: [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). 건물 외관과 바닥(보도블럭, 잔디, 광장)은 위성사진(Esri World Imagery)과 카카오맵, 거리 사진을 보고 맞췄습니다. 캠퍼스 바로 옆 동네는 위성사진에 보이는 건물을 옮긴 것이고, 더 바깥 주택가는 대부분 빈 곳을 채운 가상 건물입니다. 층수는 대부분 추정입니다.
- `lib/`는 Firebase JavaScript SDK 13.5.1(Apache License 2.0), 3D 그리기는 three.js(MIT).
