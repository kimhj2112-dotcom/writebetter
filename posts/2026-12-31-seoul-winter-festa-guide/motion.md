# 모션그래픽 프롬프트 — 서울윈터페스타 광화문 코스와 카운트다운

## 공통 스타일
- **톤**: 따뜻한 겨울밤 도시 다큐 + 깔끔한 지도 인포그래픽. 어둠에서 빛이 '켜지는' 순간을 반복 모티프로 쓴다.
- **컬러 팔레트**: Midnight Navy `#0B1530`(배경) · Lantern Gold `#FFC24B`(핵심 수치·등불) · Bloom Red `#D9344A`(경고·마켓) · Yunseul Blue `#5CC8FF`(물결·동선) · 본문 White `#F7F8FC`
- **폰트**: 제목·수치 Pretendard ExtraBold, 자막 Pretendard Medium
- **모션 리듬**: 롱폼 컷 4~6초, 쇼츠 컷 2~3초. 수치는 0.6초 카운트업 후 0.2초 바운스.
- **사운드**: 일렉트릭 피아노 시티팝(96bpm), 불 켜질 때 '틱', 수치에 벨 소리, 거리 장면은 발소리와 군중 앰비언스.
- **금지**: 실존 인물 얼굴, 가수·배우 모습, 캐릭터(포켓몬·해치 등), 업체 로고, 실제 앱 화면. 사람은 뒷모습이나 실루엣.
- **수치 자막은 대본의 확인된 값만** 쓴다. AI 영상 속 건물은 실제와 다를 수 있으니 장소 안내에는 직접 찍은 화면을 우선한다.

## 유튜브 (16:9 · 1920×1080 · 30fps)

### 0:00~0:30 오프닝 훅
- **화면 구성**: 0~6초 어둠 속 궁궐 문에 빛이 번짐 → 6~16초 빈 승강장과 시계 → 16~30초 지도 위로 카메라·시계·열차 아이콘 3개.
- **텍스트 애니메이션**: "막차 새벽 2시?" 타이핑 → 물음표만 레드로 확대. "사진 5·명당·귀갓길" 순차 팝업.
- **전환**: 열차 불빛이 화면을 덮는 화이트 플래시 · **효과음**: 정적 → 저음 붐 → 열차 바람 소리
- **Prompt (EN)**: A dark traditional Korean palace gate at night suddenly washed by rippling blue and gold projection light, crowd in silhouette, slow push-in, then an empty subway platform with cool fluorescent light, cinematic winter mood, 16:9, no text, no logo, no real person.

### 0:30~3:00 챕터 1. 서울의 밤이 켜졌다
- **화면 구성**: 어두운 도심 지도에 4개 지점 점등 → 중앙 대형 방문객 수치 → 달력 3장 가로 배치 → 시계 3개.
- **텍스트 애니메이션**: "52일" 팝업, "1,098만 명" 카운트업, "하루 평균 46만", "1/3 · 1/10 · 1/31" 붉은 펜 동그라미, "17:30 → 18:00" 시곗바늘 회전.
- **전환**: 달력 종이가 넘어가며 다음 컷, 끝은 시계 속으로 줌인 · **효과음**: 불 켜지는 틱, 종이 넘김, 벨
- **Prompt (EN)**: Aerial view of a stylized miniature Seoul downtown at winter night, districts lighting up one after another in warm gold, slow orbiting drone move, tilt-shift look, light snow, deep navy tones, 16:9, no text, no logo, no real person.

### 3:00~5:00 챕터 2. 광화문 동선, 이 순서로 걸으세요
- **화면 구성**: 남→북 세로 동선 지도(왼쪽 40%) + 해당 장소 영상(오른쪽 60%). 도장 → 바닥 조명 → 궁궐 문 순.
- **텍스트 애니메이션**: "광화문역 9번 출구" 핀 드롭, "스탬프 먼저!" 도장 쾅, "매시 20분·50분" 과 "정각·30분" 좌우 슬라이드, "12/31은 0:30까지" 배지.
- **전환**: 바닥 빛줄기를 따라가는 매치 무브 · **효과음**: 도장 쾅, 휘익, 물결 소리
- **Prompt (EN)**: Walking point-of-view through a cozy winter market with red-roofed wooden stalls and overhead string lights, then lines of light racing along a wide plaza toward a grand traditional gate, smooth gimbal forward motion, warm and blue contrast, 16:9, no text, no logo, no real person.

### 5:00~7:00 챕터 3. 청계천은 되돌아올 수 없는 길
- **화면 구성**: 개울을 따라 옆으로 이동하는 긴 지도. 네 구간 색상 띠(금·주황·분홍·파랑), 양 끝에만 초록 출입구.
- **텍스트 애니메이션**: "약 1.2km" 거리 카운트업, "중간 출입구 통제(12월 후기)" 자물쇠 팝업, "한양 → 아날로그 → 네온 → 환상" 구간 통과 때 점등.
- **전환**: 구간마다 색 와이프 · **효과음**: 물소리 지속, 자물쇠 딸깍, 레트로 TV 켜지는 소리
- **Prompt (EN)**: Lateral tracking shot along an urban stream at night filled with glowing traditional paper lanterns, colors shifting from palace gold to retro orange to neon pink to dreamy blue, reflections on water, soft mist, cinematic, 16:9, no text, no logo, no real person.

### 7:00~11:00 챕터 4. 사진 포인트 5, 자리보다 타이밍
- **화면 구성**: 대형 번호(왼쪽 위) + 풀샷 → 뷰파인더 프레임 → 완성 사진의 3단계를 다섯 번 반복. 각 45초 안팎. 마지막 20초는 사진 5장이 지도 위 제자리에 부착.
- **텍스트 애니메이션**: ① "5분 먼저, 뒤로" ② "계단 위에서" ③ "빛은 볼 옆으로" ④ "물에 반쪽" ⑤ "들어가서 뒤돌기". 번호는 셔터와 함께 플립.
- **전환**: 셔터 블랙 후 폴라로이드 낙하 · **효과음**: 셔터, 초점음, 종이 탁
- **Prompt (EN)**: Montage of winter night photo spots: silhouettes before a projection-lit palace gate, a market seen from high stairs, a golden bulb-lit ferris wheel sculpture, a palace-shaped lantern mirrored in still water, and a long glowing light tunnel with a couple walking away from camera, slow dolly shots, warm highlights, shallow depth of field, 16:9, no text, no logo, no real person.

### 11:00~12:40 챕터 5. 카운트다운 명당은 화면이 정한다
- **화면 구성**: 검은 화면 중앙 디지털 시계 → 도심 화면 16개(11+5) 동시 점등 → 지도에 추천 핀 4개와 카드.
- **텍스트 애니메이션**: "23:59:25" 숫자 롤링 후 정지, "16개 화면 동시에" 확대, 카드 "북쪽 무대 / 광장 남쪽 / 보신각 33번 / DDP 불꽃" 순차 플립. 하단 고정: "제작진 추천 · 공식 명당 아님".
- **전환**: 화면 16개가 한 점으로 모이며 컷 · **효과음**: 초침 → 정적 → 대형 붐, 종소리 1회
- **Prompt (EN)**: Wide night cityscape of a downtown boulevard where many large building screens switch on at the same instant with abstract gold and red light, cheering crowd in silhouette, slow crane up, light snowfall, festive energy, 16:9, no text, no logo, no real person.

### 12:40~14:00 챕터 6. 혼잡 피하기, 막차 2시의 함정
- **화면 구성**: 단순화한 노선도 → 통제 도로 붉은 선 → 02:00 글자가 출발역에서 종착역으로 이동 → 방한용품 아이콘 3개.
- **텍스트 애니메이션**: "종각역 23시부터 통과" X 스탬프, "18시~07시 차량 통제" 붉은 선 드로잉, "2시 = 종착역 도착" 슬라이드 후 바운스, "눈 1~5cm · 영하 14도" 서리 효과.
- **전환**: 열차가 지나가며 와이프 · **효과음**: 경고음 1회, 열차 통과음, 바람
- **Prompt (EN)**: A subway train rushing past a platform without stopping, motion blur, then snow falling on a quiet city street with warm street lamps, locked-off camera, cool blue palette with gold accents, 16:9, no text, no logo, no real person.

### 14:00~15:00 마무리
- **화면 구성**: 0~25초 요약 카드 3장 가로 정렬 → 등불이 떠오르는 밤하늘과 빈 댓글 창 → 마지막 10초 엔드카드(오른쪽에 추천 영상 자리).
- **텍스트 애니메이션**: "마켓→광화문→청계천", "3일 · 10일 · 31일", "막차는 캡처", "4,301건 중 5건" 카운트업, "2027 소원 한 줄" 손글씨.
- **전환**: 등불 하나가 카메라를 지나며 페이드아웃 · **효과음**: 벨, 잔잔한 합창 패드
- **Prompt (EN)**: Dozens of small glowing paper lanterns slowly rising into a dark navy winter sky above a quiet snowy plaza at dawn, gentle upward tilt, warm golden glow, hopeful calm mood, large empty sky area, 16:9, no text, no logo, no real person.

## 쇼츠 (9:16 · 1080×1920 · 30fps)

### 장면 1 (0~4초)
- **화면 구성**: 빈 승강장 세로 풀샷, 상단 1/3에 큰 시각.
- **텍스트 애니메이션**: "막차 2시의 함정" 레드 글리치 팝업.
- **전환**: 펀치 줌인 · **효과음**: 저음 붐 + 열차 바람
- **Prompt (EN)**: Vertical shot of an empty subway platform late at night, flickering cool light, wind blowing dust as a train has just left, quick push-in, vertical 9:16, no text, no logo, no real person.

### 장면 2 (4~12초)
- **화면 구성**: 세로 노선도. 아래 '내 역', 위 '종착역', 02:00이 위로 이동.
- **텍스트 애니메이션**: "2시 = 종착역 도착" 슬라이드 업 후 골드 바운스.
- **전환**: 위로 스와이프 · **효과음**: 휘익 + 띵
- **Prompt (EN)**: Vertical top-down view of a miniature glowing train moving up a single light line on a dark navy surface, smooth tracking, minimal 3D style, vertical 9:16, no text, no logo, no real person.

### 장면 3 (12~20초)
- **화면 구성**: 역 점 4개. 하나는 X, 셋은 초록 점등.
- **텍스트 애니메이션**: "종각역, 11시부터 통과" 도장, 역 이름 3개 순차 팝업.
- **전환**: 열차 와이프 · **효과음**: 삑, 팝 3번
- **Prompt (EN)**: Vertical shot of a subway train passing through a station at full speed without stopping, strong motion blur, cool blue light, static camera, vertical 9:16, no text, no logo, no real person.

### 장면 4 (20~29초)
- **화면 구성**: 검은 화면 시계 → 세로로 쌓인 빌딩 화면 16개 동시 점등.
- **텍스트 애니메이션**: "11시 59분 25초!" 숫자 롤링 후 정지, 화면 흔들림.
- **전환**: 골드 플래시 · **효과음**: 초침 → 붐 + 함성
- **Prompt (EN)**: Vertical low-angle view of tall downtown buildings at night as many giant screens light up at once with abstract gold and red light, crowd silhouettes raising phones, light snow, vertical 9:16, no text, no logo, no real person.

### 장면 5 (29~37초)
- **화면 구성**: 위 절반 물결 빛의 궁궐 문, 아래 절반 달력 3칸.
- **텍스트 애니메이션**: "광화문 벽은 1/3까지" 동그라미, 이어 "1/10", "1/31" 팝업.
- **전환**: 달력 넘김 · **효과음**: 물결, 펜 슥
- **Prompt (EN)**: Vertical view of a traditional palace gate covered in rippling blue water-like projection light at night, slow tilt up, silhouettes below, vertical 9:16, no text, no logo, no real person.

### 장면 6 (37~45초)
- **화면 구성**: 눈 쌓인 바닥 위에 핫팩·장갑·신발이 위에서부터 놓임.
- **텍스트 애니메이션**: "새해 아침 영하 14도" 서리가 끼며 등장.
- **전환**: 입김으로 화면이 흐려짐 · **효과음**: 톡톡톡, 바람
- **Prompt (EN)**: Vertical overhead stop-motion of a hand warmer, knit gloves and winter boots landing on fresh snow one by one, warm lamp glow, vertical 9:16, no text, no logo, no real person.

### 장면 7 (45~54초)
- **화면 구성**: 떠오르는 등불, 하단에 빈 댓글 창과 구독 버튼 자리.
- **텍스트 애니메이션**: "2027 소원 한 줄" 손글씨 → 커서 깜빡임.
- **전환**: 첫 장면의 어두운 승강장으로 이어지는 루프 컷 · **효과음**: 벨 + 키보드 탁
- **Prompt (EN)**: Vertical shot of glowing paper lanterns rising into a snowy night sky, gentle upward camera drift, warm hopeful light, empty lower third, vertical 9:16, no text, no logo, no real person.

## 썸네일
- **문구**: 막차 2시? 믿지 마세요 (보조: 광화문 카운트다운 코스)
- **Prompt (EN)**: Dramatic winter night thumbnail background, a traditional palace gate glowing with blue and gold projection light on the right side, a blurred subway train streaking across the lower foreground, light snow, high contrast, large empty dark navy space on the left half for title text, 16:9, no text, no logo, no real person.
