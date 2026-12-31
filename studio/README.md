# Stay Notes Studio

숙소명으로 공식 객실 사진을 조회한 뒤 같은 객실에서 겹치는 사진을 선별해 가상 카메라 경로를 만듭니다. 서로 다른 두 사진을 연결하거나 한 사진에서 제한된 범위만 보여 줍니다. 실제 숙소를 촬영해 복원한 자유 이동형 공간과는 차이가 있습니다.

## 실행

저장소 루트에서 Node.js 24로 실행합니다. 별도 npm 패키지나 계정 키는 필요하지 않습니다.

~~~sh
cd studio
node run.mjs test
node run.mjs
~~~

[로컬 앱](http://127.0.0.1:4317/)을 열고 **호텔 몬토레 히메지** 또는 **호텔 더본 제주**를 입력하세요. 공개 웹사이트의 사진 조회에는 인터넷 연결이 필요합니다. [로컬 대시보드](http://127.0.0.1:4317/dashboard)에서 이 브라우저의 작업 기록을 볼 수 있습니다. 종료하려면 터미널에서 Ctrl+C를 누르세요.

- 프로그램을 고친 뒤 실행 중인 서버를 종료하고 같은 명령으로 다시 실행하세요.
- 오프라인 파일은 `node run.mjs build`로 생성하는 `client/Stay-Notes-Desktop.html`입니다. 파일을 직접 열 때는 자동 검색이 꺼집니다.
- 전체 테스트 중 JPEG 실사 검사에는 FFmpeg가 필요합니다. 네트워크를 쓰는 숙소 검색은 별도로 테스트하세요.
- 로컬 서버는 이 컴퓨터에서 숙소명 조회만 받습니다. 개인 Pages와 인증 정보는 제공하지 않습니다. 공유 대기열, 계정별 자동화, 제휴 피드 등은 원본 서비스에서 별도 연동해야 합니다.
- 결과는 자료에 따라 달라집니다. 권한을 확인하기 전 자동 생성 영상은 비공개 검토용입니다. 숙박 후기, 제휴 게시, 수익 집계는 별개의 절차입니다.

## 샘플 사진

예제 객실은 663highland가 촬영한 일본 미네야마 고원 호텔 RelaXia입니다. [사진 1](https://commons.wikimedia.org/wiki/File:Relaxia_Mineyama_Kogen_Hotel_Kamikawa_Hyogo_pref22n4272.jpg), [사진 2](https://commons.wikimedia.org/wiki/File:Relaxia_Mineyama_Kogen_Hotel_Kamikawa_Hyogo_pref23n4272.jpg), [사진 3](https://commons.wikimedia.org/wiki/File:Relaxia_Mineyama_Kogen_Hotel_Kamikawa_Hyogo_pref24n4272.jpg)의 축소본과 이 예제의 시점 변환 결과물에는 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)이 적용됩니다. 다른 호텔의 사진은 조회할 때만 불러오며 이 저장소에는 포함하지 않습니다.

다음 작업자는 [인수인계 문서](../HANDOFF.md)를 먼저 읽어 주세요.
