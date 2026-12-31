# Stay Notes Studio

숙소명으로 공식 객실 사진을 조회한 뒤 같은 객실에서 겹치는 사진을 선별해 가상 카메라 경로를 만듭니다. 겹치는 지점이 부족하면 두 장 또는 기준 사진 한 장으로 범위를 줄입니다. 사진에 없는 벽 뒤와 통로, 실제 거리와 방의 치수는 확인할 수 없습니다.

같은 객실의 사진에서 새로 보이는 방향이 이어지면 두 시점부터 최대 여섯 시점까지 연결합니다. 화면의 앞뒤 버튼이나 영상을 선택한 뒤 W와 S 키로 경로를 따라 움직이고 드래그 또는 방향키로 시선을 바꿀 수 있습니다. 앞뒤 버튼은 세 장 이상 연결된 경로에 표시됩니다.

다이와 로이넷 호텔 오키나와 겐초마에를 검색해 할리우드 트윈을 선택하거나 홈에서 **세 시점 걷기 · 나하**를 누르세요. 공식 갤러리가 바뀌거나 촬영 위치가 겹치지 않으면 결과가 달라집니다. 원본 비교 화면에서 실제 영상에 쓰인 순서를 확인할 수 있습니다.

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
