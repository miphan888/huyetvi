# Huyệt Vị — Từ điển huyệt đạo Đông y

Ứng dụng tra cứu huyệt vị Đông y bằng tiếng Việt, chạy trực tiếp trong trình duyệt, không cần cài đặt và không cần kết nối mạng. Toàn bộ dữ liệu nằm sẵn trong thư mục `data/`.

## Tính năng

- **374 huyệt** (361 kinh huyệt + 13 kỳ huyệt) với hồ sơ chi tiết: vị trí (chuẩn WHO) và mẹo lấy huyệt, giải phẫu, giải nghĩa tên, công năng, chủ trị, kỹ thuật châm cứu, lưu ý an toàn, phối huyệt cổ phương, khảo chứng – kinh điển, ảnh định vị.
- **Tìm kiếm dự đoán tiếng Việt**: gõ có dấu hoặc không dấu, viết liền, mã huyệt, pinyin, Hán tự, tên gọi khác, tên kinh, triệu chứng hoặc bệnh; chịu lỗi gõ sai một ký tự.
- **Nhóm huyệt theo triệu chứng** (59 nhóm: đau đầu, mất ngủ, đau cổ vai gáy, tăng huyết áp, đau bụng kinh…).
- **Bệnh & phác đồ Bộ Y tế** (27 bệnh, 59 thể) kèm danh sách huyệt và đoạn trích nguyên văn.
- **Nhóm huyệt kinh điển**: Tứ tổng, Ngũ du, Nguyên – Lạc, Khích, Bối du – Mộ, Hạ hợp, Bát hội, Bát mạch giao hội…
- **Video hướng dẫn xác định huyệt**: mỗi hồ sơ huyệt kèm video YouTube tham khảo (phát ngay trong ứng dụng hoặc mở trên YouTube).
- **Sơ đồ đường kinh (tiếng Việt)**: mỗi kinh mạch có sơ đồ đường kinh ghi tên huyệt bằng tiếng Việt ngay trên hình (bấm để phóng to), kèm cổ đồ khắc cổ (chữ Hán) để tham khảo, lộ trình kinh mạch và danh sách huyệt.
- **Ảnh nguồn định vị**: mỗi hồ sơ huyệt hiển thị **ảnh Atlas NRICM 2020** (chuẩn Bộ Y tế) và ảnh Lãn Ông Bí Pháp, kèm **sơ đồ đường kinh** của kinh chứa huyệt (ảnh nguồn, chạm để phóng to). Không dùng sơ đồ vector tự dựng.
- **Bản đồ theo bộ phận = tranh huyệt vị tiếng Việt**: 9 tranh **“Tranh huyệt vị châm cứu theo Bộ Y tế”** (Bệnh viện Nguyễn Tri Phương) — tên huyệt in bằng tiếng Việt, chạm tên để xem vị trí, chủ trị và mở hồ sơ. Ảnh **Atlas NRICM 2020** (chữ Hán) vẫn giữ trong mục thu gọn để đối chiếu ảnh gốc.
- **Video chữa bệnh**: thư viện **666 bài giảng** của **thầy Lý Phước Lộc** (335) và **thầy Đỗ Đức Ngọc** (331), gắn **35 chủ đề bệnh**, có tìm kiếm gợi ý (chủ đề / video / thầy), lọc theo thầy và chủ đề, xem ngay trong app.
- **14 kinh mạch** + kỳ huyệt: danh sách huyệt theo thứ tự, lộ trình kinh mạch.
- Giao diện tiếng Việt, sáng/tối, hiển thị tốt trên điện thoại; ảnh định vị có thể phóng to.

## Dữ liệu

| Tệp | Nội dung |
|---|---|
| `data/kinh.js` | 14 kinh mạch (12 kinh chính + Nhâm + Đốc) và kỳ huyệt: tên, tạng phủ, số huyệt, ngũ hành, giờ vượng |
| `data/huyet.js` | 374 huyệt: mã, tên, Hán tự, pinyin, tên khác, kinh, vùng, ngũ hành, giờ vượng, học vị, chuẩn cốt độ, vị trí, giải phẫu, công năng, chủ trị, chỉ định, kỹ thuật, an toàn, phối huyệt, khảo chứng, trích dẫn kinh điển, lộ trình kinh, ảnh, tham chiếu |
| `data/benh.js` | 27 bệnh – 59 thể theo hướng dẫn chẩn đoán & điều trị YHCT của Bộ Y tế (5013/QĐ-BYT, 3991/QĐ-BYT) |
| `data/nhom.js` | 10 nhóm huyệt kinh điển |
| `data/trieu-chung.js` | 59 nhóm triệu chứng gộp từ 141 mục chỉ định gốc |
| `data/video.js` | Video YouTube hướng dẫn xác định huyệt (tối đa 3 video mỗi huyệt) |
| `data/meta.js` | Số liệu tổng hợp, nguồn dữ liệu |
| `data/media.js` | Danh mục ảnh sơ đồ đường kinh tiếng Việt và cổ đồ đường kinh |
| `data/regions.js` | 9 vùng cơ thể (đầu–mặt, gáy, thân trước, thân sau, tay, chân) và danh sách huyệt từng vùng |
| `data/moh.js` | 9 tranh huyệt vị theo Bộ Y tế + 86 vùng chạm theo tên huyệt tiếng Việt |
| `data/ranks.js` | xếp hạng huyệt chính cho 59 triệu chứng, 27 bệnh (từng thể) và 8 huyệt trọng tâm mỗi vùng |
| `data/teachers.js` | 666 video của 2 thầy + 35 chủ đề (tên, số lượt xem, kênh, thời lượng, thẻ chủ đề) |
| `data/plates.js` | 97 tấm ảnh Atlas NRICM 2020 + 398 vùng chạm theo mã huyệt in trên ảnh |
| `ime.js` | Bộ gõ tiếng Việt trong trang cho mọi ô tìm kiếm (Telex như Unikey + VNI, nút Telex/VNI/Tắt) |
| `data/img/` | Ảnh định vị Atlas NRICM 2020, tranh Bộ Y tế (`data/img/moh/`), sơ đồ Lãn Ông Bí Pháp, cổ đồ 14 kinh (`data/img/kinh/`) và sơ đồ đường kinh tiếng Việt (`data/img/kinhvn/`) |

## Cách dùng

1. Tải toàn bộ thư mục về máy.
2. Mở `index.html` bằng trình duyệt (Chrome, Edge, Cốc Cốc, Safari…).
3. Hoặc đưa lên bất kỳ dịch vụ lưu trữ tĩnh nào (GitHub Pages, Cloudflare Pages, Netlify…) — ứng dụng không cần máy chủ.
4. Trên iPhone/iPad: mở bằng Safari → nút **Chia sẻ** → **Thêm vào MH chính** để chạy toàn màn hình như một ứng dụng.

Giao diện có hai bố cục riêng: trên điện thoại là giao diện ứng dụng (thanh tab dưới, cử chỉ chạm, ảnh vuốt ngang); trên máy tính là bố cục rộng toàn trang với thanh trên cùng (logo, mục lục ngang, ô tìm kiếm), lưới nhiều cột và cột thông tin dính bên cạnh ở trang huyệt.

Trên Windows có sẵn `Open Huyet Vi.bat` để mở ứng dụng trong cửa sổ Chrome riêng.

## Cấu trúc

```
index.html, app.css, app.js   giao diện, định tuyến, tìm kiếm (JavaScript thuần)
manifest.webmanifest, sw.js   cấu hình PWA (thêm vào MH chính, cache offline)
icons/                        logo (logo-emblem.png) + biểu tượng PWA/apple-touch
images/bg-botanical.svg       hoa văn nền giấy kem (trang trí)
data/*.js                     dữ liệu cho ứng dụng (window.HUYET_*)
data/img/                     ảnh huyệt
tools/                        script thu thập – phân tích – hợp nhất dữ liệu (Python)
```

## Nguồn dữ liệu

Dữ liệu được tổng hợp từ các nguồn tiếng Việt có đối chiếu chuẩn WHO và hướng dẫn của Bộ Y tế:

- **bacsiduy.vn** — Thư viện huyệt vị 361, Bác sĩ Lê Trọng Duy (hiệu đính 29/10/2026).
- **Việt Minh Đường** — Bách khoa toàn thư 20 kinh mạch.
- **Lãn Ông Bí Pháp** — Danh mục 361 huyệt vị.
- **Cổ đồ đường kinh và sơ đồ định vị huyệt**: Việt Minh Đường (Bách khoa toàn thư 20 kinh mạch).
- **Sơ đồ đường kinh tiếng Việt**: iteracarevn.com (bộ 14 hình đường kinh có ghi tên huyệt bằng tiếng Việt).
- Ảnh định vị: **Atlas of Acupuncturology, NRICM 2020** (dữ liệu mở của National Research Institute of Chinese Medicine, Đài Loan).

## Dựng lại dữ liệu

Các script trong `tools/` chạy từ thư mục gốc của dự án:

```bash
python tools/harvest_vmd.py        # tải trang huyệt Việt Minh Đường
python tools/harvest_lanong.py     # tải trang huyệt Lãn Ông
python tools/harvest_nhom.py       # tải trang nhóm huyệt
python tools/harvest_images.py     # tải ảnh định vị
python tools/parse_vmd.py          # phân tích HTML -> JSON
python tools/parse_lanong.py
python tools/parse_nhom.py
python tools/merge.py              # hợp nhất -> data/*.js
python tools/harvest_youtube.py    # tìm video YouTube cho từng huyệt
python tools/build_videos.py       # chọn video -> data/video.js
python tools/harvest_vmd_maps.py   # tách sơ đồ định vị SVG -> sources/maps_raw.json
node tools/relabel_maps.js         # (Node + Chrome) ghi nhãn tiếng Việt lên sơ đồ -> data/maps.js
python tools/harvest_kinh_charts.py # tải cổ đồ + sơ đồ đường kinh tiếng Việt -> data/img/kinh, data/img/kinhvn, data/media.js
```

Muốn thêm một nhóm triệu chứng: sửa `tools/symptoms_map.py` rồi chạy lại `merge.py`.

## Miễn trừ

Thông tin chỉ phục vụ tra cứu và học tập, không thay thế việc khám, chẩn đoán và chỉ định của bác sĩ. Không tự châm cứu tại nhà.

## Bản đồ theo bộ phận

Tab **Bộ phận** (hoặc `#/bo-phan`) gom 374 huyệt vào **9 vùng cơ thể** lấy từ bộ bản đồ huyệt của Việt Minh Đường:

| Mã | Vùng | Huyệt |
|---|---|---|
| `dau-mat` | Đầu – mặt (chính diện) | 44 |
| `dinh-dau` | Đỉnh đầu – sau tai – gáy | 37 |
| `nguc-bung` | Ngực – thượng vị – bụng dưới | 81 |
| `lung` | Lưng – cột sống – bối du | 61 |
| `tay-truoc` | Cánh tay – cổ tay (mặt trước) | 27 |
| `tay-sau` | Bàn tay – cẳng tay (mu, ngoài) | 39 |
| `chan-truoc` | Đùi – gối – cẳng chân (trước, ngoài) | 40 |
| `chan-trong` | Mặt trong đùi – cẳng chân | 23 |
| `ban-chan` | Bàn chân (mu & gan bàn chân) | 22 |

- Giữ nguyên hình giải phẫu gốc; tên huyệt được ghi bằng tiếng Việt ngay trên hình (chỗ chật thì để trống, chạm để xem).
- Chạm một điểm tròn → bảng bên cạnh hiện **tên, vị trí, chủ trị** và nút **Mở trang huyệt**.
- Nút **Hiện tên / Ẩn tên** đổi giữa tên tiếng Việt và mã huyệt.
- Dựng lại dữ liệu: `python tools/build_regions.py` (đọc `sources/maps_raw.json` → `data/regions.js`).

## Bộ gõ tiếng Việt trong ô tìm kiếm

`ime.js` gắn vào mọi ô tìm kiếm (ô lớn ở trang chủ, ô trên thanh trên cùng, ô lọc danh sách huyệt):

- **Telex** (mặc định, như Unikey): `howpj coocs` → `hợp cốc`, `huyeejt` → `huyệt`, `ddau ddaauf` → `đau đầu`.
- **VNI**: số 1–5 thêm dấu thanh, 6/7/8/9 thêm dấu mũ/trăng/đ, 0 bỏ dấu.
- Nút nhỏ trong ô đổi **Telex → VNI → Tắt**; lựa chọn lưu trong `localStorage` (`huyetvi_ime`).
- Gõ không dấu vẫn tra được như trước (tìm kiếm vốn đã bỏ dấu).

## Giao diện (bộ nhận diện 30/12/2026)

- **Logo mới**: huy hiệu âm–dương xanh ngọc + vàng đồng, tách từ bộ thiết kế (`icons/logo-emblem.png`, 512 px, nền trong suốt) và dùng cho cả favicon, icon PWA, apple-touch-icon.
- **Mobile = giấy kem**: nền `#faf5ea` + hoa văn lá mảnh (`images/bg-botanical.svg`), thẻ trắng ngà `#fffdf8`, viền `#e8ddc6`, xanh trầm `#14624a`, vàng đồng `#c6a15b`; chế độ tối dùng tông than ấm.
- **Huyệt chính (xếp hạng)**: mỗi trang triệu chứng / bệnh có khối **Huyệt chính** – 3–5 huyệt quan trọng nhất, xếp theo
  chỉ định ghi trong hồ sơ, trích dẫn kinh điển (Tứ tổng huyệt…), vai trò đặc biệt (Nguyên/Lạc/Khích/Mộ/Bội du/Hội), độ phổ
  quát và phối huyệt; mỗi thẻ ghi rõ lý do. Danh sách bên dưới đưa các huyệt chính lên đầu và gắn nhãn **Chính**. Trang một
  huyệt có thêm thẻ **Huyệt chính cho** (những chứng/bệnh mà huyệt đó là chủ huyệt). Sinh bằng `tools/build_ranks.py`.
- **Trang chủ**: khung "giấy" kép quanh ô tìm kiếm, dải số liệu 4 ô, rồi các mục *Bản đồ theo bộ phận* (9 thẻ có ảnh minh hoạ), *Triệu chứng phổ biến*, *14 Đường kinh mạch*, *Bệnh & Phác đồ*, *Huyệt đặc hiệu khuyên dùng*.
- **Danh sách huyệt**: thẻ có ảnh minh hoạ vùng + tên + mã + kinh/vùng + vị trí + chủ trị; nhóm theo chữ cái A–Z với dải chữ cái bên phải để nhảy nhanh.
- **Bộ phận – trang chọn vùng**: hero (số vùng / huyệt / tranh), công tắc **Mặt trước / Mặt sau**, lưới thẻ lớn 1–2–3 cột;
  mỗi thẻ là chính tranh Bộ Y tế của vùng, kèm tên vùng, mô tả, số huyệt và 3 huyệt tiêu biểu.
- **Bộ phận – trang một vùng**: hero (vùng · số huyệt · số tranh · số kinh) → dải tab vùng → **tranh Bộ Y tế** có nút đổi tranh
  + **Phóng to**; cột phải (máy tính) là **Huyệt trọng tâm** – 8 huyệt quan trọng nhất của vùng, mỗi dòng ghi số chứng/bệnh
  mà huyệt là chủ huyệt; bấm một dòng (hoặc một tên trên tranh) mở chi tiết, nút **← Danh sách huyệt** quay lại. Trên điện thoại
  bấm tên huyệt mở **sheet chi tiết** từ đáy màn hình. Dưới cùng là danh sách huyệt trong vùng, lọc nhanh theo **kinh**.
- Danh sách huyệt trong vùng dùng **ảnh Atlas của chính huyệt đó** làm ảnh thu nhỏ; thẻ vùng ở trang đầu dùng tranh Bộ Y tế.

### Cập nhật thư viện video

```bash
python tools/harvest_teachers.py      # quét YouTube -> data/teachers.js
```

Script chạy 93 truy vấn (tên 2 thầy + 40 chủ đề bệnh), giữ video có tên/nhãn kênh đúng người dạy,
gắn chủ đề bằng từ khoá tiếng Việt có dấu + ranh giới từ, sắp theo lượt xem. Kênh nguồn tiêu biểu:
`Loan Nguyen`, `Manh Tien LE` (Lý Phước Lộc), `Do Duc Ngoc`, `Khí Công Y Đạo`, `Vie Health` (Đỗ Đức Ngọc).
Muốn thêm chủ đề: sửa `TOPICS` trong `tools/harvest_teachers.py` rồi chạy lại (không cần tải lại ảnh).


### Cập nhật tranh Bộ Y tế + vùng chạm

```bash
python tools/harvest_moh.py            # tải 9 tranh -> data/img/moh/, ghi data/moh.js
python tools/build_moh_hotspots.py     # OCR tên huyệt -> vùng chạm (in bảng khớp để soát)
python tools/fix_moh_boxes.py         # nới hộp nhãn cho phủ hết chữ in (không đổi mapping)
python tools/fix_moh_codes.py         # sửa các nhãn bị OCR gán sai mã (bảng FIX đã soát tay)
python tools/build_ranks.py           # xếp hạng huyệt chính -> data/ranks.js
```

Tên trên tranh là tiếng Việt có dấu nên OCR (en-US) đọc sai nhiều; script chuẩn hoá không dấu + so khớp gần đúng
(`difflib`), và có bảng `OVERRIDE` / `SKIP` đã soát tay trong `build_moh_hotspots.py` — sửa ở đó khi thêm tranh mới.


### Cập nhật vùng chạm trên ảnh Atlas

```bash
python tools/build_plates.py        # OCR nhãn in trên 97 ảnh Atlas -> data/plates.js
```

`build_plates.py` chia mỗi ảnh thành 4 ô, phóng 3× rồi OCR (`tools/ocr.ps1`, Windows.Media.Ocr); nhãn hay bị đọc sai chữ↔số
(`LI1` → `L15`, `KI22` → `1<122`) nên so sánh qua `norm_code()`. Ảnh nào không đọc được nhãn nào sẽ thử lại toàn ảnh 3×/2×.
Hiện có **398 vùng chạm cho 261/374 huyệt**; huyệt còn lại vẫn nằm trong danh sách vùng và có ảnh riêng trong hồ sơ.


### Nguồn hình ảnh

- **Tranh huyệt vị châm cứu theo Bộ Y tế** (9 tranh, tên huyệt tiếng Việt) — Bệnh viện Nguyễn Tri Phương, `data/img/moh/`.
- **Atlas NRICM 2020** (361 huyệt) và **Lãn Ông Bí Pháp** (355 huyệt): ảnh định vị trong hồ sơ huyệt (`data/img/nricm`, `data/img/lanong`).
- **Sơ đồ đường kinh**: ảnh nguồn 14 kinh (`data/img/kinhvn`, `data/img/kinh`) hiển thị trong hồ sơ huyệt và trang Kinh mạch.
- **Video**: kết quả tìm kiếm YouTube (nhúng `youtube-nocookie`), ghi rõ nguồn kênh.
- Sơ đồ vector cũ của Việt Minh Đường (`data/maps.js`) **đã bỏ khỏi ứng dụng**; dựng lại khi cần bằng `python tools/harvest_vmd_maps.py` + `node tools/relabel_maps.js`.
