# Nhật ký thay đổi

Theo chuẩn [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/).

## [2.69.4] — 2026-12-15

### Thêm — Khoá một thư mục kho tài liệu cho riêng vài nhóm
- Đặt tệp `.chi-nhom` vào một thư mục cấp 1 của kho tài liệu (`ZALO_KB_DIR`), mỗi dòng một mã nhóm Zalo (dòng bắt đầu bằng `#` là ghi chú). Chỉ các nhóm đó thấy và đọc được thư mục; bot cũng không gửi tệp trong đó ra nơi khác.
- Người trong nhóm nhắn riêng vẫn bị chặn. Chủ bot đọc được khi nhắn riêng; hỏi trong nhóm khác thì bị chặn để nội dung không lộ ra nhóm đó. Việc chạy theo lịch (không có người hỏi) cũng không đọc được.
- Thư mục không có `.chi-nhom` vẫn như cũ.

## [2.69.3] — 2026-12-15

### Sửa — Thẻ màu quên đóng không còn lộ ra tin nhắn Zalo
- Model đôi khi viết thẻ màu mà không có thẻ đóng, ví dụ "giá vốn [orange] 13.5 triệu/chỉ." hay "[yellow] Chúc hai sếp…". Trước đây chữ "[orange]", "[yellow]" hiện nguyên văn trong tin.
- Nay thẻ mở không có thẻ đóng sẽ tô màu tới hết câu (dấu . ! ? ; hoặc cuối dòng). Thẻ đóng thừa không có thẻ mở thì bị bỏ.

## [2.69.2] — 2026-12-09

### Sửa — Ẩn các câu báo nén ngữ cảnh tiếng Anh của Hermes
- Khi cuộc trò chuyện dài, Hermes gửi vào Zalo những tin như "⚠️ Context compression timed out after 300.0s…" hay "⚠️ Context is over the compression threshold…". Đây là việc nội bộ của bot, người trong nhóm không hiểu và không cần làm gì.
- Plugin Zalo giờ bỏ các tin này (cùng chỗ đã lọc câu báo bận, báo đổi model dự phòng). Chỉ bỏ tin ngắn khớp đúng mẫu câu của Hermes, câu trả lời thật không bị ảnh hưởng.

## [2.69.1] — 2026-12-02

### Sửa — Bot không còn báo "Context compression deferred…" liên tục sau khi chuyển sang cổng 2Anh

- Bản 2.69.0 đặt giới hạn ngữ cảnh cố định 128.000 token, thấp hơn nhiều so với sức của model (deepseek-v4.1-flash nhận 1 triệu). Cuộc trò chuyện dài vì thế bị nén gần như mỗi lượt và bot gửi thông báo "Context compression deferred — summary still streaming".
- Nay khi bấm **Dùng API 2Anh AI cho mọi tác vụ**, giới hạn lấy theo bảng giá shop: số nhỏ nhất giữa model chính và các model dự phòng, tối đa 256.000 để mỗi lượt không quá đắt. Bảng giá không ghi thì vẫn để 128.000.

## [2.69.0] — 2026-12-01

### Thêm — Một khoá 2Anh AI cho mọi tác vụ (cổng AI chính)

- Đầu tab Khoá API có mục **Cổng AI chính — API 2Anh AI**: dán khoá shop → **Kiểm tra khoá** (hiện các model khoá gọi được, kèm giá, rẻ trước) → chọn model chính và tối đa 3 model dự phòng → **Dùng API 2Anh AI cho mọi tác vụ**.
- Một lần bấm là cả bot dùng `https://api.2anhaieducation.pro.vn/v1`: trò chuyện, việc phụ (tóm tắt hội thoại, đọc ảnh, đặt tiêu đề…), model dự phòng khi model chính lỗi, vẽ ảnh, và danh sách của lệnh `/model` trong Zalo.
- Lần sau đổi model chỉ cần để trống ô khoá (dùng khoá đã lưu). Khoá sai, hết số dư hay model ngoài gói thì báo rõ và không ghi gì.
- Giọng đọc, nghe giọng nói và trí nhớ dài hạn có cấu hình riêng, không đổi theo.

## [2.68.1] — 2026-12-01

### Đổi — Bảng giá 2Anh AI lấy từ API bảng giá của shop

- Bảng giá ở tab Khoá API nay đọc thẳng API `shop.2anhaieducation.pro.vn/api/v2/prices` thay vì đọc dữ liệu trong trang web, nên shop đổi giao diện không làm hỏng bảng giá. Shop đổi giá thì dashboard tự cập nhật (đọc lại sau tối đa 6 giờ).
- Hiện thời điểm shop cập nhật giá và nhãn của model (vd. `jailbreak`). Gói nhiều model nhất (Trọn bộ) mở sẵn.

## [2.68.0] — 2026-12-01

### Thêm — Bảng giá API 2Anh AI ngay trong trang Khoá API

- Tab Khoá API (dashboard › Khoá API & Model) có mục **Bảng giá API 2Anh AI**: giá từng model theo gói (Chính hãng, Tiết kiệm, Trọn bộ), rẻ trước, lọc theo tên, kèm ước tính tiền một lượt bot gọi AI.
- Model nào cổng AI của bot đang có thì bấm **Dùng làm model chính** ngay trên bảng; model chưa có thì ghi "Chưa có trong cổng AI".
- Tab Model AI: ô chọn model chính và nút "Xem bảng giá" hiện giá shop cho model khớp tên (đúng tên, hoặc tên 9router `2anh/…`), khi cổng AI không tự trả giá.
- Giá đọc từ trang bảng giá công khai của shop, lưu đệm 6 giờ; mất mạng thì hiện bản lần trước, chưa đọc được thì chỉ có link sang shop.

## [2.67.0] — 2026-12-01

### Đổi — Vẽ ảnh AI dùng 2Anh AI thay cho Stali

- Nhà cung cấp Stali được gỡ khỏi hệ thống. Nguồn vẽ ảnh đứng đầu nay là **2Anh AI** (API của shop 2Anh, model `eco-gpt-image-2`): vẽ ảnh và sửa ảnh theo ảnh mẫu như trước.
- Khoá mới tên `SHOP_2ANH_API_KEY`, dán ở dashboard › Khoá API & Model › tab **Tạo ảnh** (đổi tên từ "Tạo ảnh & video"). Có link tới shop 2Anh AI để mua gói và tạo khoá.
- Máy đã xếp thứ tự nguồn ảnh từ trước: nguồn Stali tự đổi thành 2Anh AI ở đúng vị trí, giữ bật/tắt, model về mặc định. Thứ tự 2Anh AI → 9router → ChatGPT, lỗi thì tự sang nguồn kế, giữ nguyên.
- Khoá `STALI_API_KEY` không còn được dùng; có thể xoá khỏi `.env`.

### Bỏ — Tạo video AI

- Bot không còn tạo video AI từ mô tả (công cụ `video_generate`, `zalo_media` kiểu video). Nhờ tạo video AI thì bot nói tính năng này đã ngừng.
- Gỡ nút "Tạo video AI" trong Phân quyền › Xưởng và các ô "Số video AI mỗi người mỗi ngày". Cài đặt cũ còn trong tệp quyền được bỏ qua.
- Không ảnh hưởng: video giải thích và video bài giảng của xưởng 2Anh Studio (nút "Video"), tải/cắt ghép/sửa video từ link.

## [2.66.1] — 2026-11-03

### Sửa — Bot trả lời sai về tính năng của chính nó

- Hỏi "bản mới đã có gửi tin hàng loạt chưa", bot tra web GitHub, không thấy rồi tự khẳng định là chưa có, dù v2.66.0 đã có tính năng đó.
- Nay khi được hỏi về tính năng hay phiên bản của bot, plugin đính kèm bản đang chạy và tiêu đề các mục Thêm/Sửa của 12 bản gần nhất, đọc từ nhật ký phiên bản trên máy. Bot được dặn không tra web về chính mình, không thấy thì nói là không chắc.
- Bộ cài chép nhật ký phiên bản vào thư mục plugin mỗi lần cập nhật.

## [2.66.0] — 2026-11-02

### Thêm — Trang Gửi hàng loạt cho chăm sóc khách hàng

- Mục mới ở thanh bên: gửi một nội dung tới nhiều nhóm hoặc người, chọn theo thư mục hoặc tự chọn từng nơi. Có thể kèm một tệp; `{ten}` chèn tên người nhận hoặc tên nhóm.
- Bot chạy nền ở sidecar nên đóng trang vẫn gửi tiếp. Khởi động lại thì chạy tiếp từ chỗ dở; nơi đang gửi đúng lúc đó được ghi "chưa rõ" chứ không gửi lại.
- Nhịp gửi chọn sẵn ba mức hoặc tự chỉnh: giãn cách ngẫu nhiên (ít nhất 15 giây), nghỉ sau mỗi tốp, trần số nơi một ngày dùng chung mọi đợt (tối đa 300), khung giờ gửi theo giờ Việt Nam.
- Zalo mất kết nối thì đợt chờ, không tính lỗi. Năm nơi liên tiếp lỗi thì tự tạm dừng.
- Chỉ gửi được cho nhóm của bot và người đã quen: bạn bè, người từng nhắn riêng, người trong sổ hoặc thư mục. Tối đa 500 nơi mỗi đợt.

### Sửa — Quét mã QR xong dashboard vẫn báo mất kết nối

- Ngay sau khi đăng nhập, kết nối đầu tiên thường bị Zalo trả mã 3000 rồi tự nối lại, nhưng bot coi đó là bị đá nên dashboard báo mất kết nối thêm 2 phút. Mở lại mã QR trong lúc đó còn dỡ luôn phiên vừa đăng nhập.
- Nay lần 3000 đầu tiên ngay sau khi kết nối được bỏ qua; rớt 3000 lần nữa mới tính là bị đá.
- Đăng nhập lại không còn để sót một kết nối Hermes cũ khiến tình trạng hệ thống kẹt ở `degraded`.

## [2.65.0] — 2026-10-31

### Thêm — Cảnh báo bot đang đốt tiền model

- Bot báo về cho người vận hành khi một công cụ lỗi 10 lần liên tiếp, hoặc tiêu từ 30 triệu token trong một giờ. Các lỗi vặt không báo; cùng một sự cố báo tối đa một lần mỗi 30 phút.
- Bot trên máy khách gửi về dashboard của bot vận hành (`/api/hooks/burn-alert`), bot đó nhắn riêng chủ nhân trên Zalo. Tin chỉ gồm tên máy, công cụ, số đếm và model, không có nội dung trò chuyện.
- Máy gửi đặt `ZALO_BURN_ALERT_URL` và `ZALO_BURN_ALERT_TOKEN` trong `.env` của Hermes. Máy nhận đặt `ZALO_BURN_ALERT_TOKENS="ten-may:token,..."` trong `.env` của sidecar. Không đặt thì tính năng tắt.

## [2.64.2] — 2026-10-31

### Sửa — Bot lặp hàng trăm lần khi gửi tệp thất bại, tốn tiền model

- Với model không điền được tham số qua cầu `tool_call` (đã gặp ở `gpt-5.6-sol`), lệnh gửi tệp thiếu `thread_id` bị Hermes chặn trước bộ chống lặp, nên bot gọi lại liên tục cho tới khi gần hết lượt.
- Nay 11 công cụ tự lấy được hội thoại hiện tại (gửi tệp, tạo tệp, gửi giọng nói, sticker, link, đọc lịch sử, xem thành viên, nhắc hẹn, thu hồi) không còn bắt buộc `thread_id`. Gọi thiếu tham số sẽ thành lỗi thường, bộ chống lặp đếm được và dừng sau vài lần.

## [2.64.1] — 2026-10-25

### Sửa — Bot không gửi được tệp vừa làm xong khi việc chạy nền báo về

- Chủ nhân nhờ việc dài (vd. soạn giáo án), bot giao cho trợ lý con chạy nền; khi trợ lý con xong và báo về, bot làm tiếp nhưng gửi tệp thì báo "chưa cấu hình kho tài liệu nên chưa gửi tệp được". Lượt tự chạy này không gắn với tin nhắn nào nên bị coi như người ngoài.
- Nay trong tin nhắn riêng với chủ nhân, lượt tự chạy đó gửi được tệp về đúng tin nhắn riêng ấy. Trong nhóm, hoặc gửi sang hội thoại khác, vẫn chặn như cũ.

## [2.64.0] — 2026-10-23

### Sửa — Bật/tắt skill hàng loạt không còn giới hạn 50

- Trang **Skill** chọn tất cả (vd. 88 hay 106 skill) rồi bật/tắt một lần được ngay, không còn báo "Chọn từ 1 đến 50 skill".
- Nhanh hơn hẳn: cả danh sách đổi trong một lần ghi cấu hình thay vì từng skill một. Skill nào không đổi được (skill lõi, đã bị gỡ, đang tắt cho mọi nơi) vẫn được báo riêng, các skill khác vẫn đổi.

### Thêm — Dọn nhật ký

- Trang **Nhật ký** có mục **"Dọn nhật ký"** (chỉ Quản trị): xoá dòng cũ hơn 90, 30, 7 ngày hoặc xoá tất cả — cả việc bot làm lẫn thao tác trên dashboard. Sau khi dọn còn lại một dòng "Dọn nhật ký" ghi ai dọn, dọn bao nhiêu.
- Bot tự xoá nhật ký thao tác cũ hơn 90 ngày mỗi ngày (trước đây giữ mãi — bot dùng lâu có thể lên hơn 100 nghìn dòng). Đổi mốc ở **Cấu hình › Lưu trữ › Giữ nhật ký thao tác của bot (ngày)**.

## [2.63.0] — 2026-10-23

### Thêm — Bảng giá model khi đổi model (cổng Stali)

- Cổng AI nào trả giá trong danh sách model (như Stali) thì trang **Khoá API & Model** hiện giá:
  - Cạnh tên mỗi model trong ô chọn.
  - Một dòng giá của model đang dùng, kèm ước tính chi phí mỗi lượt gọi AI.
  - Nút **"Xem bảng giá"**: toàn bộ model xếp rẻ trước, lọc theo tên, giá vào/ra trên 1 triệu token hoặc giá mỗi lượt, mức tối thiểu, ước tính mỗi lượt gọi AI, kèm nút **"Dùng model này"** để đổi ngay.
- Giá lấy trực tiếp từ cổng AI mỗi lần mở trang nên luôn theo giá hiện hành.
- Ước tính dựa trên một lượt gọi điển hình của bot (khoảng 25.000 token vào, 600 token ra). Một tin có tra cứu, đọc ảnh, tạo tệp có thể cần 2–4 lượt.

## [2.62.2] — 2026-10-23

### Sửa — Skill trùng tên báo "Không tìm thấy" khi bật/tắt

- Dashboard tra thư mục skill theo tên khai báo, còn Hermes liệt kê skill trùng tên theo đường dẫn "nhóm/tên". Nay dashboard tra theo đúng danh mục của Hermes, nên bật/tắt, xem, gỡ được những skill này.

## [2.62.1] — 2026-10-23

### Sửa — Bật/tắt được skill tên dạng "nhóm/tên"

- Khi hai skill trùng tên, Hermes gọi chúng theo đường dẫn, ví dụ `software-development/systematic-debugging`. Dashboard trước đây không nhận dấu "/", nên không bật/tắt được những skill này. Một lô bật/tắt hàng loạt có lẫn tên như vậy bị từ chối cả lô.
- Nay tên có "/" ở giữa được nhận, vẫn chặn "/" ở đầu hoặc cuối, đoạn "." hay "..", và dấu "\\".

## [2.62.0] — 2026-10-23

### Thêm — Skill cho thành viên

- Trước đây chỉ chủ nhân dùng được skill. Thành viên (học sinh, người trong nhóm) chỉ có bộ công cụ công khai, không có công cụ đọc skill, nên trợ lý không hề biết có skill khi trả lời họ.
- Trang Skill có thêm ô **"Cho thành viên dùng"** trên từng thẻ. Skill được mở cho thành viên đọc qua hai công cụ chỉ-đọc mới:
  - `zalo_skill_list`: liệt kê skill dùng được.
  - `zalo_skill_read`: đọc SKILL.md và tệp kèm, không ra ngoài thư mục skill.
- Mỗi lượt của thành viên, trợ lý được báo danh sách skill dùng được, với lời dặn đọc skill trước khi trả lời.
- Nút bật/tắt theo nhóm và theo người đi chung với tính năng **"Kho tài liệu và skill"** ở Phân quyền Bot.
- Mở hay đóng skill có hiệu lực ngay, không cần khởi động lại trợ lý.
- Skill riêng của chủ bot hoặc thao tác hệ thống (zalo-*, hermes-*, tin nhắn theo giọng chủ bot, email, Google, GitHub, công cụ lập trình…) không mở cho thành viên được. Danh sách cấm được kiểm ở cả dashboard lẫn plugin.

### Sửa — Số lượt dùng skill luôn hiện 0

- Hermes bản mới đổi tên hàm đọc danh sách skill có sẵn, làm dashboard rơi vào nhánh dự phòng: số lượt dùng luôn 0 và mọi skill bị ghi "Tự tạo". Nay dashboard đọc đúng cả bản cũ và bản mới.

## [2.61.0] — 2026-10-22

### Thêm — Trang Skill tiếng Việt, lọc theo lĩnh vực và mục đích, dạng lưới

- Mô tả của 273 skill (skill đã cài và danh mục chính thức của Hermes) được viết lại bằng tiếng Việt dễ hiểu. Tên skill giữ nguyên để khớp với trợ lý.
- Hai hàng nút lọc: **Lĩnh vực** (Giáo dục, Văn bản & hành chính, Văn phòng, Truyền thông, Thiết kế – ảnh – video, Nghiên cứu, Dữ liệu & AI, Lập trình, Máy chủ & bảo mật, Tác tử & tự động hoá, Đời sống) và **Mục đích** (tạo tệp, soạn thảo, dạy học – ra đề, tra cứu, ảnh – video, phân tích dữ liệu, gửi tin – email, quản lí việc, tự động hoá, lập trình).
  - Mỗi nút hiện số skill khớp.
  - Hai hàng lọc kết hợp được với nhau và với ô tìm kiếm.
- Danh sách chuyển sang lưới thẻ: tên, mô tả, nhãn lĩnh vực, nút Bật, Xem, Gỡ. Áp dụng cho cả tab "Đã cài" lẫn danh mục chính thức và kết quả tìm trên kho.
- Skill mới chưa có bản dịch vẫn hiện, kèm mô tả gốc và lĩnh vực đoán theo nhóm của Hermes.

## [2.60.1] — 2026-10-21

### Sửa — Không gửi câu báo đổi model dự phòng vào Zalo

- Khi model chính lỗi và Hermes tự chuyển sang model dự phòng (`fallback_providers` trong config.yaml), gateway gửi câu tiếng Anh "⚠️ Model fallback: … unavailable; using …" ra kênh chat.
- Plugin Zalo giờ bỏ câu này. Người dùng chỉ nhận câu trả lời từ model dự phòng; việc đổi model vẫn ghi trong nhật ký gateway.

## [2.60.0] — 2026-10-21

### Thêm — Quản lí thiết bị đăng nhập dashboard, đăng xuất từ xa

- Trang **Tài khoản của tôi** có thẻ "Thiết bị đang đăng nhập". Mỗi thiết bị hiện:
  - trình duyệt · hệ điều hành (ví dụ "Chrome · Windows", "Safari · iPhone");
  - IP gần nhất, lần hoạt động cuối, thời điểm và cách đăng nhập (mật khẩu hay mã Zalo).
- Thiết bị đang dùng có nhãn "Thiết bị này"; các thiết bị khác có nút **Đăng xuất** riêng.
- Trang **Người dùng** (Quản trị) có nút "Thiết bị (n)" cho từng tài khoản: xem và đăng xuất từ xa từng thiết bị của người đó.
- Mỗi lần đăng xuất từ xa được ghi vào Nhật ký hoạt động ("Đăng xuất từ xa một thiết bị").
- Phiên đăng nhập trước bản này vẫn dùng được, hiện là "Thiết bị không rõ".
- Mã thiết bị là mã băm riêng, không lộ token đăng nhập. Chủ bot chỉ thấy và đăng xuất được thiết bị của chính mình.

## [2.59.1] — 2026-10-21

### Sửa — Câu báo khoá phiên tiếng Anh của Hermes không lọt vào Zalo

- Hermes 0.22 có thêm các câu báo khi một lượt phải chờ lượt khác của cùng phiên. Trường hợp hay gặp: người dùng gửi dồn ảnh rồi PDF rồi câu hỏi. Máy khách đã hiện nguyên câu "Stopped waiting for another Hermes process on this session. Your message was not processed."
- Cách xử lý mới:
  - Ẩn các câu đang chờ / vẫn đang chờ / thôi chờ. Tin mới của người dùng vẫn được xử lý ngay sau.
  - Câu "chờ quá lâu, tin chưa được xử lý" được báo bằng tiếng Việt, để người dùng biết gửi lại.

## [2.59.0] — 2026-10-21

### Thêm — Tạo tệp Markdown

- `zalo_make_file` có thêm định dạng `md`: giữ nguyên văn bản bot soạn (tài liệu kỹ thuật, hướng dẫn có mã), mã hoá UTF-8, tự thêm tiêu đề nếu thiếu.
- Bot được dặn: người dùng xin tệp thì gửi tệp, không dán cả tài liệu vào tin nhắn rồi bảo họ tự lưu thành tệp. Trước đây thành viên nhóm xin "file md" thì nhận về 6.400 ký tự chữ thô.

### Sửa — Cảnh báo nhóm ghi đúng tên nhóm

- Cảnh báo hành vi nguy hiểm trước đây ghi mã nhóm thay vì tên nhóm. Bộ lọc chạy nền không có người gửi, nên cầu nối chặn lệnh đọc thông tin nhóm (lệnh này chỉ chủ nhân được dùng).
  - Giờ riêng lệnh đọc tên nhóm cho cảnh báo mang quyền chủ nhân.
  - Lỗi tạm thời không còn bị nhớ suốt 1 giờ.

## [2.58.0] — 2026-10-19

### Thêm — Slide theo mẫu người dùng gửi

- `zalo_studio kind=slide` có thêm tuỳ chọn `mau`: đường dẫn tệp `.pptx` mẫu mà người dùng đã gửi.
  - Chỉ nhận tệp nằm trong bộ nhớ đệm tài liệu của Hermes, đuôi `.pptx`, tối đa 40 MB và 30 trang mẫu.
- Xưởng đọc tệp mẫu trong hộp cát, không có mạng (`pptx_template_import.py`), rồi giữ nguyên thiết kế từng trang: nền, gradient, ảnh, hình trang trí, font, bố cục.
  - AI chỉ chọn trang mẫu làm khuôn cho từng trang và viết chữ cho từng ô.
  - Code tự ngắt dòng và co chữ theo bề rộng ô.
  - Tham chiếu lạ trong mẫu (link ngoài, script) bị gỡ.
- Bot được dặn: người dùng gửi `.pptx` và muốn "làm theo style này" thì dùng Xưởng kèm `mau`, không dùng `zalo_make_file`.

### Thêm — Cảnh báo hành vi nguy hiểm trong nhóm

- Mọi tin nhóm của thành viên (kể cả tin không tag bot) được lọc hai lớp:
  - Lớp 1, lọc từ khoá: từ dễ trùng thì so trên chữ có dấu, để "lớn", "các", "từ từ" không bị bắt nhầm.
  - Lớp 2: AI xác nhận, để không báo những tin như bài giảng "tác hại của ma tuý".
- Bot nhắn riêng cho chủ nhân: tên nhóm, người gửi, loại, mức độ, lý do và trích tin.
- Các loại được báo:
  - tục tĩu / xúc phạm, bắt nạt;
  - nội dung tình dục;
  - chất cấm / thuốc lá điện tử;
  - bạo lực / vũ khí;
  - tự hại;
  - cờ bạc / lừa đảo;
  - can thiệp sâu vào bot: bảo bỏ quy tắc, đòi system prompt, khoá hoặc cấu hình, chạy lệnh trên máy chủ, đổi tính cách/bộ nhớ/phân quyền, giả làm chủ nhân.
- Không báo trùng: cùng nhóm, người và loại chỉ báo 1 lần mỗi 30 phút. Tối đa 30 cảnh báo mỗi giờ. Khi AI không chạy thì chỉ báo hai loại dấu hiệu rõ là can thiệp bot và tự hại.
- Bật/tắt ở Cài đặt › Kết bạn và an toàn ("Cảnh báo hành vi nguy hiểm trong nhóm về tin riêng"). Mặc định bật, áp dụng ngay khi lưu.

## [2.57.0] — 2026-10-19

### Sửa — Slide của Xưởng không còn hỏng cả bộ vì một lỗi nhỏ

- **Ảnh minh hoạ không tìm được:** ảnh đó bị bỏ khỏi dàn ý, và trang nào còn trỏ tới nó thì chỉ gỡ ảnh đó ra. Trước đây bộ kiểm chặn trang, nên cả bộ slide hỏng ("trang 3 chưa dựng được").
- **Dàn ý sai quy tắc** (mã ảnh lạ, số trang không hợp lệ): AI được viết lại dàn ý một lần. Trước đây việc dừng ngay ("chưa lập được dàn ý").
- **`zalo_make_file` với PowerPoint:** mô tả và kết quả trả về nói rõ đây là slide chữ theo mẫu cố định, không có ảnh và không theo template người dùng gửi. Bot không được báo là "giống mẫu" hay "do Xưởng làm".
  - Trước đây, khi slide của Xưởng hỏng, bot quay sang công cụ này rồi báo khách là "bám sát 100% phong cách mẫu".

## [2.56.0] — 2026-10-19

### Thêm — Dọn bản Hermes cũ (tự động và nút bấm)

- Mỗi lần cập nhật, Hermes dựng thêm một môi trường Python mới (~1 GB) và không xoá bản cũ, nên ổ đĩa đầy dần (VPS từng lên 94%).
- **Tự động:** dashboard dọn mỗi ngày một lần (lần đầu 10 phút sau khi chạy). Chỉ dọn khi có bản thừa, và ghi vào Nhật ký.
- **Nút "Dọn ngay"** ở Bảo trì → Cập nhật → "Dọn bản Hermes cũ". Chỉ Quản trị thấy. Thẻ cho biết có bao nhiêu bản, bản nào được giữ và vì sao, ổ đĩa còn trống bao nhiêu, và lần dọn gần nhất.
- Cả hai cách dùng chung một quy tắc giữ lại:
  - bản Hermes đang dùng;
  - mọi bản còn tiến trình chạy;
  - 3 bản mới nhất.
- Bản nào xoá lỗi thì ghi lại và dọn tiếp các bản khác. Không chạy hai lần dọn cùng lúc.

## [2.55.0] — 2026-10-19

### Thêm — Cắt ghép và sửa video ngay trên Zalo

- **`zalo_video_ghep`** — cắt rồi ghép đơn thuần nhiều đoạn thành một video.
  - Nguồn: link video (YouTube, TikTok, Facebook…; chỉ tải đúng đoạn cần) hoặc video người dùng gửi vào Zalo, chọn theo số thứ tự.
  - Tự đưa các đoạn về cùng khổ: dọc 720×1280 hoặc ngang 1280×720 theo đa số. Hình lệch tỉ lệ đặt giữa trên nền mờ, không méo. Đoạn không có tiếng được thêm im lặng.
  - Không có hiệu ứng.
- **`zalo_video_edit`** — khi người dùng muốn thêm phụ đề, nhạc nền, logo hoặc hiệu ứng chuyển cảnh:
  - Chuyển cảnh: mờ dần, trượt, lau ngang, mở vòng tròn, phóng to.
  - Logo: ảnh người dùng gửi, đặt ở một trong bốn góc.
  - Nhạc nền: tệp nhạc gửi kèm hoặc link, chỉnh được âm lượng, có thể tắt tiếng gốc.
  - Phụ đề: AI soạn kèm mốc thời gian (video YouTube có phụ đề thì lấy lời và mốc từ `zalo_video_info`), hiện font Phudu chữ vàng viền đen.
- Cả hai công cụ:
  - Chạy nền, tự nhắn "bạn chờ khoảng N phút" và tự gửi video vào đúng cuộc trò chuyện khi xong.
  - Mỗi máy xử lý một video một lúc.
  - Người trong nhóm: tối đa 5 đoạn, tổng 10 phút, tính chung lượt với tải video (3 lần mỗi giờ). Chỉ làm khi chính tin của họ nhờ cắt, ghép hay sửa video.
  - Bật/tắt cùng nút "Video" trên dashboard.
- Font Phudu ExtraBold (OFL) đi kèm plugin để đốt phụ đề.

## [2.54.1] — 2026-10-19

### Thêm — Cắt video khi tải

- `zalo_video_download` có thêm `start` / `end` (số giây, `phút:giây` hoặc `giờ:phút:giây`). Bot chỉ tải và gửi đúng đoạn cần, ví dụ "tải video về, giữ lại từ 0:00 đến 1:20".
  - Dùng `yt-dlp --download-sections`, cắt chính xác ở mốc.
  - Nhanh hơn nhiều so với tải cả video: đoạn 80 giây của một video 13 phút tải trong khoảng 80 giây trên VPS, trong khi tải cả video (177 MB) quá giới hạn 7 phút của một lần gọi công cụ.
- Giới hạn cho người trong nhóm (20 phút, 300 MB) giờ tính trên đoạn cắt, nên lấy được một đoạn ngắn từ video dài.
- Câu "cắt video", "cắt đoạn", "trích đoạn…" được nhận là yêu cầu tải.

## [2.54.0] — 2026-10-19

### Đổi — Video ngắn "nhịp hình" (2Anh Studio 6.3.2-vi.22)

- Video ngắn (`kieu: ngan`) làm lại theo các kênh TikTok triệu lượt xem:
  - Hình đổi theo từng câu.
  - Nhân vật minh hoạ tự ghép đúng vai nội dung (học sinh, thầy cô, bác sĩ, công an, đầu bếp, nông dân…) và đổi tư thế theo lời.
  - Có thêm số khổng lồ, lưới chấm, trước → sau, tin nhắn, thông báo, trích dẫn.
  - Hai giao diện, AI chọn theo nội dung: **phẳng sáng** cho kỹ năng sống và mẹo học, **tối dữ liệu** cho tin công nghệ và số liệu.
- Phụ đề nổi bật:
  - Căn giữa, mỗi lúc một dòng, ngắt đúng cụm từ.
  - Từ khoá được tô nền, khoanh tròn, gạch chân hoặc chữ to khác font.
- Tiếng hiệu ứng đa dạng theo từng loại hình: vút, bụp, pop, tích tích, ding.
- Bước kiểm kịch bản nhận ngữ pháp nhịp của video ngắn. Kịch bản còn `loai:` hay thiếu nhịp thì báo lại để AI viết lại.
- Bản kịch bản gửi duyệt ghi giao diện, dàn nhân vật và tóm tắt từng nhịp hình, ví dụ "an suy-nghi → biểu tượng alarm → an vo-dau → …".
- Giọng VieNeu không còn đọc sai tiếng đầu câu.

## [2.53.2] — 2026-10-18

### Đổi — Video bài giảng đọc bằng VieNeu

- Video bài giảng từ slide đọc lời giảng bằng giọng VieNeu Thu Giang (2Anh Studio 6.3.2-vi.20 `giong_bai_giang.py`), có phụ đề chia theo câu. Máy chủ không có VieNeu thì studio tự đọc bằng giọng edge-tts dự phòng. Studio cũ chưa có script này thì dùng cách cũ.

### Sửa

- Video giọng VieNeu chạy trong sandbox của xưởng không còn tải lại model khoảng 600 MB mỗi lần làm: xưởng trỏ `HF_HOME` về kho model thật thay vì thư mục việc tạm.

## [2.53.1] — 2026-10-18

### Đổi — Giọng VieNeu là giọng chính cho video

- Kịch bản video luôn dùng giọng VieNeu. Nếu AI không ghi giọng hoặc ghi giọng edge-tts, xưởng tự đổi sang giọng VieNeu gần nhất:
  - nữ → Thu Giang;
  - nam → Minh Quân;
  - nam trầm → Thanh Bình.
- Giọng edge-tts chỉ còn là dự phòng: máy chủ không có VieNeu (VPS) thì studio tự đọc bằng giọng edge-tts cùng giới (studio 6.3.2-vi.19).

## [2.53.0] — 2026-10-18

### Thêm — Video hấp dẫn hơn, giọng đọc chọn theo nội dung

- Khi viết kịch bản video (mọi phong cách), AI đọc thêm hai hướng dẫn mới của 2Anh Studio 6.3.2-vi.18:
  - **video-hap-dan.md**: hook 3 giây đầu, không có hai cảnh liền nhau cùng loại, mỗi cảnh có hình để nhìn, đổi nhịp 5–8 giây, lời văn nói, kết có kêu gọi.
  - **chon-giong.md**: chọn giọng theo nội dung trong 24 giọng VieNeu (tự nhiên, tin tức, kể chuyện, đọc truyện; Bắc, Trung, Nam) và 4 giọng edge-tts. Không còn mặc định một giọng.
- Bản kịch bản gửi để duyệt ghi rõ giọng đã chọn, ví dụ "Giọng: Thanh Bình (nam, Bắc, kể chuyện)". Muốn đổi thì người dùng nói ở bước sửa kịch bản.
- Máy không có VieNeu (VPS RAM thấp): studio tự đọc bằng giọng edge-tts cùng giới, gần chất giọng nhất.

### Sửa — video khổ dọc (studio vi.18)

- Hình không còn tràn mép.
- Phụ đề chỉ tô vàng từ đang đọc.
- Khung khái niệm không còn trống nửa màn hình.

## [2.52.1] — 2026-10-18

### Đổi — Tin báo chờ xưng đúng tên

- Tin báo chờ và kịch bản video dùng **tên Zalo của chính tài khoản** thay cho chữ "bot": "🎨 Lăng Tiêu đang vẽ ảnh, bạn chờ khoảng 1 phút nhé", "⏳ Uyển Nhi đang tạo video giải thích…, bạn chờ khoảng 5–15 phút nhé — xong Uyển Nhi tự gửi tệp vào đây", "Trả lời "OK" để Lăng Tiêu tạo video…". Chưa đọc được tên thì xưng "Mình".
- Lệnh đổi model trả lời "Đang dùng … rồi." (bỏ chữ "Bot").

## [2.52.0] — 2026-10-18

### Thêm — Video: hỏi phong cách, duyệt kịch bản rồi mới dựng

- **Video giải thích của xưởng đi ba bước:** bot hỏi phong cách (viết tay trên bảng, cắt dán giấy, Vox có ảnh AI, **video ngắn mạng xã hội nền neon**), viết kịch bản và gửi vào Zalo để người dùng duyệt: phong cách, khổ, giọng, thời lượng ước tính, từng cảnh "trên hình có gì" và lời đọc, kèm mã `kb-…`. Người dùng đồng ý thì bot mới dựng, đúng bản đã duyệt; muốn sửa thì nói điều cần sửa, bot viết lại từ bản cũ. Kịch bản giữ 48 giờ, chỉ người đã nhờ ở đúng cuộc trò chuyện đó dùng được; người không phải chủ nhân viết tối đa 5 kịch bản mỗi ngày.
- **Phong cách video ngắn mạng xã hội** (`ngan`, cần 2Anh Studio 6.3.2-vi.17): khổ dọc 9:16 cho TikTok, Reels; ba công thức kịch bản: giải thích nhanh (hook → vấn đề → giải pháp → kêu gọi), so sánh hai khái niệm dễ nhầm, tin nhanh từ một link bài báo.
- **Video bài giảng từ slide:** bot hỏi kiểu bài và chốt dàn ý với người dùng trước khi làm.
- **Video AI** (`zalo_media`): bot hỏi phong cách (điện ảnh, hoạt hình 3D, anime…), gửi kịch bản ngắn để người dùng xác nhận rồi mới tạo.
- **Tin báo chờ tự động:** khi nhận việc vẽ ảnh, tạo video, làm sản phẩm xưởng hay viết kịch bản, bot nhắn ngay "bạn chờ khoảng N phút nhé" (ảnh ~1 phút, video ngắn/viết tay 5–15 phút, Vox 10–25 phút, video bài giảng 15–30 phút, video AI 3–15 phút; có hàng đợi thì báo vị trí), không phụ thuộc mô hình có nhớ nói hay không.

## [2.51.3] — 2026-10-17

### Sửa — Kết nối MCP gọn hơn

- Mỗi kết nối nằm trong **một ô riêng** (2–3 ô một hàng trên máy tính, một cột trên điện thoại): tên và trạng thái ở đầu, mô tả tiếng Việt, địa chỉ, cách đăng nhập, ô **Ai được dùng**, các nút ở chân ô. Kết nối đang tắt hiện mờ.
- Nhãn trạng thái rút gọn ("Máy ngoài", "Đang mở"…); rê chuột để xem câu đầy đủ.

## [2.51.2] — 2026-10-17

### Sửa — Danh sách Kết nối MCP

- Mỗi kết nối đã thêm hiện **tên và mô tả tiếng Việt** (theo danh mục, vd. "Wolfram|Alpha — Tính toán toán, lý, hoá…", "trivago — Tìm khách sạn, so sánh giá…") để dễ nhớ kết nối nào làm gì; tên gốc hiện nhỏ bên cạnh. Kết nối thêm theo địa chỉ riêng ghi rõ là kết nối riêng.

## [2.51.1] — 2026-10-17

### Sửa — Hộp "Công cụ" của Kết nối MCP

- Tên và mô tả công cụ (do dịch vụ bên ngoài gửi, thường tiếng Anh) được **dịch sang tiếng Việt** bằng model AI chính của bot: hiện tên dễ hiểu, mô tả một câu và tên gốc nhỏ bên dưới. Mỗi công cụ chỉ dịch một lần rồi lưu đệm; AI lỗi thì vẫn hiện bản gốc.
- Sửa bố cục: ô tích nằm cạnh tên công cụ, không còn bị đẩy lên trên và lệch giữa.

## [2.51.0] — 2026-10-17

### Thêm — Kết nối MCP dễ dùng hơn

- **Ai được dùng** ngay trên từng kết nối: chọn **Chỉ chủ nhân** hoặc **Thành viên**, có hiệu lực ngay (ghi vào `ZALO_PUBLIC_MCP`, không phải sang trang Cấu hình). Kết nối dùng tài khoản hay khoá của chủ bot (đăng nhập OAuth, khoá) sẽ hỏi lại trước khi mở cho thành viên. Kết nối đang mở theo mẫu chung (`*`, `rag_*`…) ở Cấu hình thì ghi rõ và giữ nguyên.
- Nút **Sửa** cho từng kết nối: đổi địa chỉ (kết nối kiểu https), thay khoá, đổi thời gian chờ mỗi lần dùng công cụ và thời gian chờ kết nối. Khoá chỉ ghi, không bao giờ hiện lại; để trống là giữ khoá cũ. Đổi địa chỉ sang máy khác với kết nối OAuth thì phải đăng nhập lại.
- **Danh mục tiếng Việt**: 65 kết nối có tên, mô tả tiếng Việt và nhãn "Không cần tài khoản — có thể mở cho thành viên" hoặc "Dùng tài khoản của bạn — nên để Chỉ chủ nhân". Lọc theo nhu cầu, ngành: Gợi ý cho trường học, Giáo dục & học tập, Văn phòng & công việc, Thiết kế & truyền thông, Kinh doanh & bán hàng, Tài chính, Du lịch & đời sống, Dữ liệu & phân tích, Lập trình & kỹ thuật; ô "Chỉ hiện kết nối không cần tài khoản"; tìm không cần gõ dấu.

## [2.50.0] — 2026-10-16

### Thêm — Danh sách thành viên nhóm trong Phiên chat

- **Phiên chat**: bấm số thành viên ở đầu khung chat, hoặc dòng **Thành viên nhóm** trong bảng Thông tin, là mở danh sách thành viên ở cột phải giống Zalo: ảnh đại diện, tên, nhãn **Trưởng nhóm / Phó nhóm / Bot**, tìm theo tên không cần gõ dấu.
- Nhóm cộng đồng mà Zalo chỉ cho xem trưởng, phó nhóm: danh sách gộp thêm những người từng nhắn trong nhóm và ghi rõ Zalo cho xem bao nhiêu người.
- Nhóm thường: danh sách khớp đúng Zalo, không liệt kê người đã rời nhóm.

## [2.49.0] — 2026-10-16

### Thêm — Xếp thư mục ngay trong Phiên chat

- **Phiên chat › bảng Thông tin** (nhóm hoặc nhắn riêng) có ô **Thư mục**: chọn thư mục là xếp ngay, chọn **Chưa xếp** là bỏ khỏi thư mục, chọn **＋ Thư mục mới…** để tạo rồi xếp vào. Không phải sang Phân quyền Bot nữa.
- Nhóm/người vừa xếp theo ngay cài đặt và quy tắc riêng của thư mục; nhãn thư mục và bộ lọc ở danh sách hội thoại cập nhật luôn.

## [2.48.0] — 2026-10-16

### Thêm — Chuyển hàng loạt vào thư mục

- **Phân quyền Bot › Nhóm › Chọn nhiều**: tích nhiều nhóm → mục **Chuyển vào thư mục** → chọn thư mục có sẵn hoặc **＋ Thư mục mới…** (gõ tên, tạo rồi chuyển luôn). Nhóm đang ở thư mục khác được chuyển sang; phần chỉnh riêng của từng nhóm giữ nguyên.
- **Phân quyền Bot › Thư mục › Người trong thư mục**: tích nhiều người → **Chuyển vào** thư mục khác (hoặc thư mục mới).
- **Liên hệ**: ô chuyển hàng loạt có thêm **＋ Thư mục mới…**; ô chọn người hiện cả khi chưa có thư mục nào.
- Chuyển nhóm/người vào thư mục là họ theo ngay cài đặt và **quy tắc riêng** của thư mục đó (vd. thư mục KHKT).

## [2.47.0] — 2026-10-16

### Thêm — Quy tắc riêng cho từng thư mục

- Phân quyền Bot › chọn một thư mục › **Quy tắc riêng của thư mục**: viết bộ quy tắc (tối đa 3.000 ký tự, mỗi quy tắc một dòng). Bot làm theo bộ quy tắc này khi trả lời **trong nhóm thuộc thư mục** và khi **người trong thư mục nhắn riêng**; nhóm/người ngoài thư mục không bị ảnh hưởng. Ví dụ: thư mục "KHKT" với các quy tắc "hỏi trước – gợi sau", "không làm hộ bài đánh giá", "có nguồn mới khẳng định".
- Áp dụng từ tin nhắn tiếp theo, không cần khởi động lại. Đổi thư mục của nhóm/người là đổi quy tắc theo.
- Bot nhận đủ bộ quy tắc ở lượt đầu của phiên, khi quy tắc đổi và nhắc lại định kỳ; các lượt giữa chỉ một dòng nhắc — không làm phình lịch sử hội thoại.

## [2.46.0] — 2026-10-15

### Thêm — Tổng quan › Sử dụng AI

- Thẻ **Sử dụng AI** (Hôm nay / 7 ngày / 30 ngày): lượt gọi AI, **lượt đọc ảnh (vision)** kèm số ảnh, **lượt vẽ ảnh** và **tạo video** (thành công / lỗi, tổng số giây video, số lần phải chuyển nguồn dự phòng).
- Bảng **theo nguồn và model**: vẽ bằng Stali / 9router / ChatGPT, model nào, bao nhiêu lượt, lỗi bao nhiêu; video model nào; đọc ảnh bằng model nào.
- Danh sách **người dùng nhiều nhất** (đọc ảnh / ảnh / video) — chỉ tên, UID ở lại máy chủ.
- Plugin ghi sổ sự kiện `<HERMES_HOME>/zalo/ai-events.jsonl` (giữ 90 ngày); số liệu bắt đầu từ khi cài bản này.

## [2.45.0] — 2026-10-15

### Đổi — bỏ trang quét QR cũ ở cổng 3872

- Đăng nhập Zalo (quét QR) chỉ còn ở dashboard, mục **Tài khoản Zalo**. Mở nhầm `http://…:3872` sẽ được chuyển thẳng tới trang đó (ưu tiên `ZALO_DASHBOARD_URL`, không có thì cùng máy, cổng 3880).
- Bỏ trang `public/index.html` và hai API riêng của nó (`/api/qr/start`, `/api/logout`). Cổng 3872 vẫn chạy cho dashboard gọi vào (`/control`, `/api/status`, `/api/health`); cổng 3873 vẫn là đường nối trợ lý ↔ Zalo.
- Lời nhắn cuối bộ cài và README hướng dẫn quét QR ở dashboard.

## [2.44.1] — 2026-10-15

### Thêm

- Thẻ **lời mời kết bạn ở trang Tổng quan** cũng có ô "Xếp người được đồng ý vào" như trang Liên hệ (dùng chung lựa chọn đã nhớ): bấm Đồng ý là xếp luôn vào thư mục.
- Ô chọn thư mục gọn lại, không kéo dài hết chiều ngang.

## [2.44.0] — 2026-10-15

### Thêm — xếp người vào thư mục ngay ở trang Liên hệ

- **Đồng ý kết bạn và xếp luôn vào thư mục**: ô "Xếp người được đồng ý vào" trên thẻ Lời mời kết bạn (nhớ lựa chọn lần trước). Áp cho cả nút Đồng ý từng người lẫn "Đồng ý đã chọn" — người đó nhắn riêng với bot và dùng đúng quyền của thư mục, không phải vào Phân quyền Bot nữa.
- **Chuyển 1 hoặc nhiều người vào thư mục** từ danh sách Liên hệ (bạn bè cũ cũng được): tích chọn → "Chuyển vào" → chọn thư mục. Mỗi người hiện nhãn thư mục đang thuộc.
- API mới thêm người vào thư mục (không ghi đè cả danh sách); người đang ở thư mục khác được chuyển sang.

## [2.43.3] — 2026-10-15

### Sửa

- **Windows + Hermes mới: cập nhật bot tự quay về bản cũ vì trợ lý không chạy lại** — gateway cũ vừa tắt chưa kịp nhả khoá "mỗi máy một gateway", gateway mới bị Hermes từ chối (mã 75) và không ai chạy lại. Nay gặp mã 75 thì đợi 5 giây rồi chạy lại (tối đa 10 lần).

## [2.43.2] — 2026-10-15

### Sửa

- **Sao lưu cài đặt có thể tự nén chính nó, phình tới hàng chục GB và làm cập nhật bot treo**: thư mục chứa bản sao lưu nằm trong vùng được sao lưu (`zalo/`), tệp `.partial` đang ghi bị đưa vào danh sách nén. Nay bản sao lưu không bao giờ chứa chính nó, các bản cũ, mã tải về khi cập nhật (`update-tmp/`) hay tệp chờ gửi (`outbox/`) — bản sao lưu cũng nhẹ đi nhiều.

## [2.43.1] — 2026-10-15

### Sửa

- **Câu trả lời của bot hiện hai lần trong Phiên chat** (một bản thường, một bản còn mã màu `[green]…[/green]`): mỗi lần khởi động, bộ nhập lịch sử Hermes cũ chép lại cả những câu trả lời sidecar đã tự ghi. Nay bộ nhập bỏ qua tin đã có bản sidecar ghi (cùng hội thoại, cùng chiều gửi, lệch dưới 3 phút) và dọn các bản trùng đã lỡ nhập; tin Hermes không có bản sidecar (vd. lúc sidecar không chạy) vẫn được giữ.

## [2.43.0] — 2026-10-15

### Thêm — Phiên chat kiểu Zalo (bước 3)

- **Ghim hội thoại** từ bảng Thông tin (nút Ghim hội thoại / Bỏ ghim) — ghim thật trên Zalo của bot; hội thoại đã ghim nằm đầu danh sách kèm biểu tượng ghim, như Zalo. Ghi Nhật ký kèm tên người làm.
- **Nhắc hẹn** của hội thoại trong bảng Thông tin (nhóm: thêm dòng Nhắc hẹn vào Bảng tin; nhắn riêng: mục Nhắc hẹn) — giờ nhắc, lặp lại hay không, bot tạo hay không.

## [2.42.1] — 2026-10-15

### Đổi

- Bảng tin nhóm gọn như Zalo: ba dòng Tin ghim · Ghi chú · Bình chọn kèm số lượng, bấm dòng nào mở danh sách dòng đó — không còn đẩy Ảnh/Video xuống quá sâu.
- Ảnh đại diện bị bộ tải ảnh từ chối lúc bận thì tự thử lại vài lần thay vì giữ chữ cái đầu.

## [2.42.0] — 2026-10-14

### Thêm — Phiên chat kiểu Zalo (bước 2)

- **Ảnh đại diện thật** của nhóm và người (danh sách hội thoại, đầu khung chat, từng cụm tin, bảng Thông tin) — lấy từ Zalo, đệm 6 giờ, tải qua bộ lọc ảnh của dashboard; chưa tải được thì vẫn hiện chữ cái đầu. UID không ra trình duyệt.
- **Số thành viên** và mô tả nhóm ở đầu khung chat và bảng Thông tin.
- **Thanh tin ghim** trên đầu khung chat như Zalo: tin ghim mới nhất, nút "+N ghim" mở danh sách, bấm là nhảy tới tin (nếu có trong lịch sử của bot).
- **Bảng tin nhóm** trong bảng Thông tin: tin ghim, ghi chú, bình chọn (kèm số phiếu từng lựa chọn) — chỉ xem.

## [2.41.0] — 2026-10-14

### Đổi — Phiên chat bố cục giống Zalo (bước 1)

- **Danh sách hội thoại** có ảnh đại diện (chữ cái đầu, màu cố định theo tên), tên, giờ, dòng xem trước.
- **Đầu khung chat** kiểu Zalo: ảnh, tên, dòng "Nhóm · số tin…", nút Tìm tin nhắn · Phân quyền · Thông tin hội thoại.
- **Tin nhắn** gộp theo người gửi (ảnh đại diện và tên chỉ ở tin đầu cụm), tên và giờ nằm trong bong bóng, dải ngăn cách "Hôm nay", "Hôm qua"…; tin của bot nền nhạt màu thương hiệu.
- **Ô soạn**: hàng nút công cụ phía trên (Gửi ảnh, Đính kèm tệp, @ Nhắc tên), ô "Nhập @, tin nhắn tới …" và nút Gửi cùng một hàng.
- **Bảng Thông tin hội thoại** bên phải (màn từ 1400px mở sẵn, nhớ lựa chọn ẩn/hiện): nút Phân quyền, Tìm tin nhắn, Ảnh/tệp/link; mục Ảnh/Video, File, Link gần đây, có "Xem tất cả". Đóng Phân quyền / Tìm / Ảnh-tệp-link là về lại bảng Thông tin.

### Sửa

- Test kho tri thức không còn phụ thuộc tốc độ máy (giới hạn 8 giây chỉ áp ở test riêng).

## [2.40.2] — 2026-10-14

### Sửa

- Bảng "Khách dùng bot" bỏ các lượt dựng lại từ lịch sử cũ chỉ có tên mà không tra ra được UID — tên nào hiện trên bảng cũng khớp một người có thật đã nhắn bot.

## [2.40.1] — 2026-10-14

### Sửa

- **Bảng "Khách dùng bot" hiện người không có thật** (vd. "Lan" trong một nhóm không ai tên Lan): test Python chạy trên máy cài bot ghi người giả vào sổ lượt dùng của bot thật. Nay test luôn chạy trong thư mục Hermes tạm, không đụng vào bot; bảng chỉ tính UID có thật trong lịch sử tin nhắn của bot, tên luôn lấy theo UID.

## [2.40.0] — 2026-10-14

### Đổi — dashboard dùng hết bề ngang màn hình PC

- Bỏ giới hạn 1180px: trên màn hình rộng mọi trang dàn hết chiều ngang thay vì dồn vào một cột bên trái.
- **Tổng quan** trên màn từ 1500px chia 3 cột: Hội thoại hôm nay · Lịch hẹn, AI hôm nay, Lối tắt · Khách dùng bot.
- **Cấu hình** trên màn từ 1400px chia các nhóm cài đặt thành 2 cột, ô nhập không còn kéo dài hết màn hình.
- Điện thoại và laptop nhỏ giữ nguyên bố cục cũ.

## [2.39.2] — 2026-10-14

### Sửa

- **Trang Kho tri thức quay mãi "Đang tải…"** khi kho nằm trên ổ mạng (Google Drive…): dashboard duyệt tới 100.000 tệp qua mạng, mất vài phút. Nay lượt duyệt dừng sau 8 giây, hiện phần đã thấy và ghi rõ chỉ đếm một phần.

## [2.39.1] — 2026-10-14

### Sửa

- **Bot Zalo không chạy sau khi nâng cấp trên Hermes mới** ("Failed to load plugin '2anh-zalo-platform': No module named 'yaml'"): môi trường Python do Hermes quản lý không có sẵn `pyyaml`/`psutil`. Plugin nay khai báo đủ hai thư viện này trong `python_dependencies`; thêm test quét mọi thư viện ngoài plugin dùng để không thiếu khai báo nữa.

## [2.39.0] — 2026-10-14

### Thêm — chọn model ngay trong chat bằng lời thường

- Chủ nhân gõ **"model list"**, **"danh sách model"**, **"ds model"**, **"xem model"** (có thể kèm từ lọc, vd. "list model claude") để xem danh sách model — không cần nhớ lệnh `/model`.
- Danh sách nay **đánh số**; gõ **"model 3"** / **"chọn model 3"** / **"đổi model 3"** (hoặc `/model 3`) để đổi sang model số 3, **"model mặc định"** để về mặc định.
- Chỉ chủ nhân dùng được; người khác gõ các câu này vẫn được trợ lý trả lời như tin nhắn thường.

### Sửa

- Test Python chạy được trên Hermes mới (môi trường Python do Hermes quản lý, danh sách nền tảng dạng mới).

## [2.38.0] — 2026-10-14

### Đổi — chạy được trên Hermes mới có bộ quản lý gói (`hermes pm`)

- **Thư viện plugin do Hermes tự cài và giữ:** Hermes mới chạy bằng môi trường Python riêng (ghi trong `<HERMES_HOME>/installs/*/facts.json`), không dùng `.venv` trong mã Hermes nữa — các thư viện plugin Zalo cần (Word/Excel/PowerPoint/PDF, xử lý PDF, tải video, ảnh JPEG XL…) bị thiếu sau khi cập nhật Hermes. Nay plugin khai báo `python_dependencies`; trình cài và nút "Cập nhật Hermes" của dashboard chạy `hermes pm install` để Hermes cài vào môi trường của nó và giữ qua các lần dựng lại. Hermes cũ vẫn cài vào `.venv` như trước.
- Trình cài, mục Kiểm tra và các trang quản trị Hermes của dashboard (Skill…) dò đúng Python mà Hermes đang dùng — trang Skill báo lỗi trên Hermes mới đã sửa.
- **Câu báo bận tiếng Anh của gateway** ("⚡ Interrupting current task…", "⏳ Queued for the next turn…") không còn lọt vào Zalo — lọc ngay trong plugin, thay cho việc sửa lõi Hermes (sửa lõi bị `hermes update` cất vào stash).

## [2.37.0] — 2026-10-14

### Đổi — tương thích Hermes mới (và vẫn chạy với Hermes cũ)

- **Plugin Zalo cài vào thư mục plugin của người dùng** (`<HERMES_HOME>/plugins/platforms/zalo`, `/zalo_tools`, `/zalo_memory`) thay vì nằm trong mã nguồn Hermes. Hermes mới cất mọi tệp lạ trong mã nguồn vào `git stash` khi `hermes update` và nhiều chế độ (lệnh /update trong chat, app Desktop, chế độ discard) không trả lại — plugin Zalo biến mất, bot mất kết nối. Thư mục người dùng nằm ngoài git nên không bị đụng. Cả Hermes cũ lẫn mới đều nạp plugin từ đây.
- **Tự chuyển chỗ cho bản đã cài:** cập nhật 2anh-zalo-bot là chép plugin sang chỗ mới rồi gỡ bản cũ trong mã Hermes (chỉ gỡ khi git xác nhận đó không phải tệp của Hermes); bản cũ đã bị cất mất thì cài lại luôn.
- **Trí nhớ dài hạn (zalo_memory) không còn phụ thuộc OpenViking trong lõi Hermes** — Hermes mới đã gỡ module này; plugin mang theo bản riêng (từ hermes-agent, giấy phép MIT). Luồng nền dùng `spawn_context_thread` khi Hermes có.
- Plugin nền tảng đổi tên manifest thành `2anh-zalo-platform` (tránh trùng plugin Zalo bên khác trong catalog Hermes); khoá cấu hình `platforms/zalo` giữ nguyên.
- Doctor cảnh báo khi còn bản plugin cũ trong mã Hermes và khi Hermes bật `plugins.isolation: host` (chế độ này không chạy được plugin nền tảng).

## [2.36.0] — 2026-10-14

### Thêm

- **Kho tri thức › Tài liệu tự tạo có thư mục:** tạo thư mục có **tên và màu** (đổi tên, đổi màu, xoá — tài liệu bên trong về "Chưa xếp"), lọc theo thư mục (Tất cả · từng thư mục · Chưa xếp), chọn thư mục trong cửa sổ chi tiết, **chuyển nhiều tài liệu vào thư mục** ở chế độ chọn nhiều; tài liệu mới tải lên/viết mới vào thẳng thư mục đang xem. Thư mục là nhãn quản lý trên dashboard — tệp và cách bot đọc kho giữ nguyên.

### Sửa

- **Thanh trạng thái vẫn báo "Có bản mới" sau khi đã cập nhật:** trang hỏi lại khi quay lại tab và mỗi 2 phút lúc đang báo; máy chủ đã lên bản mới hơn trang đang mở thì đổi thành nút **"Đã cập nhật lên vX — tải lại trang"**.

## [2.35.0] — 2026-10-13

### Thêm — chọn và sửa hàng loạt (tiếp)

- **Trí nhớ trợ lý:** "Chọn nhiều" → **xoá N mục** hoặc **gắn cùng một loại thẻ** (một lần ghi, có kiểm trùng thay đổi; chỉ tác động mục đang hiện theo bộ lọc).
- **Trí nhớ tự học:** chọn nhiều mục → xoá.
- **Lịch hẹn:** chọn nhiều việc hẹn giờ → **tạm dừng / chạy lại / xoá**; chọn nhiều lời nhắc → xoá.
- **Kho tri thức:** chọn nhiều tài liệu → xoá.
- **Sổ người quen:** chọn nhiều hồ sơ → xoá.
- **Công cụ:** "Bật tất cả / Tắt tất cả" theo nhóm và theo kết quả tìm.
- **MCP:** nút "Bật hết công cụ" cho kết nối đang tắt bớt công cụ. **Skill:** chọn nhiều → bật/tắt.
- Việc nào làm lần lượt (trí nhớ tự học, lịch hẹn, lời nhắc, skill) thì báo lại mục nào lỗi.

## [2.34.0] — 2026-10-13

### Thêm — chọn và sửa hàng loạt

- **Phân quyền › danh sách nhóm:** nút **"Chọn nhiều"** — tích nhiều nhóm (theo bộ lọc tên/thư mục, có "Chọn tất cả"), rồi **"Chỉnh N nhóm"**: mỗi công tắc chọn Giữ nguyên / Bật / Tắt, chỉ áp phần đã đổi, phần còn lại giữ của từng nhóm.
- **Nhắn riêng › Danh sách người:** tích nhiều người → **đặt tính năng giống nhau**, **về theo cài đặt chung**, hoặc **bỏ khỏi danh sách** (hoàn tác được).
- **Hạn mức xưởng:** tích nhiều người → **đặt cùng số lượt** (kèm số ảnh/video AI nếu nhập) hoặc **bỏ hạn mức riêng**.
- **Liên hệ › lời mời kết bạn:** tích chọn hoặc chọn tất cả → **Đồng ý / Từ chối đã chọn**, chạy lần lượt có báo tiến độ và báo lại lời mời nào lỗi.
- **Chào thành viên mới:** tích nhiều nhóm → **đặt lời chào chung** (bật/tắt, nội dung, gom người, thời gian chờ) cho tất cả.

## [2.33.0] — 2026-10-13

### Thêm

- **Tổng quan › Khách dùng bot:** số lượt bot thực sự nhận xử lý cho người không phải chủ nhân — **trong nhóm** và **nhắn riêng**, số người khác nhau — theo **Hôm nay / 7 ngày / 30 ngày**; **bảng xếp hạng 10 người dùng nhiều nhất** trong nhóm (kèm nhóm họ dùng nhiều nhất) và khi nhắn riêng, bấm vào là mở cuộc trò chuyện. Plugin ghi sổ mỗi lượt (`zalo/bot-uses.jsonl`, giữ 40 ngày); 30 ngày trước khi cập nhật được dựng lại một lần từ lịch sử trợ lý (nhắn riêng chính xác, trong nhóm ghép tên với lịch sử tin nên có thể lệch vài lượt).

### Đổi

- **Người trong thư mục:** thay các thẻ tên bằng danh sách cuộn được, có ô lọc, ô tích, "Chọn tất cả" và nút **bỏ khỏi thư mục hàng loạt**.

## [2.32.1] — 2026-10-13

### Sửa

- **Dashboard không chạy trên máy Windows sau khi cập nhật:** Windows Defender nhận nhầm tệp mẫu tính cách (`soul-presets.js`, toàn đoạn văn mẫu) là mã độc "ObfusScript" và xoá mất, làm dashboard không khởi động được. Dữ liệu mẫu chuyển sang tệp dữ liệu `dashboard/lib/soul-presets.json` (Defender không gắn cờ), phần ghép SOUL tách thành `soul-compose.js`; trang Tính cách AI nhận nội dung mẫu qua API. Kết quả ghép SOUL giữ nguyên từng ký tự.

## [2.32.0] — 2026-10-13

### Thêm

- **Vẽ ảnh AI, tạo video AI trong Phân quyền:** hộp Xưởng tạo sản phẩm có thêm hai nút **"Vẽ ảnh AI"** và **"Tạo video AI"** (mặc định tắt vì tốn tiền), bật được theo mặc định, thư mục, từng nhóm và nhắn riêng. Mỗi người có **hạn mức số ảnh và số video mỗi ngày** (mặc định 5 ảnh, 1 video) — chỉnh ở Hạn mức xưởng, trong hộp Xưởng của nhóm/thư mục, và riêng từng người. Vẽ hỏng thì trả lại lượt. Người trong nhóm nhờ bot vẽ thì ảnh gửi ngay vào nhóm; video chạy nền rồi tự gửi. Ảnh mẫu chỉ nhận link https hoặc ảnh vừa gửi trong cuộc trò chuyện. Chủ nhân không giới hạn.
- **Báo về tin riêng khi có người tag chủ nhân trong nhóm:** "🔔 Tên (UID …) nhắc bạn trong nhóm «…» lúc 21:05" kèm nội dung tin. Không báo khi chủ nhân hay bot tự gửi, không tính @All, mỗi tin một lần, tối đa 30 thông báo/10 phút. Bật/tắt ở **Cấu hình › Trả lời** — có hiệu lực ngay; nhiều bot cùng ở một nhóm thì chỉ bật ở một bot.
- **Chọn nhiều cùng lúc:** thêm người vào thư mục, vào danh sách nhắn riêng, vào hạn mức xưởng giờ là danh sách có ô tích + ô lọc + **"Chọn tất cả (đang lọc)"**; danh sách nhóm của thư mục cũng có nút chọn/bỏ chọn tất cả theo bộ lọc.

## [2.31.0] — 2026-10-13

### Đổi

- **Tạo video chạy nền trên Zalo:** nhờ bot tạo video thì bot gửi yêu cầu cho Stali rồi **trả lời ngay** ("đang tạo, xong em gửi vào đây") — không còn treo cuộc trò chuyện. Video xong (thường 2–20 phút, chờ tối đa 1 giờ) bot **tự gửi vào đúng nhóm/người đã nhờ**; lỗi thì nhắn lý do vào đó. Lỗi ngay lúc gửi yêu cầu (khoá sai, hết số dư) vẫn báo tức thì. Tối đa 3 video chờ cùng lúc.

## [2.30.3] — 2026-10-13

### Sửa

- **Tạo video Stali vẫn báo lỗi 400:** độ dài video gửi dạng chuỗi (`"5"`) theo chuẩn OpenAI Videos — Stali từ chối độ dài dạng số khi có kích thước khung hình.

## [2.30.2] — 2026-10-13

### Sửa

- **Tạo video Stali báo lỗi 400 "Yêu cầu chưa phù hợp với model":** khung hình giờ gửi theo kích thước (`720x1280` dọc, `1280x720` ngang…) đúng cách Stali nhận; Veo/Omni không có khung vuông thì tự dùng khung dọc/ngang gần nhất.

## [2.30.1] — 2026-10-13

### Sửa

- **Tạo ảnh & video:** nguồn ChatGPT hiện ra ngay khi máy chủ đã đăng nhập Codex (trước đây phải đợi lần vẽ ảnh đầu tiên mới biết).

## [2.30.0] — 2026-10-13

### Thêm

- **Tab "Tạo ảnh & video"** ở Khoá API & Model:
  - **Một khoá Stali cho cả ảnh và video:** dán khoá là bot tạo ảnh, sửa ảnh theo ảnh mẫu và tạo video được ngay. Chưa có khoá thì có link đăng ký Stali.
  - **Nguồn vẽ ảnh xếp ưu tiên:** Stali, 9router, ChatGPT (chỉ hiện ở máy đã đăng nhập Codex). Mỗi nguồn bật/tắt được, đổi model (gợi ý từ danh sách model của nguồn), **Thử** (kiểm khoá + model, không tốn tiền), **Vẽ thử** (vẽ thật một ảnh, xem ngay), ↑↓ để đổi ưu tiên. Nguồn đang dùng lỗi (khoá sai, hết tiền, quá tải…) thì bot tự sang nguồn bật kế tiếp và cho biết đã dùng nguồn dự phòng. Áp dụng chung cho ảnh khi chat trên Zalo và ảnh minh hoạ của 2Anh Studio.
  - **Tạo video qua Stali:** bật/tắt, chọn model (Seedance 2.0 Fast, Seedance 2.5, Veo 3.1, Omni Flash — kèm giá), độ dài mặc định, nút Thử. Chủ nhân nhờ bot tạo video từ mô tả, hoặc lấy ảnh gửi kèm làm khung hình đầu.
- Dòng khoá Stali ở tab Khoá API có link đăng ký khi chưa có khoá.

### Đổi

- Nguồn vẽ ảnh Stali của bản 2.29.0 được thay bằng bộ điều phối nhiều nguồn ở trên; khoá Stali đã lưu vẫn dùng tiếp.

## [2.29.0] — 2026-10-13

### Thêm

- **Tạo ảnh bằng Stali API:** vào **Khoá API & Model › Khoá API**, dán khoá Stali (`sk-stali-...`) ở dòng **"Tạo ảnh — Stali"** là bot vẽ ảnh bằng GPT Image 2 qua Stali (1.000đ/ảnh): tạo ảnh từ mô tả, và sửa ảnh theo tối đa 4 ảnh tham chiếu. Có nút **Kiểm tra** khoá (không tốn tiền), khoá dự phòng tự đổi khi hết số dư. Gỡ khoá thì bot trả về nguồn vẽ ảnh trước đó. Lỗi báo rõ: khoá sai, hết số dư ví, giới hạn lượt. Khởi động lại trợ lý sau khi đặt khoá lần đầu.

## [2.28.1] — 2026-10-13

### Sửa

- **Phiên chat — đầu khung tin bị vỡ:** tên hội thoại bị ép thành một cột chữ dọc khi khung tin hẹp. Giờ đầu khung tin chia hai hàng: tên (kèm nhãn "Nhóm") một hàng riêng, dài thì cắt "…" và rê chuột xem đủ; hàng dưới là số tin/phiên AI bên trái, nút Tìm · Ảnh/Video · Quyền bên phải. Khung hẹp thì nút tự gọn thành biểu tượng.

## [2.28.0] — 2026-10-13

### Đổi

- **Trang Tổng quan thiết kế lại** quanh những việc chủ bot hay xem và hay làm:
  - **Dải tình trạng gọn:** Zalo · Trợ lý · hôm nay N hội thoại, M tin · CPU, RAM, ổ đĩa.
  - **Cần chú ý**, chỉ hiện khi có việc, mỗi dòng có chỗ xử lý: Zalo mất kết nối; trợ lý không phản hồi (nút khởi động lại); lỗi trong 24 giờ; **lời mời kết bạn đang chờ** (bấm Đồng ý/Từ chối ngay tại chỗ); máy chủ tải cao; bộ nhớ trợ lý đầy từ 90%; có bản cập nhật. Không có gì thì hiện "Mọi thứ ổn".
  - **Hội thoại hôm nay:** 8 nhóm hoặc người có tin mới nhất, số tin hôm nay, nhãn thư mục màu. Bấm vào là mở thẳng hội thoại đó ở Phiên chat.
  - **Lịch hẹn sắp chạy** trong 2 ngày tới · **AI hôm nay** (lượt gọi, 7 ngày qua, chữ vào/ra) · **Lối tắt** (Nhắn tin, Phân quyền, Trí nhớ, Tính cách AI, Lịch hẹn, Cấu hình).
  - Biểu đồ CPU và biểu đồ tin theo giờ chuyển hẳn sang trang Sức khoẻ máy chủ.

## [2.27.1] — 2026-10-13

### Sửa

- Menu "Agent" đổi tên thành **"Tính cách AI"**: chỗ chọn tính cách (SOUL) và mức suy nghĩ của bot giờ dễ tìm.
- Tổng quan: ô "Lượt gọi AI" dẫn tới Sức khoẻ máy chủ › Dùng AI theo ngày. Trước đây nó mở trang Khoá API & Model, và trang này nhớ tab xem lần trước nên hay nhảy vào "API miễn phí".

## [2.27.0] — 2026-10-13

### Thêm

- **2 mẫu tính cách nghiên cứu khoa học** (nhóm Giáo dục), viết sau khi đối chiếu Thông tư 84/2026/TT-BGDĐT (quy chế KHKT mới), quy tắc ISEF 2026-2027 và hướng dẫn liêm chính, dùng AI:
  - **NCKH – KHKT học sinh:** gợi mở chọn vấn đề; dạy quy trình (câu hỏi, giả thuyết, biến, đối chứng, khoa học khác kỹ thuật); tra tài liệu có DOI đã kiểm chứng; giải thích thống kê; đóng vai giám khảo hỏi xoáy; nhắc nhật ký, dữ liệu gốc, khai báo AI. Bắt buộc **không viết hộ** kế hoạch, báo cáo, tóm tắt, poster; không tạo số liệu, không bịa tài liệu; từ chối thí nghiệm nguy hiểm khi chưa được duyệt.
  - **Nghiên cứu khoa học – giáo viên, sinh viên, học viên:** tổng quan tài liệu, phương pháp, phân tích số liệu, phản biện bản thảo, trích dẫn APA 7; không viết thay, không nhận là tác giả.

## [2.26.0] — 2026-10-13

### Thêm

- **Mẫu tính cách tiếng Việt cho bot** (Agent › Tính cách): 6 nhóm, 15 vai trò.
  - Giáo dục: Giáo viên – tổ chuyên môn; Lớp học – GVCN; Trợ giảng học sinh; Trung tâm đào tạo.
  - Đoàn thể, tổ chức: Đoàn – Hội – Đội; Hành chính – văn phòng; CLB – cộng đồng.
  - Kinh doanh, bán hàng: Shop bán lẻ – online; Chăm sóc khách hàng; Tư vấn dịch vụ.
  - Y tế: Phòng khám – nhà thuốc.
  - Dịch vụ địa phương: Nhà hàng – quán – spa – homestay; Bất động sản.
  - Cá nhân: Trợ lý cá nhân – gia đình; Nhóm bạn bè – giải trí.
- **Chọn được nhiều vai trò** (tối đa 8). Bot nhìn nhóm và người đang trò chuyện để dùng đúng vai trò; giới hạn an toàn của mọi vai trò đã chọn luôn áp dụng. Mỗi mẫu theo khung: là ai · tính cách · làm được · cách trả lời · không làm · an toàn. Ngành dễ gây hậu quả có giới hạn bắt buộc (phòng khám: không chẩn đoán, không kê đơn; bất động sản: không cam kết lợi nhuận; trợ giảng: không làm hộ bài).
- **Phần riêng của bot viết bằng tiếng Việt** (tên, tự giới thiệu, chủ nhân, cách gọi), ghép với các vai trò thành SOUL.md. Có xem trước SOUL sẽ áp dụng; bản cũ vẫn vào lịch sử. Sửa tay toàn bộ SOUL chuyển vào mục "Nâng cao".

### Sửa

- Trang Agent: dòng "Khoá API &amp;amp; Model" hiện đúng thành "Khoá API & Model".

## [2.25.0] — 2026-10-12

### Thêm

- **Tự tra cứu trước khi trả lời câu hỏi cần thông tin mới** (tin tức, giá cả, quy định, nghị định, phác đồ, chỉ đạo, kết quả, tuyển sinh, "mới nhất", "hiện nay", "hôm nay"…).
  - Plugin tự tra web **trước**, rồi đính tối đa 5 kết quả (nguồn, link, đoạn trích, giờ tra) vào câu hỏi gửi cho bot, kèm luật: dựa vào nguồn chứ không dựa vào trí nhớ mô hình, đối chiếu từ 2 nguồn, ghi nguồn ở cuối, số liệu có ngày khác hôm nay thì ghi rõ "cập nhật ngày …".
  - Lý do: chỉ dặn "hãy tra trước" là chưa đủ — đo trên dữ liệu thật, 4/6 câu "mới nhất" ở một bot được trả lời bằng kiến thức cũ của mô hình.
  - Thời tiết và tỉ giá thì bắt buộc dùng công cụ riêng, và ghi đúng ngày của số liệu. Trước đây bot từng gọi tỉ giá ngày 11/10 là "hôm nay" vào ngày 12/10.
  - Bật/tắt ở Cấu hình › Phong cách trả lời › Tự tra cứu trước khi trả lời (mặc định bật), hoặc dặn bot qua `zalo_reply_style`.

## [2.24.1] — 2026-10-12

### Sửa

- Số cạnh menu "Phiên chat" hiện đúng số hội thoại có tin hôm nay. Ở bản 2.24.0, máy chủ chưa gửi số này nên menu vẫn hiện số tin.

## [2.24.0] — 2026-10-12

### Thêm

- **Số liệu từng hội thoại ở Phiên chat:** mỗi hội thoại có ô số tin hôm nay. Mở hội thoại thì đầu khung tin hiện tổng số tin, số tin hôm nay, số phiên AI trợ lý đã mở với nhóm/người đó, và phiên hiện tại bắt đầu từ ngày nào, bao nhiêu lượt.

### Đổi

- Số cạnh menu "Phiên chat" giờ là **số hội thoại có tin hôm nay**, khớp với danh sách bên trong. Trước đây là tổng số tin hôm nay, nên trông như lệch. Rê chuột vào để xem "N hội thoại có tin hôm nay · M tin".

## [2.23.0] — 2026-10-12

### Thêm

- **Thư mục có màu:** chọn 1 trong 9 màu ở Phân quyền Bot › Thư mục › "Tên, màu và xoá thư mục". Thư mục mới tự nhận một màu chưa dùng.
- **Phiên chat lọc được theo thư mục:** hàng nút "Tất cả · từng thư mục (có số hội thoại) · Chưa xếp". Hội thoại nhóm hoặc nhắn riêng thuộc thư mục nào thì mang nhãn màu của thư mục đó.
- **Phân quyền Bot:** thư mục có chấm màu; mỗi nhóm mang nhãn màu thư mục; danh sách nhóm lọc được theo thư mục.

## [2.22.0] — 2026-10-12

### Thêm

- **Thư mục chứa được cả người, không chỉ nhóm** (Phân quyền Bot › Thư mục › Người trong thư mục): chọn nhanh người đã nhắn với bot hoặc nhập UID.
  - Người trong thư mục **được nhắn riêng với bot** (khi đang để "Chủ nhân và những người trong danh sách").
  - Khi nhắn riêng, họ dùng **đúng các tính năng và xưởng của thư mục**, kể cả hạn mức xưởng. Các nút chỉ dành cho nhóm (bật bot, chỉ trả lời khi tag) không áp cho người.
  - Người chỉnh riêng ở Nhắn riêng thì phần riêng thắng. Mỗi người thuộc một thư mục.
- Trang Nhắn riêng hiện "Theo thư mục X · …" cho người trong thư mục, kèm khối "Được nhắn riêng qua thư mục" để nhìn một chỗ thấy hết ai được nhắn. Bảng Quyền trong Phiên chat cũng báo người đó đang theo thư mục nào.
- Nhãn thư mục ghi cả số người, vd. "3 nhóm · 5 người".

## [2.21.3] — 2026-10-12

### Sửa

- **Phân quyền Bot › Nhắn riêng:** người không chỉnh riêng giờ hiện "Theo chung nhắn riêng · 9/9 · xưởng 0/4" thay vì "Theo cài đặt chung". Trước đây dễ hiểu nhầm là theo cài đặt của nhóm. Khối "Tính năng chung" đổi tên thành "Tính năng chung khi nhắn riêng", và câu gợi ý trong bảng Quyền ở Phiên chat cũng nói rõ.

## [2.21.2] — 2026-10-12

### Sửa

- **Tin báo qua Zalo ghi "Tên đầy đủ (UID …)"** thay vì chỉ UID: báo có người lạ xin kết bạn (tên lấy từ hồ sơ Zalo, gọn một dòng), báo người được mời đồng ý hoặc từ chối kết bạn. Câu gợi ý cũng gọi theo tên: "đồng ý kết bạn với <tên>".
- Quy tắc cố định mới: khi bot tự báo cho chủ nhân về một người thì ghi tên đầy đủ kèm UID; với người khác thì chỉ gọi tên, không đưa UID ra.

## [2.21.1] — 2026-10-12

### Sửa

- Sắp xếp bộ nhớ bằng AI: mục nhiều dòng (vd. quy ước soạn thông báo có gạch đầu dòng) giữ nguyên xuống dòng, không bị dồn thành một dòng.
- Bộ nhớ gần đầy thì đề xuất "Sắp xếp lại bằng AI" chuyển sang chỉ gắn thẻ, chưa tách, và báo rõ lý do. Trước đây đề xuất bị chặn vì vượt dung lượng.

## [2.21.0] — 2026-10-12

### Thêm

- **Thẻ phân loại cho bộ nhớ trợ lý** (Trí nhớ › Bộ nhớ của trợ lý). Mỗi mục là một ý và có nhãn loại màu ("Về chủ nhân", "Dịch vụ & giá", "Link & kênh"…).
  - Có hàng nút lọc theo loại.
  - Thẻ nằm ngay đầu mục (`[Dịch vụ & giá] …`) nên Hermes đọc bình thường, và bot hiểu ngữ cảnh tốt hơn.
- **Loại thẻ tuỳ biến:** có sẵn 7 loại; chủ bot thêm, đổi tên, đổi màu, xoá được (nút "Loại thẻ"). Đổi tên thì mọi mục mang loại đó đổi theo; xoá loại thì mục chuyển về "Khác".
- **Thêm hoặc sửa có ô chọn loại.** Chọn "Tự phân loại" thì AI của bot tách điều vừa dặn thành nhiều thẻ một ý và gắn loại.
- **Bot tự ghi nhớ thì tự tách và gắn thẻ ngay.** Plugin bắt lúc bot dùng công cụ `memory`, nhờ AI tách mục gộp nhiều ý rồi ghi lại.
  - Ghi dưới khoá tệp của Hermes và đọc lại tệp trước khi ghi.
  - Mục mới vẫn qua bộ quét chèn lệnh.
  - Bộ nhớ gần đầy thì chỉ gắn thẻ, không tách.
  - Tắt bằng `ZALO_MEMORY_AUTOTAG=off`.
- **"Sắp xếp lại bằng AI":** AI đề xuất tách và gắn thẻ cho cả tệp. Chủ bot xem bản trước–sau rồi bấm Áp dụng mới ghi; bộ nhớ đổi trong lúc chờ thì không ghi đè.
- **Lịch sử tự sắp xếp, kèm Hoàn tác** cho từng lần bot tự tách hoặc chủ bot áp dụng.
- Trần 40 lần sắp xếp bằng AI mỗi ngày.

## [2.20.4] — 2026-10-12

### Sửa

Đã rà toàn bộ trang và tab của dashboard bằng trình duyệt thật: không còn UID hay ID nhóm nào hiện ra giao diện.

- **Người dùng:** cột "UID Zalo" thành "Zalo", hiện "Đã liên kết" hoặc "Chưa liên kết".
- **Nhật ký › Chi tiết kỹ thuật:** bỏ `actorUid` và `threadId` (người và nơi đã hiện bằng tên).
- **Trí nhớ tự học:** bỏ dòng tóm tắt giả "viking://user/zalo-g-…/memories/… [Directory abstract is not ready]" của các thư mục chưa sinh tóm tắt.

## [2.20.3] — 2026-10-12

### Sửa

- **Giao diện chỉ hiện tên, không hiện UID.** Các danh sách Liên hệ, quyền nhắn riêng, hạn mức xưởng, Sức khoẻ, chủ nhân, hồ sơ tài khoản và các hộp xác nhận không còn hiện UID hay đuôi số. UID chỉ còn ở ô nhập khi bắt buộc phải gõ (thêm chủ nhân, thêm người theo UID).
- **Tên nhóm được lưu xuống đĩa** (`group-names.json` của dashboard). Sau khi cập nhật hoặc khởi động lại, dashboard vẫn hiện đúng tên nhóm ngay, kể cả lúc kết nối Zalo chưa lên; nhóm bot đã rời vẫn giữ tên cũ. Trước đây những lúc đó ô "Dùng ở" của sổ người quen, Phiên chat, Phân quyền… hiện "Nhóm …9611".
- Chưa biết tên thì hiện "Nhóm chưa rõ tên" / "Người chưa rõ tên" thay cho đuôi số.

## [2.20.2] — 2026-10-12

### Sửa

- Báo bộ nhớ vừa cập nhật: mục đã gỡ chỉ ghi phần đầu (khoảng 100 ký tự), không chép nguyên văn. Hermes lưu câu báo vào lịch sử ở mỗi lượt, nên trước đây cuộc trò chuyện dài bị phình to sau mỗi lần dọn bộ nhớ.

## [2.20.1] — 2026-10-12

### Sửa

- Báo bộ nhớ vừa cập nhật: mục bị gỡ khỏi trí nhớ giờ được ghi rõ là *đã gỡ khỏi trí nhớ — quy tắc chung vẫn áp dụng*. Trước đây câu "đừng dùng nữa" có thể khiến bot hiểu nhầm là bỏ luôn quy tắc, khi chủ bot dọn những mục quy tắc đã được chuyển thành quy tắc cố định.
- Quy tắc cố định mới: trả lời đúng một thứ tiếng, không chèn chữ Hán hay ký tự ngôn ngữ khác vào giữa câu.
- Cấu hình › Phong cách trả lời: chấm màu không còn bị méo.

## [2.20.0] — 2026-10-12

### Thêm

- **Cấu hình › Phong cách trả lời:** chỉnh cách bot nói chuyện bằng giao diện, không cần dặn vào trí nhớ. Lưu là có hiệu lực ngay ở mọi cuộc trò chuyện, kể cả cuộc đang diễn ra. Các mục chỉnh được:
  - Xưng hô: bot tự xưng gì, gọi chủ nhân là gì, gọi người khác là gì.
  - Giọng điệu, độ dài trả lời, mức dùng emoji.
  - Màu chữ: chọn màu được dùng (đỏ, xanh, cam, vàng) và mức tô màu.
  - Mẫu tên tệp: `Tên_YYYYMMDD-HHMMSS`, `Tên_YYYYMMDD` hoặc chỉ tên. Áp dụng cho tệp tạo bằng công cụ tạo tệp và tệp của xưởng 2Anh Studio.
  - Lời dặn thêm, tối đa 500 ký tự.
- **Bot tự phân loại khi chủ nhân dặn qua Zalo:** dặn về cách trả lời (vd. "trả lời ngắn thôi", "gọi anh là sếp") thì bot đổi cài đặt bằng công cụ mới `zalo_reply_style`, không ghi vào trí nhớ. Trí nhớ chỉ để thông tin (về chủ nhân, link, giá…).
- **Mỗi lượt bot biết giờ thật** ("Bây giờ: Thứ Hai, 12/10/2026 15:30"). Trước đây cuộc trò chuyện kéo dài nhiều ngày có thể dùng nhầm ngày lúc bắt đầu.

### Đổi

- **Quy tắc cố định đi theo plugin** (`hermes-plugin/zalo/style-guide.md`) và tự cập nhật mỗi bản phát hành. Trước đây trình cài chỉ chép vào `config.yaml` một lần, nên bot cài lâu vẫn dùng bản cũ. Có thêm các quy tắc mới:
  - Tra cứu trước khi khẳng định (web, học thuật, API dữ liệu, kho tài liệu, lịch sử chat). Việc quan trọng phải đối chiếu hai nguồn; không chắc thì nói không chắc.
  - Dùng giờ thật của máy.
  - Không gửi chuyện nội bộ (gọi công cụ, lỗi kỹ thuật) vào nhóm.
  - Việc rủi ro và việc quản trị chỉ làm khi có lệnh rõ.
- Trình cài gỡ các bản hướng dẫn cũ đã chép vào `platform_hints.zalo.append` và giữ nguyên phần khách tự viết (vd. giới thiệu bản thân bot). `doctor` báo nếu còn sót bản cũ.

## [2.19.3] — 2026-10-12

### Sửa

- **Tải video khi YouTube chặn máy chủ:** trước đây công cụ tải video sập với lỗi khó hiểu (`NoneType`), nên bot loay hoay tự thử bằng terminal rồi bỏ dở. Nay bot nhận được lời báo rõ là YouTube đang chặn máy chủ, để trả lời người dùng cho đàng hoàng.

## [2.19.2] — 2026-10-12

### Sửa

- Báo bộ nhớ vừa cập nhật (2.19.1): đọc đúng khối Hồ sơ chủ nhân khi nó là khối cuối lời nhắc. Trước đó dòng "Conversation started" phía sau dính vào mục cuối, khiến mục đó bị báo nhầm là vừa thêm và vừa xoá.

## [2.19.1] — 2026-10-12

### Sửa

- **Sửa bộ nhớ trợ lý (MEMORY/USER) giờ tới được cả cuộc trò chuyện đang diễn ra.** Bản 2.19.0 dựng lại agent khi bộ nhớ đổi, nhưng Hermes vẫn dùng lại nguyên văn lời nhắc hệ thống đã lưu của phiên, nên mục mới chỉ tới phiên mới. Nay mỗi lượt Zalo, plugin so bộ nhớ hiện tại với bộ nhớ đóng băng trong lời nhắc của phiên; nếu lệch thì đính phần chênh (mục mới thêm, mục đã xoá) vào tin của lượt đó qua hook `pre_llm_call`. Lời nhắc hệ thống giữ nguyên, nên bộ đệm prompt không vỡ. Mục mới bị bộ quét chèn lệnh của Hermes chặn thì không đính.
- Gỡ cơ chế dấu sửa bộ nhớ và dựng lại agent của 2.19.0, vì nó không có tác dụng.

## [2.19.0] — 2026-10-12

### Sửa
- **Bộ nhớ của trợ lý** (Trí nhớ › Hồ sơ chủ nhân, Ghi chú của trợ lý) **sửa xong là bot dùng ngay** ở tin nhắn kế tiếp, trong mọi cuộc trò chuyện. Trước đây Hermes chụp bộ nhớ một lần lúc tạo agent và giữ agent tới 1 giờ, nên một nhóm đang nói chuyện liên tục có thể dùng bản cũ mãi, tới khi khởi động lại trợ lý.

### Thêm
- **Sổ người quen: chọn "Dùng ở" cho từng mục** (và cho ghi chú). Có ba lựa chọn:
  - **Mọi nơi:** mọi nhóm và tin nhắn riêng. Đây là mặc định khi sửa hoặc thêm mục.
  - **Chỉ khi người này nhắn riêng.**
  - **Như cũ:** đúng những nhóm bot đã nghe người đó nói.

  Trước đây mục sửa trên dashboard chỉ được dùng khi người đó nhắn riêng. Thông tin riêng tư (tài sản, gia đình…) nên để "chỉ khi nhắn riêng".

## [2.18.1] — 2026-10-12

### Sửa
- Thư mục nhóm: ô đánh dấu ở danh sách chọn nhóm có cỡ bình thường và nằm thẳng hàng với tên nhóm. Trước đây ô bị phóng to và lệch giữa hàng. Dòng hướng dẫn phía trên danh sách không còn bị đường kẻ đè lên.

## [2.18.0] — 2026-10-12

### Thêm
**Thư mục nhóm** (Phân quyền Bot), giống thư mục chat của Telegram: gom các nhóm cùng chủ đề để chỉnh và bật/tắt hàng loạt.
- **Tạo, đổi tên, xoá thư mục.** Chọn nhóm cho thư mục bằng danh sách có ô lọc. Mỗi nhóm thuộc một thư mục; chọn nhóm đang ở thư mục khác thì nhóm chuyển sang.
- **Cài đặt chung của thư mục** gồm đủ những gì một nhóm có: Hoạt động, Chỉ trả lời khi được tag, 10 tính năng, xưởng tạo sản phẩm và số lượt. Mọi nhóm trong thư mục **thừa hưởng ngay khi lưu**, kể cả nhóm thêm vào sau.
- **Bật/Tắt bot cả thư mục** bằng một nút. Nút này áp cho mọi nhóm bên trong, bỏ cả phần "Hoạt động" mà từng nhóm đã chỉnh riêng.
- **Nhóm vẫn chỉnh riêng được.** Mục nào nhóm chỉnh riêng thì mục đó của nhóm thắng; nút "Theo thư mục" bỏ phần chỉnh riêng. Danh sách nhóm hiện nhãn thư mục của từng nhóm.
- **Thứ tự ưu tiên:** Mặc định ← Thư mục ← Nhóm. Bot áp dụng ngay, không cần khởi động lại.
- **Xoá thư mục:** các nhóm bên trong quay về theo Mặc định, phần chỉnh riêng của từng nhóm giữ nguyên.
- Mọi thao tác với thư mục đều được ghi Nhật ký kèm tên người làm.
- Bảng Quyền trong Phiên chat cũng biết nhóm đang thuộc thư mục nào.

## [2.17.1] — 2026-10-12

### Sửa
- Tra cứu học thuật nguồn Europe PMC: tiêu đề và tóm tắt không còn lẫn mã HTML (ví dụ "SiO&lt;sub&gt;2&lt;/sub&gt;" nay hiện là "SiO2").

## [2.17.0] — 2026-10-12

### Thêm

**4 công cụ mới cho bot**, dùng API miễn phí, không cần khoá:
- **Thời tiết** (`zalo_weather`): thời tiết hiện tại và dự báo 7 ngày theo giờ Việt Nam, nguồn Open-Meteo.
- **Tỷ giá** (`zalo_exchange_rate`): quy đổi tiền tệ, có VND. Dùng Frankfurter cho các đồng tiền lớn (nguồn ECB) và Currency-api cho VND cùng hơn 150 đồng khác, có máy chủ dự phòng.
- **Từ điển** (`zalo_dictionary`): từ tiếng Anh có phiên âm, nghĩa, ví dụ, đồng nghĩa (Free Dictionary); các thứ tiếng khác, kể cả tiếng Việt, tra qua Wiktionary.
- **Tra loài sinh vật** (`zalo_species`): tên thường gọi, ảnh, phân loại từ giới đến chi (iNaturalist và GBIF).

Thời tiết và tỷ giá đi theo công tắc "Tra cứu web"; từ điển và tra loài đi theo công tắc "Tra cứu học thuật".

**Tra cứu học thuật** có thêm hai nguồn:
- **arXiv**: bản thảo vật lý, toán, tin học. arXiv giới hạn lượt gọi rất gắt; khi bị chặn, bot tự tra bản chỉ mục arXiv trên OpenAlex.
- **Europe PMC**: y sinh, kèm cờ toàn văn mở.

**2Anh Studio có icon cho slide**, lấy từ Iconify (hơn 200 bộ icon mã nguồn mở):
- SVG được lọc chặt (bỏ mọi mã chạy, liên kết, nhúng ngoài), rồi chuyển sang PNG nền trong suốt bằng PyMuPDF.
- Icon không tính vào lượt ảnh của người dùng.
- Bộ icon giấy phép CC BY được ghi nguồn nhỏ ở chân trang.

**Dashboard › Khoá API & Model** có tab mới **API miễn phí**:
- Liệt kê 16 dịch vụ không cần khoá mà bot đang dùng (PubMed, Europe PMC, arXiv, OpenAlex, Crossref, DOAJ, Open-Meteo, Frankfurter, Currency-api, Free Dictionary, Wiktionary, iNaturalist, GBIF, Openverse, Iconify…).
- Mỗi dịch vụ có việc bot dùng nó để làm, công tắc phân quyền tương ứng, lưu ý giấy phép (ví dụ Open-Meteo chỉ miễn phí cho mục đích phi thương mại), và **nút mở trang web của dịch vụ**.

## [2.16.1] — 2026-10-12

### Sửa
- Thẻ **Tài khoản của tôi** ở cuối thanh bên:
  - Ô chữ cái trước đây bị kéo giãn thành một viên dài, làm chữ "Tài khoản của tôi" bị cắt. Nay ô này là hình tròn 30 px.
  - Hai dòng chữ không còn tràn ra ngoài.
  - Khi đang ở trang Tài khoản, dòng phụ đổi sang trắng mờ cho dễ đọc trên nền xanh.

## [2.16.0] — 2026-10-12

### Thêm
- Nút **Cộng đồng 2Anh** (màu xanh Zalo) trên thanh trạng thái đầu mỗi trang dashboard. Bấm vào sẽ mở nhóm Zalo cộng đồng 2Anh trong tab mới. Nhóm dành cho mọi người, có bot thật để nhắn thử trước khi đặt dùng.
- Cửa sổ **Ủng hộ tác giả** có thêm link nhóm Zalo, trang 2Anh AI Education và Facebook tác giả.
- README (tiếng Việt và tiếng Anh) có các nút cộng đồng ở đầu trang và mục **Cộng đồng 2Anh**.

💬 Nhóm Zalo cộng đồng 2Anh: https://zalo.me/g/5fli05n11mnwu4ntdqhq
🌐 https://2anhaieducation.pro.vn/ · 👤 https://www.facebook.com/luonghaianh1208

## [2.15.3] — 2026-10-11

### Sửa
- Bot nay đọc được ảnh trong tin được trả lời (quote/reply) và các ảnh khác mà trước đây hay báo "tải tệp quá thời gian chờ".
  - Nguyên nhân: một số máy chủ ảnh của Zalo (ví dụ `photo-stal-10.zdn.vn`) trả về một địa chỉ IPv6 đứng đầu danh sách nhưng máy chủ bot không kết nối tới được. Bộ tải chờ địa chỉ đó tới 30 giây, mà mỗi lượt tải chỉ có 15 giây, nên hết giờ trước khi kịp thử địa chỉ IPv4 còn dùng được.
  - Cách sửa: mỗi địa chỉ chỉ được chờ kết nối 3 giây rồi chuyển sang địa chỉ kế tiếp. Ảnh thường cũng tải qua bộ tải này. Đo trên VPS: tấm ảnh trước đây hỏng nay tải xong trong khoảng 3 giây.

## [2.15.2] — 2026-10-11

### Sửa
- Nút **Quyền** trong Phiên chat và tiêu đề bảng Quyền dùng ô khiên màu tím, giống mục Phân quyền Bot ở thanh bên. Khi bảng đang mở, nút có nền tím nhạt.

## [2.15.1] — 2026-10-11

### Sửa
- Bảng Quyền trong Phiên chat:
  - Bảng nổi đè lên khung tin, không còn đẩy khung tin hẹp lại khiến tên nhóm dài bị dọc từng chữ.
  - Mở chat riêng với chủ nhân thì bảng ghi rõ "chủ nhân luôn được", không còn báo nhầm "chưa được nhắn riêng".

## [2.15.0] — 2026-10-11

### Thêm
- Nút **Quyền** (🛡) ở đầu khung Phiên chat cho chỉnh phân quyền ngay tại chỗ, không phải đổi tab:
  - **Chat riêng:** một công tắc "Cho nhắn riêng với bot" cho đúng người đang xem, kèm tính năng riêng và xưởng của người đó. Nếu đang ở chế độ "Chỉ chủ nhân", lưu sẽ chuyển sang "Chủ nhân và những người trong danh sách" (những người khác vẫn bị chặn như cũ).
  - **Nhóm:** dùng đúng trình sửa quyền nhóm của tab Phân quyền: Hoạt động, Chỉ trả lời khi được tag, tính năng, xưởng và số lượt.
  - Lưu xong có hiệu lực ngay và được ghi Nhật ký như khi lưu ở tab Phân quyền Bot. Tab đó vẫn giữ đầy đủ mọi mục.

## [2.14.1] — 2026-10-11

### Sửa
- Phiên chat: trong nhóm cộng đồng, ô gợi ý @ trước đây chỉ hiện trưởng và phó nhóm. Lý do là Zalo giấu danh sách thành viên khi bot không phải quản trị. Nay ô gợi ý có thêm mọi người từng nhắn trong nhóm (lấy từ lịch sử đã lưu, kể cả tin đã thu hồi, dùng tên mới nhất). Khi Zalo không trả được danh sách, ô gợi ý vẫn hiện những người này.

## [2.14.0] — 2026-10-11

### Thêm
- Phiên chat gửi được ảnh và tệp dưới tên bot. Có ba cách: dán ảnh (Ctrl+V), kéo thả tệp vào khung soạn, hoặc bấm nút ghim 📎.
  - Ảnh có ô xem trước. Bỏ từng tệp trước khi gửi được.
  - Mỗi lần gửi tối đa 10 tệp, mỗi tệp tối đa 25 MB.
  - Gửi được ảnh, PDF, Word, Excel, PowerPoint, txt, csv, md, tệp nén, âm thanh và video.
  - Nếu có chữ, chữ được gửi trước (kèm trả lời và nhắc tên), sau đó từng tệp được gửi thành một tin riêng.
  - Mỗi lần gửi được ghi vào Nhật ký kèm tên người bấm.
  - Tệp chỉ nằm tạm trong thư mục gửi của dashboard và bị xoá ngay sau khi gửi. Kết nối Zalo từ chối mọi tệp nằm ngoài thư mục đó.

## [2.13.2] — 2026-10-11

### Sửa
- Cập nhật bot trên Windows: đôi khi thất bại (rồi tự quay về bản cũ) vì Windows tạm giữ tệp plugin lúc đổi tên thư mục (`EPERM`, thường do trình diệt virus quét tệp vừa chép). Bộ cài nay thử lại tối đa ~5 giây.

## [2.13.1] — 2026-10-11

### Sửa
- Cấu hình áp dụng ngay: lưu Cấu hình trước khi bot nhận tin đầu tiên sau khi khởi động thì thay đổi bị bỏ qua — nay ghi mốc ngay lúc khởi động.

## [2.13.0] — 2026-10-11

### Đổi
- **Cấu hình áp dụng ngay, không cần khởi động lại trợ lý**: plugin tự đọc lại `.env` / `config.yaml` khi dashboard lưu (kiểm tra mỗi vài giây khi có tin tới) — chỉ trả lời khi tag, nhắn riêng, báo đã xem, thả cảm xúc, nhóm chỉ chủ nhân, chống nhắn dồn, số tin xem lại tìm ảnh, xác nhận thao tác nguy hiểm, kho tài liệu mở, MCP mở cho thành viên. Chỉ nạp lại đúng các khoá an toàn này, không bao giờ khoá bí mật.
- Còn cần khởi động lại: **Kết bạn với người lạ** (đăng ký công cụ lúc khởi động) và **Giữ lịch sử** (kết nối Zalo đọc lúc khởi động). Trang Cấu hình ghi rõ từng mục "có hiệu lực ngay" hay "cần khởi động lại".

## [2.12.0] — 2026-10-11

### Thêm
- **Cấu hình › Đọc ảnh và tệp**: chỉnh **số tin gần nhất bot xem lại để tìm ảnh/tệp** khi được hỏi trong nhóm (1–30, mặc định 3 như trước; biến `ZALO_MEDIA_LOOKBACK`). Trước đây ảnh gửi cách quá 3 tin thì bot chỉ thấy đường link (thường dạng JXL) và không đọc được. Hỏi về tệp / gọi suông cũng lật lại theo số này khi lớn hơn 5. Bot tự nhớ đủ số tin cần. Cần khởi động lại trợ lý sau khi đổi.

## [2.11.1] — 2026-10-11

### Sửa
- Phân quyền Bot trên điện thoại: bấm "Cách gọi bot" không mở được khung sửa. Thẻ từ khoá gọn hơn.

## [2.11.0] — 2026-10-11

### Thêm
- **Cách gọi bot** (Phân quyền Bot, Quản trị và Chủ bot): xem và sửa các từ khoá **chủ nhân** dùng để gọi bot trong nhóm mà không cần tag.
  - Hai loại: **Ở đầu tin** (vd. "Tiêu tra giá vàng") và **Ở bất kỳ đâu** (vd. "… Tiêu ơi giúp anh"); thêm, xoá tuỳ ý (tối đa 50); ô **Thử một câu** cho biết bot có trả lời không.
  - Chưa sửa thì dùng đúng cách gọi cũ dựng từ tên bot (tên đầy đủ + tên ngắn; "… ơi", "chào …", "… đâu", "nhờ …", cả không dấu). **Khôi phục mặc định** bất cứ lúc nào. Danh sách rỗng = chủ nhân cũng phải tag.
  - Có hiệu lực ngay (plugin đọc lại khi tệp đổi), không cần khởi động lại. Người khác vẫn phải tag như trước.
- Plugin: `zalo/call_words.py`, tệp `<HERMES_HOME>/zalo/call-words.json` (hoặc `ZALO_CALL_WORDS_FILE`).

## [2.10.0] — 2026-10-11

### Đổi — Giao diện kiểu macOS
- **Mỗi mục một màu**: biểu tượng ở thanh bên (và tấm "Thêm" trên điện thoại) nằm trong ô vuông bo góc có màu; tiêu đề thẻ trong trang mang đúng màu của mục đang mở (Phiên chat xanh dương, Lịch hẹn cam, Trí nhớ hồng, Sức khoẻ đỏ, Skill xanh lá…).
- **Số liệu ngay trên menu**: Phiên chat (số tin hôm nay), Sức khoẻ máy chủ (CPU %), Tài khoản Zalo ("Tắt" khi mất kết nối), Bảo trì ("Mới" khi có bản cập nhật).
- **Trang Tổng quan mới**: 6 thẻ số lớn — Zalo, Tin nhắn hôm nay (biểu đồ chấm theo giờ), Máy chủ (CPU/RAM/ổ đĩa, biểu đồ chấm CPU 60 phút, nhãn "! Cao" khi quá tải), Trợ lý AI (lượt gọi hôm nay, biểu đồ theo ngày), Lỗi gần nhất, Nhóm sôi nổi hôm nay (thanh ngang). Bấm thẻ để mở trang chi tiết.
- Nền trắng, thanh bên xám nhạt, thẻ nền xám không viền bo góc lớn; mục đang mở tô màu thương hiệu.
- `/api/status` có thêm số tin theo giờ hôm nay và số đo máy chủ mới nhất.

## [2.9.7] — 2026-10-11

### Thêm — Phiên chat
- Nút **Thu hồi** cho tin do bot gửi (rê chuột hoặc bấm giữ tin → Thu hồi, có hỏi xác nhận). Thu hồi trên Zalo, khung chat hiện "[Tin đã thu hồi]", ghi Nhật ký Zalo kèm tên người bấm. Chỉ tin của bot; Zalo từ chối (thường do quá hạn thu hồi) thì báo rõ.
- Tin đã thu hồi hiện nhãn "[Tin đã thu hồi]" thay vì bong bóng trống, không còn nút thao tác.

## [2.9.6] — 2026-10-11

### Thêm — Phiên chat
- **Trả lời có trích dẫn**: máy tính rê chuột vào tin, điện thoại **bấm giữ** tin → nút **Trả lời**; ô soạn hiện thanh "Trả lời …" (bấm ✕ để bỏ). Tin gửi đi hiện trích dẫn như trả lời trong Zalo.
- **Nhắc tên (@) thật trong nhóm**: gõ `@` trong ô soạn → danh sách thành viên nhóm để chọn (lọc không dấu, ↑↓ Enter); hoặc bấm giữ một tin → **Nhắc tên** người gửi. Người được nhắc nhận thông báo như tag trên Zalo.
- Nút **Chép** nội dung tin (điện thoại tắt menu chọn chữ khi bấm giữ để không vướng).
- Zalo từ chối trích dẫn/tag thì tự gửi lại dạng chữ thường.
- Bảo mật: trình duyệt chỉ gửi số thứ tự tin cần trả lời/nhắc; UID người gửi tra ở máy chủ. Danh sách thành viên (để gắn tag) đệm 10 phút, tối đa 200 người.

## [2.9.5] — 2026-10-11

### Đổi — dashboard trên điện thoại
- **Thanh điều hướng chuyển xuống đáy màn hình** (trong tầm ngón cái), chừa vùng an toàn của máy có thanh home; nội dung không bị che.
- **"Thêm" mở thành tấm trượt từ dưới lên**, các mục xếp 2 cột cho dễ bấm, nền phía sau mờ đi; bấm ra ngoài là đóng.
- **Phiên chat**: mở một hội thoại thì khung tin chiếm trọn màn hình (ẩn tiêu đề trang, bỏ viền thẻ); ô soạn và nút **Gửi** nằm cùng một hàng như app nhắn tin; bong bóng tin rộng hơn.
- Thanh trạng thái gọn một dòng (nút **Ủng hộ** ngắn gọn bên phải); lề trang và thẻ gọn hơn để nội dung rộng hơn.
- Hàng tab đầu thẻ cách nội dung bên dưới; sửa biểu tượng khoá bị khai báo trùng.

## [2.9.4] — 2026-10-11

### Sửa
- Cập nhật bot: hỏi lại GitHub ngay trước khi chạy, không bị từ chối khi bản mới vừa phát hành trong vòng 1 giờ.

## [2.9.3] — 2026-10-10

### Sửa
- Bộ cài (và cập nhật bot trên dashboard) tìm được mã Hermes khi nó nằm riêng với HERMES_HOME — bố trí chuẩn trên Linux (`/root/.hermes` + `/opt/hermes/hermes-agent`): thử `HERMES_REPO`, lệnh `hermes` trên PATH, rồi `/opt/hermes/hermes-agent`.

## [2.9.2] — 2026-10-10

### Sửa
- `package.json` ghi nhầm `zca-js ^2.7.0` (không có trên npm) làm `npm ci` luôn lỗi — sửa về `^2.1.2` khớp package-lock.
- Cập nhật bot: chỉ chạy `npm ci` khi thư viện thật sự đổi (trước đây đổi số phiên bản bot cũng bị tính là đổi thư viện).

## [2.9.1] — 2026-10-10

### Sửa
- Trang Bảo trì luôn hỏi GitHub bản mới nhất (không chờ bộ nhớ đệm 1 giờ), bản vừa phát hành hiện ngay.
- Nhãn "Đang cập nhật bot…" trên thanh trạng thái tự kiểm tra lại mỗi 15 giây và tự tắt khi xong.

## [2.9.0] — 2026-10-10

### Thêm
- **Cập nhật bot ngay trên dashboard** (Bảo trì › Cập nhật, chỉ Quản trị): khi GitHub có bản 2anh-zalo-bot mới, bấm **Cập nhật bot lên vX**:
  1. Tự sao lưu cài đặt và ghi nhận bản đang chạy.
  2. Lấy mã mới — bản cài git: `git checkout <tag>`; bản cài thường: tải gói phát hành từ GitHub, giải nén đè (giữ `.env`, `data/`).
  3. `npm ci` nếu thư viện đổi, chạy bộ cài `install-hermes.js --no-dashboard` của mã mới (chép plugin, dựng plugin.yaml, bổ sung config).
  4. Khởi động lại kết nối Zalo → trợ lý → dashboard, chờ bot chạy lại bình thường.
  5. Lỗi hoặc sau 3 phút chưa khoẻ → **tự quay về bản cũ**.
  Trang hiện từng bước và nhật ký, tự nối lại khi dashboard khởi động lại. Trên Linux trình cập nhật chạy bằng `systemd-run` nên không bị tắt theo dashboard.
- **Thanh trạng thái báo "Có bản mới vX"** cho mọi người đăng nhập (Quản trị bấm vào là tới Bảo trì; Chủ bot thấy lời nhắc báo người quản trị); hiện "Đang cập nhật bot…" khi đang cập nhật.
- `scripts/self-update.js` (chạy tay được: `node scripts/self-update.js --to vX.Y.Z`).

## [2.8.3] — 2026-10-10

### Đổi
- Nút **Ủng hộ tác giả** chuyển lên thanh trạng thái đầu mọi trang (nút trắng nổi bật, trái tim đỏ) cho mọi người dễ thấy; bỏ nút trùng ở thanh bên.

## [2.8.2] — 2026-10-10

### Thêm
- **Ủng hộ tác giả**: nút ở thanh bên dashboard và trang Tài khoản mở mã VietQR (MB Bank 0328186264 — LUONG HAI ANH), bấm để chép số tài khoản; thêm mục ủng hộ kèm QR vào README.

## [2.8.1] — 2026-10-10

### Sửa
- Bảo trì › Sao lưu: nút **Tải về** báo lỗi 404 trên máy chủ Linux (bản sao lưu nằm trong thư mục `.hermes`).

## [2.8.0] — 2026-10-10

### Thêm
- **Trang "Skill"** (Hệ thống, chỉ Quản trị): mọi skill của trợ lý — mô tả, nguồn (có sẵn / tự tạo / từ kho / tải lên), số lần dùng.
  - **Bật/tắt trên Zalo** (danh sách riêng `skills.platform_disabled.zalo`, hiệu lực từ cuộc trò chuyện mới, không đụng dòng lệnh/Telegram); xem nội dung SKILL.md; gỡ skill cài thêm.
  - **Thêm skill**: tải lên `.zip` hoặc `SKILL.md`; duyệt danh mục chính thức của Hermes (137 skill); tìm trên kho cộng đồng. Mọi skill đều qua **bộ quét an toàn của Hermes** — skill bị đánh giá không an toàn không cài được; có nút "Kiểm tra an toàn" trước khi cài. Gói tải lên không được chứa `.skillignore`, symlink, đường dẫn lạ, và không bao giờ đè skill đang có.
- **Kết nối MCP** quản lý đầy đủ trên dashboard:
  - **Thêm từ danh mục Hermes** (65 dịch vụ: Notion, Linear, Atlassian, Canva…) một lần bấm, điền khoá nếu dịch vụ cần; hoặc **theo địa chỉ https riêng** (không cần đăng nhập / OAuth / khoá token — khoá chỉ lưu trong .env).
  - **Kiểm tra** thật (kết nối và liệt kê công cụ), **chọn công cụ** dùng/không dùng, **Đăng nhập** OAuth qua trang dashboard (dịch vụ chuyển về `/api/mcp-oauth/callback`), **Gỡ**.
- **Trang "Bảo trì"** (chỉ Quản trị):
  - **Cập nhật**: phiên bản bot Zalo và bản mới nhất trên GitHub (kèm "có gì mới"); phiên bản Hermes, **Kiểm tra bản mới**, **Cập nhật Hermes** (chạy `hermes update --yes --backup` nền, xem nhật ký tiến độ).
  - **Sao lưu**: bản sao lưu cài đặt (.zip: cấu hình, .env, SOUL, trí nhớ, skill, phân quyền/sổ người quen Zalo, tài khoản dashboard, lịch hẹn) — tạo, **tải về**, **khôi phục** (từ bản trên máy hoặc tệp tải lên; luôn lưu hiện trạng trước), xoá; **điểm khôi phục của Hermes** (gồm cả lịch sử trò chuyện) — tạo, khôi phục.
- Dashboard: cầu nối `dashboard/lib/hermes-admin.py` chạy bằng chính Python của Hermes, gọi hàm nội bộ Hermes (không đọc bảng chữ dòng lệnh); tự tìm Python (`ZALO_HERMES_PYTHON` → venv trong HERMES_HOME → venv cạnh lệnh `hermes`). Mỗi lần dashboard ghi config.yaml qua Hermes đều giữ bản sao (10 bản gần nhất, `zalo/dashboard/config-backups`).

## [2.7.0] — 2026-10-09

### Thêm
- **Khoá dự phòng tự đổi** (Khoá API & Model › Khoá API › Quản lý khoá): mỗi dịch vụ (Tavily, Exa, CORE, Apify, Vbee, ảnh xưởng…) có thể có tới 10 khoá xếp theo thứ tự ưu tiên.
  - Khi công cụ báo lỗi khoá / hết lượt / hết tiền (401/402/403/429, "quota", "insufficient credits"…), plugin **tự chuyển sang khoá kế** ngay trong lượt trả lời và dặn model gọi lại — **không cần khởi động lại**. Khoá lỗi nghỉ 1 giờ (hết lượt) hoặc 1 ngày (khoá sai) rồi mới được dùng lại.
  - Quản lý trên dashboard: thêm khoá dự phòng (kèm ghi chú), dùng khoá này, đổi thứ tự (↑↓), kiểm tra từng khoá, xoá; xem khoá nào đang dùng / đang nghỉ và các lần tự đổi gần đây.
  - Đổi khoá của công cụ trên dashboard có hiệu lực ngay (plugin đồng bộ trước mỗi lần gọi công cụ); chỉ khoá Telegram/Discord/cổng AI còn cần khởi động lại.
- Plugin: mô-đun `zalo_tools/key_pool.py` (móc `pre_tool_call` + `transform_tool_result`), kho `<HERMES_HOME>/zalo/key-pool.json` (quyền 600), nhật ký `key-events.jsonl`.

## [2.6.1] — 2026-10-09

### Sửa
- Khoá API › Kiểm tra: CORE báo "không gọi được" do địa chỉ kiểm tra bị chuyển hướng — dùng đúng địa chỉ cuối.
- Khoá dùng qua cổng AI (vd. `GEMINI_API_KEY`, `ANH_AI_KEY` trùng khoá 9router) được kiểm qua cổng AI thay vì gọi thẳng Google (trước báo lỗi 400 sai).
- Ẩn khoá nội bộ (`VBEE_WEBHOOK_SECRET`…) khỏi danh sách; `CUSTOM_API_KEY` có tên dễ hiểu.

## [2.6.0] — 2026-10-09

### Thêm
- **Trang "Khoá API & Model"** (Hệ thống, chỉ Quản trị):
  - **Model AI**: mỗi chức năng dùng AI một thẻ — Trò chuyện chính, Dự phòng, Giọng đọc, Nghe giọng nói, Tạo ảnh, Ảnh cho xưởng, Trí nhớ tự học (OpenViking) — model gì, qua đâu; nút **Thử** gửi một câu ngắn và báo thời gian. Đổi model chính ngay tại đây (danh sách lấy từ cổng AI, gồm combo) — chuyển từ trang Agent sang.
  - **Khoá API**: mỗi khoá dịch vụ một dòng (Tra web Tavily/Exa, CORE, Gemini, Vbee, Apify, Telegram, Discord, cổng AI chính…) — dùng cho tính năng nào, đã đặt chưa (chỉ 4 ký tự cuối), **Kiểm tra** (gọi thử dịch vụ), **Thay khoá / Gỡ khoá / Thêm khoá dịch vụ**. Khoá cũ không bao giờ hiện ra; Nhật ký chỉ ghi tên khoá; ghi .env / config.yaml có .bak; nhắc khởi động lại trợ lý.
- Trang Agent chỉ còn mức suy nghĩ và tính cách.

## [2.5.0] — 2026-10-09

### Thêm
- **Lịch hẹn › Luồng** (kiểu node như n8n), bên cạnh Lịch tuần:
  - Mỗi lịch hẹn là một làn **Khi nào → Bot làm gì → Gửi vào**; bấm khối để sửa.
  - Kéo nhóm/người từ bảng bên phải thả vào cột "Gửi vào" để **gửi cùng một kết quả tới nhiều nơi** (tối đa 10); kéo khối nơi nhận sang luồng khác để chuyển; × để bỏ. Màn cảm ứng/bàn phím dùng ô "+ Thêm nơi gửi".
  - Cửa sổ sửa cũng chọn được nhiều nơi gửi. Nơi gửi không thuộc Zalo (nếu có) được giữ nguyên; việc do thành viên nhóm tạo vẫn chỉ gửi vào chính nhóm đó.
- API: `targets` (danh sách) cho tạo/sửa lịch hẹn; `/api/schedules` trả `targets`, `targetNames`.

## [2.4.0] — 2026-10-09

### Thêm
- **Lịch hẹn dễ dùng cho người không rành kỹ thuật**:
  - Lịch tuần 7 cột (điện thoại xếp dọc): mỗi việc một thẻ giờ · tên · gửi vào đâu, viền màu theo trạng thái. **Kéo thẻ sang ngày khác để dời lịch** (một lần: đổi ngày; các thứ: đổi thứ; hằng tháng: đổi ngày trong tháng).
  - **Tạo / sửa bằng lời thường**: tên, bot sẽ làm gì, gửi vào (chọn nhóm/người), lặp lại (Một lần / Hằng ngày / Các thứ T2…CN / Hằng tháng), giờ (thêm nhiều giờ). Tạm dừng, chạy lại, xoá ngay trong cửa sổ.
  - Lịch phức tạp nằm ở "Lịch nâng cao"; cron gốc chỉ Quản trị sửa. Mọi thay đổi đi qua `hermes cron create/edit` và chỉ gửi phần thật sự đổi; việc hẹn giờ nhóm giữ nguyên chỉ dẫn hệ thống và nơi gửi.
- **Trí nhớ dạng thẻ**:
  - Sổ người quen: mỗi người một thẻ, thông tin dạng nhãn ("Lớp: 12A1") kèm nơi bot được dùng; sửa trong cửa sổ có nút gợi ý (Xưng hô, Chức vụ, Lớp, Môn dạy…).
  - Bộ nhớ của trợ lý (Quản trị): danh sách câu thường, thêm/sửa/xoá trong cửa sổ, thanh dung lượng.
- API: `POST/PUT /api/schedules/cron`, `POST /api/admin/agent-memory/:target`; `/api/people` kèm nơi dùng từng mục.

## [2.3.1] — 2026-10-09

### Sửa
- Nhật ký (Có lỗi, Hoạt động AI): lời gọi qua cầu nối `tool_call` của Hermes hiện đúng tên công cụ thật bên trong (vd. `zalo_kb_list`, hoặc `zalo_kb_list + zalo_web_search` khi gói nhiều), thay vì chỉ "tool_call".
- Thành viên nhóm: khi model gói nhiều công cụ thường trong một `tool_call` (Hermes không nhận), bot báo đúng lỗi "gọi lại từng công cụ một" thay vì "chỉ dùng được trong lượt của chủ nhân" — model gọi lại được thay vì bỏ cuộc.

## [2.3.0] — 2026-10-09

### Thay đổi
- **Gộp Nhật ký và Theo dõi agent thành một trang "Nhật ký"** (dùng khi có lỗi hoặc cần tra lại); menu chỉ còn một mục.
  - Mở ra là tab **Có lỗi** (7 ngày): việc bot làm hỏng, thao tác dashboard lỗi, và — với Quản trị — công cụ AI báo lỗi kèm nhóm, người hỏi, câu hỏi (bấm để xem trong Hoạt động AI). Không có lỗi thì chỉ một dòng xanh.
  - Các tab khác chỉ mở khi cần: **Thao tác** (người trên dashboard), **Bot gửi**, **Hoạt động AI** (chỉ Quản trị — trang Theo dõi agent cũ; đường `#/trace` vẫn mở đúng tab này).
  - Một ô tìm chung theo nhóm, người, hành động.
- API: `/api/audit?source=zalo|dashboard`, `/api/admin/trace/errors?days=7`.

## [2.2.2] — 2026-10-09

### Thay đổi
- **Theo dõi agent gọn hơn nữa**:
  - Mỗi cuộc trò chuyện một dòng: gộp các phiên của cùng nhóm/người (trước đây mỗi lần làm mới phiên là thêm một dòng), bỏ phiên trống.
  - Bấm cả dòng để mở các lượt gần nhất (đi ngược qua các phiên); model và token thu thành một dòng nhỏ cuối.
  - Mỗi lượt chỉ hiện người hỏi và câu hỏi thật — bỏ khối ngữ cảnh nhóm, thẻ hồ sơ, đoạn trích dẫn mà trợ lý chèn thêm.
  - Ô lọc theo tên nhóm/người.

## [2.2.1] — 2026-10-09

### Sửa
- **Phân quyền nhóm không có tác dụng** với nhóm nằm trong danh sách cũ "Nhóm chỉ chủ nhân gọi được bot" (`owner_only_groups` trong config.yaml / `ZALO_OWNER_ONLY_GROUPS`): danh sách này chặn thành viên trước khi bot đọc phân quyền dashboard, và trang Phân quyền không hiện ra.
  - Nhóm đã phân quyền riêng trên dashboard: phân quyền đó thắng danh sách cũ (áp ngay, không cần khởi động lại).
  - Trang Phân quyền đánh dấu nhóm còn bị danh sách cũ chặn ("Chỉ chủ nhân (Cấu hình)") kèm giải thích; lưu nhóm đó (kể cả bằng mặc định) luôn giữ mục riêng để thắng danh sách cũ.
  - Ghi chú ở Cấu hình: nên chỉnh ở Phân quyền Bot.

## [2.2.0] — 2026-10-09

### Thay đổi
- **Kho tri thức gọn**:
  - Nguồn có sẵn (thư mục trên máy, kể cả Google Drive đồng bộ về máy; tệp `.url` là lối tắt link) chỉ hiện số tệp theo thư mục, không liệt kê từng tệp; tìm tệp khi cần.
  - Tài liệu tự tạo hiện từng tài liệu với nút **Chi tiết**: đổi tên, sửa nội dung `.md`/`.txt`, thay tệp, xoá.
  - Thêm **Viết tài liệu mới** ngay trên trang (lưu thành `.md`).
  - **Sửa nguồn** (chỉ Quản trị): chọn thư mục con bot được đọc, hoặc chuyển gốc trong danh sách người cài đặt cho phép (`ZALO_KB_ALLOWED_ROOTS`, cách nhau bằng `;`). Không nhận đường dẫn tự do. Lưu xong cần khởi động lại trợ lý.
- **Theo dõi agent gọn**: mỗi phiên một dòng (tên · lần cuối · số tin/công cụ); model và token nằm trong **Chi tiết**; mỗi lượt gập lại, bấm mới hiện công cụ và câu trả lời.
- Thêm cửa sổ chi tiết dùng chung (`<dialog>`): hỏi lại trước khi đóng bản đang sửa.

## [2.1.4] — 2026-10-09

### Bảo mật
- Lịch sử trò chuyện: bản nhập từ phiên Hermes cũ không bao giờ ghi đè tin đã bắt trực tiếp từ Zalo (trước đây ghi đè bằng prompt đã kẹp ngữ cảnh/trích dẫn), và bỏ đoạn trích dẫn "[Replying to …]" khi nhập.
- Tin bot đã thu hồi để lại dấu (băm phần đầu nội dung, không lưu chữ): bản sao nhập về sau từ Hermes cũ vào lịch sử ở dạng trống — sửa trường hợp bản sao xuất hiện sau khi đã thu hồi.

## [2.1.3] — 2026-10-09

### Bảo mật
- **Sổ người quen theo nơi ghi** — sự cố: tài sản chủ nhân khai ở một nhóm bị bot nhắc lại ở nhóm khác. Hồ sơ trước đây đi theo người nên được kẹp vào mọi cuộc trò chuyện. Nay mỗi mục hồ sơ nhớ nơi nó được nói (`scopes` trong people.json):
  - chỉ dùng lại ở đúng nhóm/tin nhắn riêng đó, và khi nhắn riêng với chính người đó (trừ điều người khác ghi về họ trong tin nhắn riêng của người khác);
  - mục cũ chưa có nơi ghi → chỉ dùng khi nhắn riêng với chính người đó; tên luôn dùng được;
  - `zalo_remember_person` / `zalo_recall_person` / `zalo_list_people` chỉ trả phần dùng được ở cuộc trò chuyện hiện tại; xem đủ cả sổ chỉ khi chủ nhân nhắn riêng với bot (không áp dụng cho việc hẹn giờ gửi vào tin nhắn riêng người khác); liệt kê trong nhóm không lộ ai có trong sổ;
  - sửa một mục trên dashboard thì mục đó chỉ còn dùng khi nhắn riêng (không đẩy giá trị mới sang nhóm cũ).
- Nhập lịch sử Hermes cũ không còn chép thẻ hồ sơ "[Người nhắn — …]" vào lịch sử trò chuyện (kể cả tin có trích dẫn trả lời).
- Bot thu hồi tin của chính nó → nội dung cũng bị xoá khỏi lịch sử (cả bản sao nhập từ Hermes cũ); nhập lại/backfill không khôi phục.

## [2.1.2] — 2026-10-09

### Sửa
- Dashboard › Trí nhớ › **Kho tri thức tự học** báo "Lỗi bên trong dashboard" (500) ở mọi máy: dashboard đọc `OPENVIKING_ENDPOINT` trong `.env` của Hermes nhưng khoá này chưa nằm trong danh sách khoá được phép đọc.
- **Insight nhóm › Tóm tắt AI** hỏng ("gọi AI lỗi … surrogates not allowed") khi nhóm có tin dài chứa emoji: dashboard cắt tin 300 ký tự theo đơn vị UTF-16 nên chẻ đôi emoji. Nay cắt theo ký tự; phía trợ lý cũng thay nửa ký tự lẻ bằng "?" thay vì làm hỏng cả lần tóm tắt (áp dụng cho cả tên nhóm).

## [2.1.1] — 2026-10-09

Bản lớn **Dashboard v2**: gom toàn bộ các bản 1.19.0 → 1.28.1 thành một mốc phiên bản mới. Không đổi mã so với 1.28.1; chi tiết từng phần xem các mục bên dưới.

### Điểm chính
- **Dashboard v2** (tiến trình riêng, 127.0.0.1:3880, đăng nhập bằng mã Zalo, vai trò Quản trị / Chủ bot): Tổng quan, Phiên chat (tìm trong phiên, Ảnh/Video·Tệp·Link), Nhật ký, Liên hệ, Lịch hẹn, Insight nhóm, Sức khoẻ máy chủ + cảnh báo Telegram, Mức dùng AI, thương hiệu, quét QR.
- **Phân quyền** theo từng nhóm và từng người (nhắn riêng), bật/tắt công cụ, studio sản phẩm (slide, tài liệu, đề/trò chơi, video) cho người ngoài với hạn mức mỗi ngày.
- **Trang quản trị**: Agent, Công cụ, Theo dõi agent, Kết nối MCP, Cấu hình (sửa config.yaml an toàn, có bản .bak).
- **Trí nhớ**: Kho tri thức, Second brain, và trí nhớ dài hạn OpenViking tách riêng từng nhóm/người (`zalo_memory`, chỉ Linux) + công cụ tra lịch sử trò chuyện `zalo_thread_history`; Kho tri thức tự học trên dashboard.

### Nâng cấp từ 1.x
- Không có thay đổi phá vỡ cho bản cài 1.28.x: cập nhật mã, chép lại plugin (`zalo`, `zalo_tools`, `memory/zalo_memory`) rồi khởi động lại sidecar, gateway và dashboard.
- Từ 1.18.x trở về trước: làm theo các mục "Thêm"/"Sửa" của từng bản 1.19.0 → 1.28.1 (permissions.json, dịch vụ dashboard, `ZALO_DASHBOARD_URL`).

## [1.28.1] — 2026-10-09

### Sửa
- Trí nhớ dài hạn: recall và "quên" bỏ nhầm mọi mục có dấu cách trong tên tệp — OpenViking đặt tên tệp trí nhớ bằng tiếng Việt có dấu cách (`…/events/2026/10/09/thiết lập mã bí mật.md`). Nay cho phép dấu cách thường; vẫn chặn `..`, `%`, `\`, `?`, `#`, ký tự điều khiển và các khoảng trắng khác (tab, xuống dòng, NBSP…).

## [1.28.0] — 2026-10-09

### Thêm
- Trí nhớ dài hạn OpenViking (tắt mặc định, chỉ Linux): provider `zalo_memory` — mỗi nhóm, mỗi người một kho riêng (`viking://user/zalo-g-…` / `zalo-u-…`, tài khoản `zalo`); recall mỗi lượt chỉ trong đúng kho đó; trợ lý tự rút trí nhớ theo chu kỳ (mặc định 120 phút, chỉnh ở dashboard).
- Công cụ chỉ chủ nhân `zalo_memory_remember` / `zalo_memory_forget`: "nhớ giúp…" / "quên chuyện… đi" ghi/xoá trong trí nhớ của chính cuộc trò chuyện đang nói.
- Công cụ `zalo_thread_history`: thành viên hỏi "hôm trước ai nói gì / ai gửi file X" thì bot tra lịch sử SQLite của chính nhóm/DM đó (≤30 ngày, ≤40 tin, 20 lần/giờ). Nút **Tra lịch sử trò chuyện** trong Phân quyền (mặc định bật).
- Dashboard › Trí nhớ › **Kho tri thức tự học** (Quản trị + Chủ bot): xem, tìm theo ý nghĩa, sửa, xoá từng mục, "Quên" cả một nhóm/người; Quản trị chỉnh chu kỳ rút và "Rút trí nhớ ngay"; mọi thao tác ghi Nhật ký.
- Bộ cài: chép plugin `zalo_memory` (không tự bật), `doctor` có dòng `long-term-memory`, gợi ý cách bật khi thấy OpenViking.

### An toàn
- Trí nhớ tin nhắn riêng của chủ nhân bot chỉ Quản trị thấy — chặn ở máy chủ dashboard, không chỉ ẩn ở giao diện.
- `zalo_memory` không chạy trên Windows, không chạy khi có `OPENVIKING_API_KEY`, tự tắt nếu plugin OpenViking của Hermes đổi cấu trúc; bot không có công cụ `viking_*`; không ghi kết quả công cụ; ngoài Zalo không gửi yêu cầu nào.
- Công cụ nhớ/quên lấy cuộc trò chuyện từ lượt đang chạy, không từ tham số; từ chối trong việc hẹn giờ; người không phải chủ nhân không gọi được.
- Lệnh sidecar `history_search` chỉ đọc kho, ép đúng hội thoại, bỏ tin chứa mã đăng nhập dashboard và tin thu hồi.
- Second brain tìm có `target_uri` (kho trí nhớ mới không chen vào kết quả).
- Lời từ chối công cụ cho thành viên gợi ý `zalo_thread_history` thay vì công cụ chỉ chủ nhân.

## [1.27.0] — 2026-10-09

### Thêm (chỉ Quản trị)

- **Agent**: đổi model (chỉ tên có trong danh sách của cổng AI, hiệu lực ngay như lệnh `/model`), mức suy nghĩ, tính cách SOUL.md — lịch sử 30 bản + bản gốc, khôi phục một chạm.
- **Công cụ**: mọi công cụ Zalo, ai dùng được, nút nào ở Phân quyền Bot điều khiển; tắt riêng từng công cụ công khai với người ngoài (`permissions.json` mục `tools.off`, hiệu lực ngay, chủ nhân luôn được dùng). Plugin ghi `zalo/tools-manifest.json` lúc nạp để dashboard đọc.
- **Theo dõi agent**: phiên của trợ lý (Zalo, việc hẹn giờ, tất cả) đọc từ `state.db` của Hermes — từng lượt, công cụ đã gọi (chỉ tên tham số và loại/độ dài, không giá trị), xong/lỗi, thời gian, token và model theo phiên; 50 phiên mỗi trang, nút "Xem phiên cũ hơn".
- **Kết nối MCP**: danh sách máy chủ MCP trong `config.yaml` (tên, kiểu, máy:cổng hoặc tên lệnh), có mở cho thành viên không (`ZALO_PUBLIC_MCP`), trạng thái, bật/tắt. Thêm mới vẫn làm trên máy chủ (`hermes mcp install`).
- **Cấu hình**: 13 cài đặt trong danh sách cố định (tag trong nhóm, nhắn riêng, báo đã xem, thả cảm xúc, nhóm chỉ chủ nhân, chống nhắn dồn ×3, kết bạn, mã xác nhận, thư mục kho tài liệu công khai, MCP cho thành viên, số ngày giữ lịch sử) — ghi vào đúng nơi đang có hiệu lực (`config.yaml` mục `platforms.zalo.extra` hoặc `.env` của Hermes); lời chào thành viên mới theo từng nhóm (`data/welcome.json`, hiệu lực ngay).
- Dải vàng "cần khởi động lại" dùng chung cho Agent, Kết nối MCP, Cấu hình + nút khởi động lại kèm lý do trong Nhật ký. Nhật ký có nhãn tiếng Việt cho mọi hành động mới.
- Thanh bên: "Kết nối MCP" ở nhóm Dữ liệu; "Agent", "Công cụ", "Theo dõi agent", "Cấu hình" ở nhóm Hệ thống. Chủ bot không thấy mục nào trong số này.

### An toàn

- Mọi đường dẫn mới chỉ Quản trị (kiểm ở máy chủ, Chủ bot nhận 403).
- `config.yaml` sửa theo dòng, phân tích lại cả tệp và từ chối nếu khoá khác bị đổi; `.bak`; ghi tệp tạm rồi đổi tên; trợ lý vừa ghi chen thì 409. `.env` chỉ khoá trong danh sách, giá trị không chứa nháy/`\`/xuống dòng/`#`/`=` nên không chèn được dòng khác; `.bak`.
- `state.db` mở chỉ đọc (`query_only`, chờ tối đa 1,5 giây); không đọc lời nhắc hệ thống, không hiện kết quả công cụ; câu hỏi/câu trả lời chỉ đoạn đầu, chuỗi trông như khoá bí mật bị che.
- Kết nối MCP: không bao giờ trả `env`, `headers`, `args`, đường dẫn/truy vấn của URL; chỉ dò TCP tới địa chỉ loopback (1,5 giây), máy ngoài không dò, máy chủ stdio không chạy để dò ("không kiểm được từ dashboard"); không có đường thêm máy chủ MCP.
- Cấu hình không bao giờ hiện hay sửa khoá ngoài danh sách; Nhật ký ghi theo từng mục "cũ → mới".

## [1.26.0] — 2026-10-08

### Thêm

- **Thanh bên theo dashboard mẫu**: Tổng quan · Hội thoại · Dữ liệu · Hệ thống · Quản trị; đường dẫn vị trí trên đầu mỗi trang; dòng phụ dưới tên thương hiệu (sửa ở Thương hiệu). Menu "Thêm" trên điện thoại chia theo nhóm.
- **Liên hệ**: bạn bè của bot, người đã nhắn riêng, người có hồ sơ; lời mời kết bạn đang chờ — Đồng ý / Từ chối ngay trên dashboard.
- **Lịch hẹn**: việc hẹn giờ của trợ lý gửi về Zalo (hẹn giờ nhóm và việc của chủ nhân) — tạm dừng, chạy lại, xoá; lời nhắc Zalo theo từng hội thoại — xem, xoá.
- **Trí nhớ**: sửa/xoá hồ sơ trong sổ người quen; Quản trị sửa/xoá từng mục bộ nhớ của trợ lý.
- **Kho tri thức**: danh sách tài liệu bot đọc được; tải lên .docx/.pdf/.md/.txt (≤ 10 MB) vào thư mục riêng; xoá tệp đã tải lên.
- **Insight nhóm**: tin theo ngày, người nhắn nhiều, giờ sôi nổi, loại tin; nút **Tóm tắt chủ đề** bằng AI (giới hạn lượt/ngày, `ZALO_INSIGHT_DAILY`, mặc định 10).
- **Second brain** (Quản trị, chỉ máy chủ Linux): tìm, xem và thêm ghi chú vào OpenViking trên cùng máy. Tắt mặc định; bật bằng `ZALO_SECOND_BRAIN_URL=http://127.0.0.1:1933` trong `.env` của Hermes. Máy Windows luôn tắt. Bộ cài gợi ý cách bật khi thấy OpenViking; `doctor` có dòng `second-brain`.
- Kết nối Zalo: `/control/friends`, `/control/friend-requests[/answer]`, `/control/reminders[/remove]` — có audit_log.

### An toàn

- Ghi people.json, MEMORY.md/USER.md: tệp tạm riêng, `.bak`, từ chối khi bot vừa ghi (409). Tải lên kiểm nội dung khớp đuôi, chỉ xoá trong `tai-len-dashboard`. OpenViking chỉ địa chỉ loopback, chỉ đọc trong 3 gốc, chỉ ghi mới. Tóm tắt AI không công cụ, chỉ chạy khi bấm.

## [1.25.1] — 2026-10-08

### Sửa

- Phiên chat: link Google Drive/Docs/Forms… mà Zalo gửi dưới dạng "chat.recommended" không còn hiện nhầm là "[Danh thiếp] Mở danh thiếp" — giờ hiện đúng tên trang ("[Google Drive]") kèm đường dẫn rút gọn bấm được. Chỉ danh thiếp thật mới ghi "Danh thiếp".

## [1.25.0] — 2026-10-08

### Thêm

- **Phiên chat — tìm trong hội thoại:** nút kính lúp trên đầu khung tin mở bảng tìm chỉ trong hội thoại đang mở (không phân biệt hoa thường và dấu, tô sáng chỗ trùng, 30 kết quả mỗi trang). Bấm một kết quả thì khung tin tải đoạn quanh tin đó, cuộn tới và viền vàng tin; kéo xuống tải tiếp tin mới hơn, hoặc bấm **Về tin mới nhất**.
- **Phiên chat — bảng Ảnh/Video · Tệp · Link** giống Zalo: lưới ảnh (bấm để xem lớn, video mở ở thẻ mới), danh sách tệp có nút **Tải về**, danh sách link (thẻ link và link trong chữ, bỏ link ảnh/tệp của Zalo). Máy tính: bảng nằm bên phải; điện thoại: phủ cả màn hình.
- **Phiên chat — ảnh, tệp, video ngay trong khung tin:** ảnh thu nhỏ bấm để xem lớn (← → chuyển ảnh, Esc đóng), thẻ tệp có nút **Tải về**, thẻ video có nút phát.
- API mới: `GET /api/chats/:threadId/search`, `GET /api/chats/:threadId/media?kind=photo|file|link`, `GET /api/chats/:threadId/messages?around=` / `?after=`, `GET /api/media/img?u=`.

### An toàn

- Ảnh đi qua dashboard (`/api/media/img`) vì CSP chỉ cho ảnh cùng nguồn. Chỉ nhận https và tên miền con của `zdn.vn`/`zadn.vn`; tự phân giải tên máy, từ chối nếu có địa chỉ nội bộ/máy mình/link-local rồi nối thẳng vào đúng IP đã kiểm (giữ SNI và kiểm chứng chỉ); chuyển hướng tối đa 2 lần, mỗi lần kiểm lại; quá hạn 10 giây; tối đa 5 MB đọc dần; chỉ jpeg/png/webp/gif và byte đầu tệp phải đúng loại; trả kèm `Cache-Control: private, max-age=3600`, `nosniff`, `Content-Security-Policy: default-src 'none'`; mỗi người tối đa 4 ảnh cùng lúc và 120 ảnh/phút, cả dashboard tối đa 6 ảnh cùng lúc (giữ RAM của VPS). Chặn thêm IPv4-compatible (`::/96`), NAT64 cục bộ (`64:ff9b:1::/48`), Teredo (`2001::/32`). Không đệm ảnh trên máy chủ; đăng xuất gửi `Clear-Site-Data: "cache"` để trình duyệt xoá ảnh đã đệm.
- Tệp và video không bao giờ đi qua dashboard: chỉ là link ngoài mở thẻ mới (`rel="noopener noreferrer"`), và chỉ khi là https trên máy chủ tệp/video của Zalo.

## [1.24.0] — 2026-10-08

### Thêm

- **Xưởng tạo sản phẩm:** người không phải chủ nhân nhờ bot làm slide PowerPoint có ảnh AI/ảnh web, giáo án 5512, văn bản NĐ30/Đoàn/Đảng, đề kiểm tra, đề KHTN tiếng Anh, SKKN, 6 loại trò chơi, thí nghiệm ảo, video giải thích (viết tay, cắt dán, Vox) và video bài giảng từ slide bằng 2Anh Studio; bot tự gửi tệp vào đúng cuộc trò chuyện. Công cụ mới `zalo_studio`.
- **Văn bản Đoàn** dựng bằng bộ sinh cố định theo thể thức của skill `soan-van-ban-doan` và được bộ kiểm của skill soát.
- **Dashboard:** hộp "Xưởng tạo sản phẩm" (4 nút) ở Mặc định, từng nhóm, Nhắn riêng và từng người; mục **Hạn mức xưởng** (hạn mức riêng từng người thắng số của nhóm, số của nhóm thắng số mặc định); Sức khoẻ máy chủ hiện lượt dùng, token và số ảnh xưởng theo người.
- Plugin ghi `studio-policy.json` ngay lúc nạp để dashboard khoá nút Video đúng từ đầu (trước đây chỉ ghi sau lần nhờ xưởng đầu tiên).

### Trả lượt

- Chỉ trả lượt khi việc hỏng vì **lỗi máy chủ** và **chưa tốn gì** (không ảnh, token dưới ngưỡng nhỏ); mỗi người mỗi ngày được trả **tối đa bằng số lượt hạn mức** của mình. Việc hỏng vì nội dung, hoặc sau khi đã tốn token/ảnh, vẫn tính lượt.
- Gateway khởi động lại giữa việc: sổ lượt ghi dần token/ảnh nên việc đã tốn bị ghi `failed` và tính lượt; việc chưa tốn gì được trả lượt (vẫn chịu trần trả mỗi ngày). Trước đây mọi việc dở đều được trả lượt.

### An toàn

- AI viết nội dung cho xưởng không có công cụ nào và chỉ được xin ảnh; ảnh do mã cố định vẽ/tải (chỉ https, chặn địa chỉ nội bộ, nối thẳng IP đã kiểm, kiểm byte đầu, có trần số ảnh). Bộ dựng là script cố định chạy trong tiến trình con không có khoá; trên Linux trong hộp cát systemd (user `nobody`, không thấy `/root`). Tệp gửi trả chỉ vào đúng cuộc trò chuyện người nhờ.
- Nút xưởng thiếu hoặc đọc lỗi = tắt. Máy Windows: video luôn tắt.
- Hộp cát bước có mạng (đọc giọng) vẫn chặn `localhost`, mạng nội bộ và địa chỉ của chính máy chủ, nhưng nay cho phép DNS: `IPAddressAllow` cho stub `127.0.0.53` và các máy chủ DNS trong `/etc/resolv.conf` chỉ khi chúng nằm ở dải bị chặn (không bao giờ mở loopback khác, địa chỉ máy chủ hay địa chỉ metadata đám mây). Bước không mạng không đổi.
- Khởi tạo xưởng dừng các đơn vị `zalo-studio-*` còn sống sau khi gateway khởi động lại và xoá thư mục việc mồ côi (chỉ thư mục đúng dạng mã việc).

### Sửa

- Nút Video bị chính sách máy chủ khoá nay gửi `studioVideo: false` khi lưu, giao diện và giá trị lưu khớp nhau.
- Lời gợi ý hạn mức nói rõ hạn mức riêng từng người thắng số của nhóm và số mặc định ("0 = không ai trong nhóm được nhờ, trừ người có hạn mức riêng").

### Kiểm thử

- 597 test JS (593 qua, 4 bỏ qua trên Windows, 0 hỏng) và 420 test Python, đều xanh.

## [1.23.1] — 2026-10-07

### Sửa (giao diện dashboard, rà theo UI/UX Pro Max)

- **Nhắn riêng gọn lại:** chia 3 hộp (Ai được nhắn · Tính năng chung · Danh sách người). Mỗi người là một dòng gập có tóm tắt ("Riêng · 2 tính năng tắt"), bấm "Chỉnh" mới mở, mỗi lúc chỉ mở một người; ô thêm người gập sẵn; có lọc theo tên/UID và "Có chỉnh riêng". Trang 20 người từ ~6700px còn ~1900px.
- **Thanh Lưu dính đáy** ở Phân quyền (nhắn riêng và nhóm): luôn thấy số thay đổi chưa lưu, có nút Hoàn tác. Cột danh sách nhóm đứng yên khi cuộn; khung nhóm chia 2 cột.
- **Điện thoại:** thanh trên còn 4 mục chính + "Thêm ▾"; vùng bấm tối thiểu 44px; tiêu đề hội thoại không còn vỡ dòng.
- **Nhật ký** viết thành câu dễ hiểu, chi tiết kỹ thuật gập vào "Chi tiết kỹ thuật", chỉ đánh dấu dòng lỗi.
- **Sức khoẻ máy chủ:** dưới 4 ngày dữ liệu AI thì chỉ hiện số, biểu đồ 24 giờ có nhãn trục dọc và ghi rõ đã có dữ liệu bao lâu.
- Chữ nhỏ nhất nâng lên 12,5px; phần bị tắt không còn làm mờ chữ giải thích; thẻ Tổng quan không còn khoảng trắng lớn.

## [1.23.0] — 2026-10-07

### Thêm

- **Dashboard: Nhắn riêng** trong Phân quyền Bot. Chọn ai được nhắn riêng với bot (chỉ chủ nhân, chủ nhân và một danh sách người, hoặc mọi người), bật/tắt 8 tính năng khi nhắn riêng, và tính năng riêng cho từng người trong danh sách. Lưu là có hiệu lực ngay; chủ nhân luôn được miễn. Chưa lưu thì bot vẫn theo `ZALO_DM_POLICY`. Trang báo vàng khi chọn cho người ngoài nhắn mà `.env` thiếu `ZALO_ALLOW_ALL_USERS=true`.
- **Dashboard: Sức khoẻ máy chủ.** CPU, RAM, ổ đĩa, thời gian chạy và biểu đồ 24 giờ; trạng thái các dịch vụ của bot; lượt gọi AI và token theo ngày lấy từ `state.db` của Hermes (không có chi phí bằng tiền). Chạy trên cả VPS Linux và máy Windows.
- **Cảnh báo Telegram khi máy chủ quá tải**: ổ đĩa trên 90 %, RAM trên 90 % suốt 5 phút, CPU bận trên 90 % suốt 10 phút — báo một lần, nhắc lại sau 6 giờ, báo khi bình thường lại; mỗi loại cảnh báo có gợi ý xử lý riêng.

### An toàn

- Quyền nhắn riêng được kiểm ở hai lớp: plugin Hermes (cửa vào tin nhắn và công cụ) và kết nối Zalo (lớp thứ hai, từ chối lệnh gửi ra cho lượt của người không được phép). Đọc quyền lỗi thì quay về `ZALO_DM_POLICY`, không bao giờ mở rộng hơn.
- Trang Sức khoẻ máy chủ chỉ chạy lệnh đọc (`systemctl list-units`) trên Linux, không chạy lệnh nào trên Windows; tên dịch vụ hệ thống chỉ Quản trị thấy.
- Phải cập nhật cùng lúc plugin Hermes, kết nối Zalo và dashboard; dashboard cũ lưu phân quyền sẽ làm rơi mục `dm`.

## [1.22.0] — 2026-10-07

### Thêm

- **Dashboard: Thương hiệu.** Đổi tên, logo và màu; 6 màu gợi ý hoặc nhập mã, kiểm chữ trắng đọc được (≥ 4,5 : 1); xem trước thanh bên và trang đăng nhập trước khi lưu; bật/tắt dòng "Vận hành bởi 2Anh AI"; khôi phục mặc định. Trang đăng nhập hiện thương hiệu ngay khi chưa đăng nhập. Quản trị và Chủ bot đều chỉnh được; mọi lần đổi ghi vào Nhật ký.
- **Dashboard: Chủ nhân bot** (chỉ Quản trị). Thêm/bỏ UID chủ nhân ngay trên dashboard, kèm tên Zalo của từng người; không bao giờ để bot mất chủ nhân cuối cùng. Lưu xong có dải vàng nhắc khởi động lại trợ lý — nút khởi động lại áp dụng cho cả kết nối Zalo lẫn trợ lý. Nếu `.env` riêng của bot cũng ghi danh sách chủ nhân (và đang đè lên), trang báo đỏ.
- **Người dùng** có cột "Đăng nhập gần nhất".

### Sửa

- Thẻ "Lỗi gần nhất" ở Tổng quan nói rõ chuyện gì xảy ra và nên làm gì, thay cho câu chung "xem log cục bộ"; Quản trị thấy thêm mã lỗi.
- Thanh bên cao đủ chiều cao màn hình.
- Nút chọn tệp ảnh hiện tiếng Việt.
- Thanh trên cùng trên điện thoại không còn giãn/nổi lơ lửng ở trang ngắn.

### An toàn

- Logo chỉ lưu dạng PNG ≤ 256 px đã kiểm từng byte, không nhận SVG; logo và màu phục vụ cùng nguồn, giữ nguyên chính sách bảo mật nội dung (CSP).
- Dashboard chỉ đọc và sửa đúng dòng `ZALO_ALLOWED_USERS` trong `.env` của Hermes, giữ bản trước ở `.env.bak`.

## [1.21.0] — 2026-10-07

### Thêm

- **Dashboard: Phân quyền Bot theo nhóm.** Mỗi nhóm có công tắc Hoạt động, Chỉ trả lời khi được tag và 9 tính năng (tra cứu web, gửi và tạo tệp, tin nhắn thoại, nhắc hẹn, hẹn giờ cho nhóm, kho tài liệu, sổ người quen, tra cứu học thuật, video); có mục Mặc định — nhóm chỉnh riêng chỉ giữ những mục khác mặc định, mục còn lại đi theo Mặc định. Quản trị và Chủ bot đều chỉnh được; mọi lần lưu ghi vào Nhật ký. Trang cảnh báo khi rời đi lúc còn thay đổi chưa lưu.
- **Bot áp dụng phân quyền ngay khi lưu**, không cần khởi động lại: công cụ được kiểm tra đúng lúc gọi, và lượt của thành viên kèm một dòng "Nhóm này đang tắt: …" liệt kê tính năng đang tắt, nên bot không hứa việc mình không được làm; chủ nhân không bao giờ bị chặn. Tắt "Hẹn giờ cho nhóm" chỉ chặn tạo việc mới.
- **Nhóm tắt "Hoạt động":** bot bỏ qua tin của thành viên (không trả lời) nhưng vẫn giữ làm ngữ cảnh khi chủ nhân hỏi. Việc hẹn giờ do thành viên tạo không còn gửi tin chữ vào nhóm đang tắt; muốn dừng hẳn, nhờ chủ nhân xoá việc đó. Việc chủ nhân hẹn vẫn gửi.

### Sửa

- Hồ sơ người quen giờ thực sự được nạp (trước đó lệnh nạp mô-đun bị sai nên hồ sơ không bao giờ hiện).
- Hồ sơ người quen được đóng khung là thông tin do chính người đó tự khai, không phải sự thật đã kiểm chứng.
- `permissions.json` có BOM (ví dụ lưu bằng Notepad) vẫn đọc được.
- Bản cài dở (chỉ cập nhật một phần tệp plugin) vẫn trả lời bình thường thay vì im lặng.
- Tắt một tính năng trong nhóm không còn âm thầm đổi cách trả lời khi được tag: dashboard đọc cờ `ZALO_GROUP_REPLY_ONLY_TAGGED` đúng chỗ bot đọc (`.env` và `config.yaml` của Hermes), lần lưu đầu ghi cờ đó vào Mặc định một lần, không ghi vào từng nhóm. Tệp đã lưu bằng bản trước được dọn khi lưu lại mà không đổi hành vi.
- Dashboard cũng đọc được `permissions.json` có BOM.
- Nhóm tắt "Sổ người quen": bot không kèm hồ sơ người nhắn vào lượt của thành viên; câu từ chối công cụ không gợi ý công cụ thuộc tính năng đang tắt.
- Bot không đọc được `permissions.json` vì quyền tệp thì log ERROR nói rõ, không gọi là tệp hỏng; `npm run doctor` trên Linux cảnh báo khi user chạy hermes-gateway không đọc được tệp này.
- Lưu phân quyền trên Windows thử lại khi tệp đang bị khoá tạm.

### An toàn

- Không có `permissions.json` → bot hoạt động y như bản trước. Tệp hỏng → bot dùng mặc định (mọi tính năng bật) và ghi cảnh báo, không bao giờ im lặng.

## [1.20.0] — 2026-10-07

### Thêm

- **Dashboard: Phiên chat.** Danh sách hội thoại, tìm trong nội dung tin nhắn (không phân biệt hoa thường và dấu: "hoc sinh" thấy "học sinh"), cuộn lên để xem tin cũ, xem tin với tin của bot bên phải, nhắn tay dưới tên bot (tối đa 10 tin/phút mỗi người, chỉ vào hội thoại đã có). Đọc lịch sử ở chế độ chỉ đọc nên kết nối Zalo tắt vẫn xem được.
- **Dashboard: Nhật ký.** Gộp việc bot làm và việc làm trên dashboard: lúc nào, ai, làm gì, ở đâu, kết quả; lọc "chỉ lỗi". Chủ bot thấy nhãn dễ hiểu, Quản trị thấy thêm mã kỹ thuật.
- **Tổng quan:** thẻ "Tin nhắn hôm nay" (nhận/gửi tính từ 0 giờ giờ Việt Nam) và 5 nhóm sôi nổi nhất.

### Sửa

- Nhật ký hoạt động của dashboard bỏ qua dòng hỏng thay vì báo lỗi.
- Nhật ký kiểm toán ghi lần đăng nhập thất bại bằng tên tài khoản không có thật là "Người lạ", không hiện chữ đã gõ.
- Mã đăng nhập không bao giờ hiện ra trên dashboard.

## [1.19.0] — 2026-10-07

### Thêm

- **Dashboard quản trị (giai đoạn 1).** Trang web riêng, chỉ nghe `127.0.0.1` (mặc định cổng 3880): xem tình trạng bot, quét lại mã QR Zalo, tạo tài khoản cho khách, đăng nhập bằng mã gửi qua Zalo, cảnh báo qua Telegram.
- **Bộ cài tự cài dịch vụ dashboard.** Linux có root và systemd: ghi `zalo-dashboard.service` rồi bật ngay. Windows: thêm `zalo-dashboard.vbs` chạy ẩn vào thư mục Startup. Không cài được thì in hướng dẫn chạy tay, không làm hỏng lần cài. Bỏ qua bằng `--no-dashboard`.
- Bộ cài in link thiết lập tài khoản Quản trị đầu tiên (dùng một lần, 24 giờ) và khối Caddy khi `ZALO_DASHBOARD_URL` là `https://…`.
- `npm run doctor` thêm ba mục cảnh báo: `dashboard-running`, `dashboard-admin`, `dashboard-telegram`.
- `npm run uninstall:hermes` gỡ cả dịch vụ dashboard (giữ nguyên dữ liệu).
- Biến tuỳ chọn mới trong `.env`: `ZALO_DASHBOARD_PORT`, `ZALO_DASHBOARD_URL`, `ZALO_SIDECAR_RESTART_CMD`, `ZALO_ASSISTANT_RESTART_CMD`.

### Sửa

- Giãn nhịp tự nối lại kết nối Zalo khi nó chết (5 s → 5 phút), tránh khởi động lại dồn dập; bị Zalo đá phiên (mã 3000/3003) thì đánh dấu "cần quét QR lại" thay vì thử mãi.
- Bị Zalo đá phiên thì quét QR lại được ngay, không phải khởi động lại bot.
- Canh gác 30 giây: Zalo mất phiên → báo sau 2 phút; bot ngừng nhận tin quá 10 phút → báo; kết nối Zalo treo → tự khởi động lại một lần rồi báo; hồi phục → báo.
- Tin nhắn chứa mã đăng nhập dashboard không bị lưu vào lịch sử chat.

## [1.18.0] — 2026-10-06

### Thêm

- **`zalo_academic_search` có thêm nguồn và việc mới, ai trong nhóm cũng dùng được.**
  - `source=openalex`: phủ rộng mọi ngành, có số trích dẫn, link PDF mở và tóm tắt.
  - `source=core`: bài toàn văn từ kho lưu trữ của các trường đại học.
  - `action=find_pdf`: tìm bản PDF miễn phí hợp pháp của một DOI, lấy từ OpenAlex (cùng dữ liệu
    Unpaywall, không cần email) và CORE; bỏ qua các bản phải trả phí.
  - `action=fulltext`: đọc toàn văn bài trên PubMed Central theo DOI hoặc PMCID.
  - `action=journal`: tra tạp chí trên DOAJ theo ISSN hoặc tên, gồm phí đăng bài, giấy phép và
    hình thức bình duyệt. Tra theo tên chỉ tính là có trong DOAJ khi trùng đúng tên.
- Khoá tuỳ chọn `CORE_API_KEY`, `OPENALEX_API_KEY` trong `.env` của Hermes. Không có khoá vẫn chạy,
  chỉ ít lượt hơn. Bị giới hạn lượt (HTTP 429) thì báo người dùng thử lại sau.

### Sửa

- DOAJ chặn mọi User-Agent có chữ "bot", nên lời gọi DOAJ dùng User-Agent riêng.

## [1.17.0] — 2026-10-05

### Thêm

- **Lệnh `/model` cho chủ nhân, gõ ngay trong Zalo.** `/model` cho xem model đang dùng; `/model list`
  hiện danh sách chọn nhanh (`ZALO_MODEL_CHOICES`), `/model list all` hoặc `/model list <chữ>` lấy từ
  `<base_url>/models`; `/model <tên>` đổi model, `/model default` quay về `ZALO_MODEL_DEFAULT`.
  Lệnh đổi model cho cả bot bằng cách chỉ sửa dòng `model.default` trong `config.yaml`, giữ nguyên
  chú thích. Gateway tự đọc lại config, nên mọi nhóm chạy model mới từ tin tiếp theo. Tên model
  không có trên endpoint, hoặc endpoint không trả lời, thì bot từ chối và không sửa gì.

### Đổi

- `/model` gõ trong Zalo không còn tới lệnh `/model` gốc của Hermes (lệnh đó đổi theo phiên).
  Người không phải chủ nhân gõ `/model` thì bot bỏ qua.

## [1.16.0] — 2026-09-30

### Thêm

- **Kết bạn theo lệnh chủ bot, và "kết bạn xong thì lập nhóm".** Ba công cụ chỉ chủ nhân, nằm sau
  công tắc `ZALO_FRIEND_TOOLS` (mặc định tắt): `zalo_send_friend_request`,
  `zalo_accept_friend_request` và `zalo_friend_group`. Với `zalo_friend_group`, sidecar
  (`zalo-friends.js`) gửi lời mời rồi giữ kế hoạch ở `data/friend-groups.json`: người đầu tiên đồng
  ý thì tạo nhóm ngay gồm người đó và chủ nhân, ai đồng ý sau được thêm vào, kết quả báo lại đúng
  cuộc trò chuyện đã ra lệnh. Nghe sự kiện `friend_event` của zca-js và cứ 10 phút hỏi lại
  `getFriendRequestStatus`; kế hoạch hết hạn sau 30 ngày. Lập kế hoạch cần mã xác nhận khi bật
  `ZALO_CONFIRM_DANGEROUS`.
- **Lời mời kết bạn người lạ gửi tới bot không bao giờ tự đồng ý** — khi bật công tắc, bot nhắn riêng
  báo chủ nhân (mỗi người một lần trong 12 giờ).

### Đổi

- Lời mời kết bạn, tạo nhóm và thêm người của kế hoạch đều xin lượt từ bộ giới hạn nhịp như lệnh
  thường (`acquireSendQuota`); lệnh kết bạn bị tắt không trừ hạn mức. Kế hoạch được lưu trước rồi
  gửi lời mời nền, nên danh sách dài không làm quá hạn ack và bị lập lại; kế hoạch trùng bị từ chối.

## [1.15.2] — 2026-09-29

### Sửa

- **Bot không gửi được ảnh.** zca-js bắt buộc có `imageMetadataGetter` trong options của
  `new Zalo(...)`; sidecar chưa truyền nên mọi lần gửi ảnh nổ `ZaloApiMissingImageMetadataGetter`
  trước khi kịp gọi Zalo. Thêm `image-metadata.js` đọc kích thước PNG/JPEG/GIF/BMP/WebP từ header
  (không thêm dependency), truyền vào qua `zaloOptions()` ở cả đăng nhập QR lẫn kết nối lại.

## [1.15.1] — 2026-09-28

### Sửa

- **Lời chào có tag bị Zalo từ chối không được gửi lại dạng chữ thường.** Biểu thức kiểm mã lỗi
  trong `sendSystemNotice` thiếu dấu `\` (`/^-?d+$/`) nên không bao giờ khớp mã số của Zalo.

## [1.15.0] — 2026-09-28

### Thêm

- **Chào thành viên mới theo đợt, có tag tên.** Sidecar nghe sự kiện vào nhóm và, ở những nhóm
  chủ bot đã bật, gom người mới lại: đủ `batchSize` người (mặc định 5) thì gửi một tin tag tên tất
  cả kèm lời chào; chưa đủ thì sau `maxWaitMinutes` (mặc định 15) vẫn gửi cho những người đã vào.
  Lời chào là chữ cố định chủ bot duyệt, không qua LLM. Cấu hình lưu ở `data/welcome.json`
  (đổi chỗ bằng `ZALO_WELCOME_FILE`), sửa qua công cụ chỉ chủ nhân `zalo_group_welcome` — lệnh
  bridge `welcome_config` cũng chỉ nhận vai chủ nhân. Zalo từ chối tag thì gửi lại chữ thường.

## [1.14.2] — 2026-09-27

### Sửa

- **Thẻ màu trong câu in nghiêng lộ nguyên văn.** Phần trong `*…*` / `_…_` bị chép thẳng, không
  dịch markup bên trong — tin thật ngày 27/9 hiện "[orange]Hải Phòng[/orange]" và cả dấu ` quanh
  chữ. Nay in nghiêng dịch màu, `mã`, liên kết bên trong như in đậm.

### Đổi

- **Hướng dẫn màu chữ chuyển từ "hạn chế" sang "phải có ở đúng chỗ":** tin có nội dung thông tin
  (tóm tắt, thông báo, hướng dẫn, giới thiệu, danh sách) phải có 2–5 chỗ tô màu ở hạn chót, con số
  chính, trạng thái, điều kiện, lưu ý; kèm ví dụ một bản tóm tắt đúng mức. Chỗ đã tô màu thì bỏ in
  đậm ở chính cụm đó.

## [1.14.1] — 2026-09-27

### Sửa

- **Tin sát trần có tag nhiều người không còn mất định dạng.** Ngân sách 3000 byte mỗi tin chỉ tính
  chữ và định dạng, còn tag `@Tên` được gắn sau khi cắt (~50 byte mỗi tag). Tin gần đầy mà tag
  nhiều người có thể vượt ngưỡng, bị Zalo từ chối rồi gửi lại dạng chữ trơn — mất cả màu, in đậm
  lẫn tag. Nay mỗi "@" được giữ chỗ 60 byte khi cắt tin.

### Đổi

- **Hướng dẫn trình bày mặc định có quy ước màu chữ theo ngữ cảnh:** đỏ cho cảnh báo, hạn chót,
  việc bắt buộc; xanh cho đã xong/đạt/đúng; cam cho lưu ý, đang chờ. Chỉ tô cụm ngắn, tối đa ~5
  chỗ mỗi tin, không vừa in đậm vừa tô màu cùng một cụm. Mục độ dài ghi đúng trần ~3000 byte tính
  cả định dạng. Khách đã tự viết hướng dẫn riêng thì trình cài giữ nguyên bản của khách.

## [1.14.0] — 2026-09-26

### Thêm

- **Video không có phụ đề vẫn tóm tắt được.** `zalo_video_info` không tìm thấy phụ đề thì tải
  riêng phần âm thanh (mp3 mono 16 kHz, nhỏ) rồi chép lời bằng **chính STT Hermes đang cấu hình**
  (`transcribe_audio`) — Whisper cục bộ, Groq, OpenAI hay một router đều chạy như nhau, plugin
  không gắn cứng nhà cung cấp nào. Người trong nhóm: video ≤ 20 phút; chủ nhân ≤ 40 phút; cả bot
  mỗi lúc chép một video. Vẫn qua đủ các lớp chặn của tải video (dò `-J`, không livestream/danh
  sách phát, nguồn tải không trỏ vào mạng nội bộ). Kết quả ghi rõ "chép tự động từ âm thanh".
- **PDF bản quét đọc được.** PDF không rút được chữ thì adapter dựng 5 trang đầu thành ảnh JPEG
  (cạnh dài ≤ 1800 px, trong tiến trình con có hạn giờ 60 giây) và gửi kèm tin như ảnh chụp, để
  mô hình đọc bằng thị giác — không cần dịch vụ OCR hay khoá nào thêm. Prompt ghi rõ "bản quét,
  N/M trang đầu gửi kèm dưới dạng ảnh". Tối đa 5 ảnh trang cho cả lượt; mỗi tệp chỉ dựng một lần
  (nhớ theo sha256 — tệp trong ngữ cảnh nhóm không bị dựng lại mỗi lần có người tag bot); cả bot
  tối đa 2 việc dựng cùng lúc, hết chỗ thì bỏ qua.
- Chép lời: khoá chỉ nhả khi luồng chép lời thật sự xong (tối đa 10 phút), âm thanh tải về ≤
  150 MB, lỗi chi tiết của STT chỉ ghi log — người dùng nhận thông báo chung.

## [1.13.0] — 2026-09-26

### Thêm

- **Người trong nhóm hỏi y tế, khoa học là bot tra bài báo đã bình duyệt.** Công cụ công khai
  mới `zalo_academic_search`: PubMed (y sinh, kèm tóm tắt), Crossref (mọi ngành) và tạo trích
  dẫn chuẩn từ DOI (APA, IEEE, Vancouver, Harvard, Chicago, MLA). Mô tả công cụ dặn bot dùng nó
  TRƯỚC web search cho câu hỏi sức khoẻ/thuốc/bệnh, trả lời kèm tác giả (năm) và link, chỉ dẫn
  bài công cụ trả về, và nhắc gặp bác sĩ khi cần.
- Chỉ đọc, không cần khoá, chỉ gọi ba địa chỉ cố định (NCBI, Crossref, doi.org). Không giới hạn
  lượt theo người; mọi lời gọi NCBI đi qua một nhịp chung ~2,5 lần/giây để cả bot không bị NCBI
  chặn (giới hạn của họ là 3 lần/giây mỗi IP khi không có khoá).

## [1.12.0] — 2026-09-26

### Thêm

- **Người trong nhóm nhờ bot chuyển PDF sang Word, gộp và tách PDF.** Công cụ công khai mới
  `zalo_pdf` (`to_word`, `merge`, `split`): làm trên tệp PDF người dùng gửi — tin vừa gửi, tin
  được reply, hoặc vài tin ngay trước đó khi câu hỏi nhắc "file/pdf/gộp/tách/vừa gửi" — rồi gửi
  kết quả vào **đúng nhóm đang chat** và xoá tệp tạm. Công cụ không nhận đường dẫn từ mô hình:
  adapter ghi danh sách tệp của lượt vào turn, công cụ chỉ chọn theo số thứ tự ("PDF số 1, 2…"
  ghi sẵn trong prompt). Tin gửi tiếp của cùng người khi bot đang bận cũng được gom vào.
- Giới hạn: chỉ trong nhóm (nhắn riêng chưa hỗ trợ), mỗi người 5 lần/giờ (chủ nhân không giới
  hạn), cả bot mỗi lúc một việc PDF; tệp ≤ 30 MB, ≤ 500 trang, sang Word ≤ 60 trang, gộp ≤ 10
  tệp. Chỉ nhận tệp có chữ ký `%PDF-`; tệp có mật khẩu hay bản quét ảnh được báo rõ.
- **Chống PDF làm treo máy:** việc nặng chạy trong tiến trình con, quá 120 giây hoặc lượt bị huỷ
  thì giết cả cây; số trang kiểm ngay lúc mở; pdf2docx báo lỗi thay vì âm thầm bỏ trang hỏng.
- Cần `uv pip install --python <venv Hermes> pymupdf pdf2docx`; `npm run doctor` báo thiếu.

## [1.11.1] — 2026-09-26

### Bảo mật

- **Người trong nhóm không còn gọi được công cụ MCP mặc định.** Hermes cấp mọi MCP server cho
  mọi nền tảng, và từ 1.4.1 lớp chặn của plugin cho người ngoài gọi mọi công cụ MCP — cắm một
  server dọn ổ đĩa, chạy Apify tốn tiền hay đọc Gmail là người lạ trong nhóm gọi được ngay.
  Nay mặc định chặn; chủ nhân mở từng server/công cụ bằng `ZALO_PUBLIC_MCP` trong `.env` của
  Hermes (tên server `rag`, toolset `mcp-rag`, tên công cụ, cho phép glob; `*` là mở hết như
  cũ). Không đọc được hồ sơ bí mật (multiplex không có scope) thì coi như không mở gì. Chủ
  nhân vẫn dùng mọi MCP như trước.
- **Nâng cấp:** ai đang cho nhóm dùng một MCP server (vd. kho RAG) cần thêm
  `ZALO_PUBLIC_MCP=<tên server>`. `npm run doctor` liệt kê server đang cấu hình và server nào
  đã mở cho nhóm.

## [1.11.0] — 2026-09-26

### Thêm

- **Người trong nhóm nhờ bot đọc và tải video.** Hai công cụ công khai mới:
  - `zalo_video_info` — đọc tiêu đề, kênh, thời lượng, mô tả và phụ đề/lời thoại của video
    YouTube, TikTok, Facebook, Instagram, X, Vimeo, Dailymotion để bot tóm tắt. Không tải
    video. Video không có phụ đề thì bot được dặn chỉ tóm tắt từ tiêu đề/mô tả, không đoán.
  - `zalo_video_download` — tải video Full HD (cạnh ngắn ≤ 1080, TikTok không logo, ưu tiên
    h264/AAC để Zalo phát được), gửi vào **đúng nhóm đang chat**, gửi xong xoá tệp.
- **Chỉ tải khi người dùng thật sự yêu cầu:** tin nhắn chính tay họ gõ phải có cụm như
  “tải video/về/giúp”, “download”, “gửi file video” (bỏ qua chữ trong link; “quá tải”, “tải
  lên” không tính). Nội dung trang web hay mô tả video cài lệnh không kích hoạt được.
- Giới hạn cho người trong nhóm (chủ nhân chỉ chịu giới hạn dung lượng): video ≤ 20 phút và
  ≤ 300 MB, mỗi người 3 lượt tải/giờ (tải hỏng cũng tính) và 20 lượt đọc video/giờ, cả bot
  mỗi lúc tải một video. Không tải livestream, danh sách phát hay cả kênh — với mọi người.
- Cần `uv pip install --python <venv Hermes> "yt-dlp[default,curl-cffi]" youtube-transcript-api`
  và ffmpeg; Node (đã có sẵn cho sidecar) để giải mã YouTube. `npm run doctor` báo thiếu.

### Sửa

- **Link Google Sheets/Docs/Slides công khai đọc được.** `zalo_web_read` trước chuyển link
  sang đường `/export` rồi nhờ `web_extract` đọc, nhưng dịch vụ đọc trang trả “Content was
  inaccessible” dù tài liệu công khai — nhóm gửi sheet mà bot báo không đọc được. Nay bot tải
  thẳng bản xuất văn bản; tài liệu chưa bật chia sẻ thì báo rõ lý do. Tệp Drive (`/file/d/`)
  giữ đường cũ.
- **Trang web `web_extract` không đọc được thì bot tự tải và bóc chữ**, qua HTTP client chống
  SSRF của Hermes (kiểm IP lúc mở kết nối và sau mỗi lần chuyển hướng, không theo proxy môi
  trường, tối đa 3 MB / 30 giây).

## [1.10.11] — 2026-09-25

### Sửa

- **Một link hỏng không còn làm bot “im lặng”.** Ngày 25/9 một link `https://…/jev-ultrafast.git`
  trong thẻ chia sẻ bị coi là tệp đính kèm; bot tải mãi không xong, mà vòng đọc tin lại xử lý
  tuần tự nên mọi tin đến sau — kể cả tin nhắn riêng của chủ nhân — phải chờ gần 3 phút. Ba lớp
  chặn:
  - **Lọc link:** chỉ tải tệp nằm trên CDN của Zalo, hoặc URL/tên tệp có đuôi tệp rõ ràng. Link
    người dùng dán (github.com, trang tin…) để nguyên trong chữ, bot đọc bằng `zalo_web_read`.
  - **Hạn giờ tải:** mỗi tệp tối đa 15 giây, quá thì báo “chưa tải được tệp” thay vì treo.
  - **Mỗi hội thoại một hàng đợi:** tin trong cùng một chat vẫn lần lượt, nhưng một chat kẹt
    không chặn chat khác; tin nhắn riêng của chủ nhân luôn được trả lời ngay.

## [1.10.10] — 2026-09-15

### Sửa

- **Tệp Word theo kỹ thuật trình bày Nghị định 30/2020/NĐ-CP** (theo skill
  `soan-van-ban-doan`, profile `nd30`) thay cho bản tô màu của 1.10.9: A4, lề 20/20/30/15 mm,
  Times New Roman 14 **màu đen**, căn đều hai lề, thụt dòng đầu 1 cm, cách đoạn 6 pt; gạch đầu
  dòng gõ tay `-`/`+` (không dùng danh sách tự động của Word); bảng viền đen, hàng tiêu đề đậm
  lặp lại mỗi trang, không tách hàng qua hai trang; số trang giữa lề trên, không hiện ở trang 1.
  Giáo án, đề, danh sách không phải văn bản hành chính nên không có khối quốc hiệu. PDF,
  PowerPoint, Excel giữ phong cách có màu.

## [1.10.9] — 2026-09-15

### Cải thiện

- **Tệp bot tạo trình bày đẹp, dùng được ngay.** Cả bốn loại dùng chung bảng màu xanh đậm –
  xanh nhấn – nền nhạt:
  - **Word:** khổ A4, lề văn bản hành chính (trái 3 cm, còn lại 2 cm), Times New Roman 13,
    tiêu đề căn giữa có gạch chân màu, đề mục có màu, bảng dòng tiêu đề nền đậm chữ trắng và
    dòng xen kẽ, chữ đậm đổi màu nhấn, số trang ở chân trang.
  - **PDF:** A4, tiêu đề có vạch màu, đề mục màu, gạch đầu dòng chấm màu, bảng tô nền, "Trang x/y".
  - **PowerPoint:** 16:9, slide bìa nền xanh đậm, slide nội dung có dải tiêu đề màu, gạch đầu
    dòng chấm màu, cỡ chữ tự co theo số ý, số slide; slide không có ý thành slide chuyển phần.
  - **Excel:** dòng tiêu đề nền đậm chữ trắng, viền mảnh, dòng xen kẽ, đóng băng dòng đầu, bộ
    lọc, cột tự giãn, in vừa khổ A4 (ngang khi nhiều cột) và lặp dòng tiêu đề mỗi trang.
- Tên tệp giữ dấu cách cho dễ đọc ("Đề kiểm tra.docx") thay vì gạch dưới.
- Mô tả công cụ gợi ý bot soạn nội dung cho đẹp: chia mục rõ, dữ liệu dùng bảng, slide 3–6 ý.

## [1.10.8] — 2026-09-15

### Thêm

- **Thầy cô trong nhóm nhờ bot tạo được tệp Word, PowerPoint, Excel, PDF.** Công cụ công
  khai mới `zalo_make_file`: bot soạn nội dung (Markdown cho docx/pdf, danh sách slide cho
  pptx, bảng cho xlsx), công cụ dựng tệp trong thư mục tạm rồi gửi vào **đúng nhóm đang
  chat**, gửi xong xoá ngay. Không mở quyền ghi tệp, chạy lệnh hay chèn ảnh cho người ngoài;
  các việc khác (tạo ảnh, voice, video, bình chọn…) giữ nguyên chỉ chủ nhân.
- Giới hạn: chỉ trong nhóm (nhắn riêng chưa hỗ trợ), mỗi người **5 tệp/giờ** (chủ nhân không
  giới hạn), nội dung ≤ 30.000 ký tự, ≤ 40 slide (≤ 15 ý/slide), ≤ 5 trang tính × 2.000 dòng ×
  30 cột. Ô Excel bắt đầu bằng `=` được giữ dạng chữ để người ngoài không cài công thức. PDF
  dùng font có dấu tiếng Việt (Arial trên Windows, DejaVu Sans trên Linux, hoặc `ZALO_PDF_FONT`).
- Cần thư viện `python-docx python-pptx openpyxl fpdf2` trong venv Hermes; `npm run doctor`
  báo thiếu kèm lệnh cài.

## [1.10.7] — 2026-09-15

### Thêm

- **Công thức LaTeX tự đổi sang ký tự Unicode trước khi gửi Zalo.** Zalo không hiển thị
  LaTeX nên `$Ca^{2+}$` hiện nguyên dấu đô la và mũ. Cầu nối nay đổi trước khi gửi: chỉ số
  trên/dưới (`$K^+$` → K⁺, `$H_2O$` → H₂O, `x^2` → x²), mũi tên (`\rightarrow` → →,
  `\Rightarrow` → ⇒), so sánh (`\le` ≤, `\ge` ≥, `\ne` ≠, `\pm` ±, `\approx` ≈), chữ Hy Lạp
  (`\alpha` α, `\Delta` Δ, `\mu` μ…), phân số (`\frac{a}{b}` → a/b), căn (√), độ (°). Mã trong
  `` `…` ``, tên biến snake_case và giá tiền "$5 và $10" giữ nguyên. Hướng dẫn trình bày dặn
  bot viết thẳng Unicode, không dùng LaTeX.

## [1.10.6] — 2026-09-15

### Thêm

- **Bot tự bỏ phiếu và thêm phương án bình chọn.** Trước đây bot chỉ tạo, xem và khoá bình
  chọn nên khi chủ nhân nhờ "vote giúp" bot đành từ chối. Hai công cụ mới (chỉ chủ nhân gọi
  được): `zalo_vote_poll` chọn phương án theo `option_id` lấy từ `zalo_poll_detail` — danh
  sách rỗng là rút phiếu; `zalo_add_poll_options` thêm phương án mới vào bình chọn đang mở và
  có thể bỏ phiếu luôn cho phương án đó. Cầu nối mở thêm `votePoll`, `addPollOptions`.

## [1.10.5] — 2026-09-15

### Sửa

- **Tag cả nhóm được ở mọi nhóm tới 100 người.** Bản 1.10.4 chỉ cho bot tag `@All` khi là
  trưởng/phó nhóm; thực tế Zalo cho mọi thành viên tag cả nhóm ở nhóm tới 100 người, chỉ
  nhóm đông hơn mới cần trưởng/phó. Bot nay tag được khi nhóm có tối đa 100 người, hoặc khi
  bot là trưởng/phó nhóm. Nếu Zalo vẫn từ chối, cầu nối gửi lại tin dạng chữ thường như cũ.

## [1.10.4] — 2026-09-15

### Sửa

- **Tag cả nhóm (`@All`) thành tag Zalo thật.** Trước đây `@All` trong tin bot gửi luôn
  hiện dạng chữ vì bộ gắn tag chỉ biết tên thành viên. Nay `@All` được gắn tag cả nhóm
  (`uid: "-1"`) — nhưng chỉ khi bot là **trưởng hoặc phó nhóm**, vì Zalo chỉ cho hai vai
  này tag cả nhóm; không phải thì giữ nguyên dạng chữ và hướng dẫn trình bày dặn bot báo
  chủ nhân thay vì nói đã tag thành công. `@Alla`, `@All1`, `a@All` không bị tính.
  Thay cho bản Uyển Nhi tự sửa tại chỗ trên VPS ngày 15/9 (bản đó gắn tag cả nhóm ở mọi
  nhóm và chưa từng chạy vì sidecar chưa khởi động lại).

## [1.10.3] — 2026-09-14

### Sửa

- **Bot không còn gửi một tin thoại hai lần.** Khi được nhờ gửi voice, bot tạo âm thanh
  bằng `text_to_speech` rồi tự gửi bằng `zalo_send_voice`; sau đó gateway Hermes lại tự
  gắn `MEDIA:` của kết quả `text_to_speech` vào câu trả lời cuối và gửi thêm lần nữa (thấy
  ở nhóm VIBE WORKING (2), hai voice cách nhau 4 giây). Adapter nay nhớ tệp thoại đã gửi
  thành công theo từng chat trong 10 phút; cùng tệp vào cùng chat thì bỏ qua và trả lại kết
  quả lần trước. Gửi sang chat khác, hoặc tệp đã bị ghi đè nội dung, vẫn đi bình thường.

## [1.10.2] — 2026-09-14

### Sửa

- **Chủ nhân gọi tên bot trong nhóm không cần tag.** "Nhi ơi", "chào Nhi", "Nhi đâu",
  "nhờ Nhi" nay đánh thức bot khi người gọi là chủ nhân; người khác vẫn phải tag. Tag
  gõ tay viết thường (`@uyển nhi`) hoặc chỉ tên ngắn (`@nhi`) cũng được nhận. Phần
  này do chính Uyển Nhi sửa tại chỗ trên VPS theo yêu cầu của chủ nhân ngày 14/9, nay
  đưa về kho mã kèm test; bỏ một test Uyển Nhi thêm nhầm (cho người lạ hỏi kỹ thuật
  trong nhóm chỉ-chủ-nhân), trái với quy tắc đã chốt và vốn chạy hỏng.

## [1.10.1] — 2026-09-14

### Sửa

- **Tin thoại của bot phát được trên iPhone và Zalo PC.** Trước đây bot đổi âm thanh
  sang AAC thô rồi tải lên CDN tệp của Zalo; link trả về không có đuôi. Android tự dò
  định dạng nên nghe được, còn iPhone và Zalo PC thì không. Nay bot đóng gói M4A (AAC
  mono 44,1 kHz, 64k) với `-movflags +faststart` để khối thông tin nằm đầu tệp, và nối
  đuôi `.m4a` vào link CDN (CDN bỏ qua phần đuôi thêm vào, vẫn trả đúng tệp). Zalo chê
  đuôi `.m4a` thì tự lùi về cách gửi AAC cũ; lỗi mạng thì dừng, không tải lên hai lần.

## [1.10.0] — 2026-09-13

### Thêm

- **Đọc hết tin trong một khoảng thời gian để tổng hợp thảo luận.** `zalo_read_history`
  nhận thêm `since_hours` (tối đa 168 giờ) và `cursor`: đọc thẳng từ kho SQLite mà
  sidecar ghi liên tục, không gọi Zalo, lật trang tới hết và trả từng dòng gọn
  `[ngày giờ] Tên: nội dung`. Trước đây chỉ đọc được 100 tin gần nhất, không đủ cho
  một nhóm cộng đồng. Lệnh cầu nối mới `history_range` chỉ chủ nhân được dùng.
- Hướng dẫn trình bày thêm mục "Tổng hợp thảo luận nhóm": chỉ tổng hợp khi chủ
  nhân yêu cầu, đọc hết mọi trang trước khi viết, gom theo chủ đề.

## [1.9.4] — 2026-09-13

### Thêm

- **Nhóm chỉ chủ nhân gọi được bot** (`owner_only_groups` trong
  `platforms.zalo.extra`, hoặc biến `ZALO_OWNER_ONLY_GROUPS`). Dùng cho nhóm cộng
  đồng đông người mà bot vào để nghe và tổng hợp: người khác tag hay gọi tên
  bot đều không đánh thức bot, nhưng tin của họ vẫn được lưu và giữ làm ngữ
  cảnh, nên chủ nhân gọi là bot đọc được cả cuộc thảo luận. Nhóm khác không
  bị ảnh hưởng.

## [1.9.3] — 2026-09-13

### Sửa

- **Tệp PDF, DOCX lấy từ tin cũ trong nhóm không còn bị coi là ảnh.** Ai đó gửi
  tệp lên nhóm mà chưa tag bot, lúc sau mới tag nhờ đọc, thì bot móc tệp từ ngữ
  cảnh nhóm ra — nhưng ngữ cảnh chỉ giữ đường dẫn, bỏ mất tên và loại tệp. URL
  tệp của Zalo không có đuôi nên tệp bị đoán là ảnh rồi Hermes từ chối ("Refusing
  to cache non-image data"). Gặp thật ở nhóm y tế trên cả hai bot. Nay ngữ cảnh
  nhóm lưu kèm tên và loại tệp, và tệp móc lại dùng đúng thông tin đó.

## [1.9.2] — 2026-09-13

### Thêm

- **Gọi suông trong nhóm thì bot đọc lại 5 tin gần nhất.** Tag trơ hoặc gọi tên
  không kèm câu hỏi ("@Lăng Tiêu", "Lăng Tiêu ơi", "@Lăng Tiêu đâu rồi") nay
  được hiểu là "xem nhóm đang bàn gì đi": adapter kèm 5 tin gần nhất vào ngữ
  cảnh, và hướng dẫn trình bày dặn bot nói thẳng vào việc thay vì hỏi ngược
  "anh cần gì ạ?". Bộ nhớ ngữ cảnh nhóm nâng từ 5 lên 8 tin để luôn đủ 5 tin
  trước câu gọi.

## [1.9.1] — 2026-09-13

### Sửa

- **Tag trơ trong nhóm nay nhìn được tin vừa gửi.** Gửi sticker (hoặc ảnh) rồi
  tag bot mà không viết gì thêm thì trước đây bot hỏi lại "thầy cần gì ạ?":
  ngữ cảnh nhóm chỉ được móc ra khi câu hỏi có chữ kiểu "ảnh này", "cái đó".
  Nay một cái tag không kèm chữ nào được hiểu là "nhìn cái em vừa gửi".
  Thêm "sticker" và "nhãn dán" vào các từ khoá gợi ngữ cảnh.

## [1.9.0] — 2026-09-13

### Thêm

- **Bot đọc được sticker.** Tin `chat.sticker` của Zalo chỉ có ba con số
  `{id, catId, type}` nên trước đây rút chữ ra rỗng và bị bỏ ngay tại
  bot-handler — nhìn từ ngoài là bot lờ đi khi có người gửi nhãn dán. Nay cầu
  nối tra `getStickersDetail` để lấy nhãn chữ và ảnh tĩnh, gắn vào khung tin:
  lịch sử ghi `[Nhãn dán]` thay vì một dòng trống, còn model nhìn
  được cả hình lẫn chữ vẽ trong sticker. Kết quả tra được nhớ theo id nên một
  tràng sticker chỉ tốn đúng một lượt hỏi mỗi mẫu; tra hỏng thì vẫn báo có
  nhãn dán chứ không bỏ tin.
- `getStickersDetail` vào nhóm phương thức đọc công khai của cầu nối.

### Sửa

- Adapter tin danh sách đính kèm do cầu nối phân loại, thay vì loại bỏ mọi tin
  có kiểu nằm trong danh sách "không phải media". Danh sách đó sinh ra để chặn
  việc *đoán* URL từ thẻ chia sẻ link, nhưng nó chặn nhầm cả ảnh sticker.

## [1.8.0] — 2026-09-12

### Thêm

- **Tự chuyển ảnh JPEG XL sang JPEG.** Ảnh nào Zalo chỉ có bản `/gr/jxl/` thì
  adapter tải về, giải mã rồi lưu thành JPEG để model xem được, thay vì báo lỗi.
  Cần gói tuỳ chọn `pillow-jxl-plugin` (có wheel dựng sẵn cho Windows và Linux);
  thiếu gói thì vẫn báo đúng lý do và nhờ gửi lại dạng JPG như cũ.

## [1.7.1] — 2026-09-12

### Sửa

- **Ảnh Zalo bị từ chối vì "định dạng JXL".** Cùng một tấm ảnh, Zalo đưa hai
  đường dẫn: `/gr/jpg/<mã>/<id>.jpg` mở được và `/gr/jxl/<mã>/<id>` là JPEG XL
  mà Hermes không mở nổi. Bot vớ phải bản JXL rồi báo "chưa xem được hình" trong
  khi bản JPG nằm ngay cùng tin nhắn. Nay gom theo mã ảnh và bỏ bản JXL khi tấm
  đó còn bản đọc được; ảnh chỉ có mỗi bản JXL thì vẫn báo đúng lý do như cũ.

## [1.7.0] — 2026-09-12

### Thêm

- **Kiểm tra bài Fanpage có thật sự công khai không.** Graph API từng khai
  `is_published: true`, `is_hidden: false`, quyền "Công khai" cho một bài mà
  người ngoài không xem được (ca ngày 09/09/2026). Token của Page nhìn thấy mọi
  thứ, nên `facebook.public_visibility()` hỏi bằng đường không token — trình
  nhúng bài viết công khai. `zalo_fb_publish` trả kèm kết quả này khi đăng ngay,
  và công cụ mới `zalo_fb_check` soát lại bất kỳ bài nào theo ID (dùng cho bài
  hẹn giờ, sau khi tới giờ đăng).

### Sửa

- Hướng dẫn trình bày cấm bot tự viết script hay gọi thẳng Graph API để đăng
  Fanpage — đó là cách nó đi vòng qua cửa mã duyệt hôm 08/09 và tạo ra bài
  hỏng. Thiếu tham số thì báo chủ nhân, và chỉ được nói "đã đăng" sau khi kiểm
  tra hiển thị công khai.

## [1.6.2] — 2026-09-12

### Sửa

- **Thẻ chia sẻ link bị tải về như ảnh.** Thẻ link của Zalo (`chat.recommended`:
  TikTok, Facebook, Google Meet, Drive…) cũng mang `href` và ảnh thu nhỏ như tin
  ảnh, nên bot tải link về rồi báo "không đọc được ảnh". Nay chỉ tin thật sự có
  media (ảnh, tệp, video, thoại) mới nhặt URL; link để nguyên trong chữ và bot
  đọc bằng `zalo_web_read`. Áp cho cả tin được reply.

## [1.6.1] — 2026-09-12

### Sửa

- **Thành viên gửi tệp thì bot vẫn không đọc được.** Hermes chỉ lưu tệp rồi bảo
  agent tự mở, nhưng người trong nhóm không có `read_file` nên chịu chết. Adapter
  nay tự rút chữ từ tệp (PDF, DOCX, XLSX…) và kèm thẳng vào tin, nên bot trả lời
  được ngay cả khi người gửi không phải chủ nhân.

## [1.6.0] — 2026-09-12

### Sửa

- **Tệp PDF, DOCX, XLSX bị đọc như ảnh rồi báo lỗi.** Tin gửi tệp của Zalo
  (`share.file`) có cùng hình dạng với tin ảnh, mà cầu nối lại gắn cứng
  `image/jpeg` cho mọi URL — nên tệp bị tải về như ảnh, hỏng, rồi bot trả lời
  "không đọc được ảnh" hoặc mô tả tài liệu như một tấm hình. Cầu nối nay phân
  loại từng tệp đính kèm (`zalo-attachments.js`): ảnh, video, âm thanh hay tài
  liệu, kèm tên và MIME thật; tin gửi tệp bỏ luôn ảnh thu nhỏ đi kèm. Adapter
  tải tài liệu vào cache tài liệu của Hermes và đánh dấu lượt là `DOCUMENT`, nên
  gateway chèn ghi chú trỏ agent tới tệp để tự rút chữ (PDF, DOCX, XLSX…).
  Tin được reply cũng được phân loại như vậy.

## [1.5.2] — 2026-09-12

### Sửa

- **`zalo_kb_list` che mất phần lớn kho khi kho lớn.** Kho 1378 tệp thì 200 tệp
  đầu rơi hết vào một thư mục, agent tưởng kho chỉ có chừng đó. Kết quả nay kèm
  `folders` (thư mục cấp 1 và số tệp) để agent biết còn nhánh nào mà thu hẹp
  `query`.

## [1.5.1] — 2026-09-12

### Thêm

- `ZALO_KB_PUBLIC_DIRS`: giới hạn kho tài liệu ở vài thư mục cấp 1 (tên cách
  nhau bằng dấu phẩy). Kho thật thường là cả một ổ đĩa nhiều năm, trong khi
  người trong nhóm chỉ cần thư mục của năm hiện hành. Áp cho cả liệt kê, đọc và
  gửi tệp; để trống thì mở cả kho như trước.

### Sửa

- **Bị chặn xong bot bỏ cuộc.** Hermes ghim công cụ lõi vào phiên nhóm còn công
  cụ Zalo nằm sau `tool_search`, nên khi thành viên hỏi tài liệu, model gọi
  `terminal`/`search_files`, bị chặn rồi trả lời "không tra được" thay vì tra
  kho. Câu báo khi bị chặn nay nói đúng tình huống và chỉ sang `zalo_kb_list`,
  `zalo_kb_read`, `zalo_send_file`, `zalo_read_history`; hướng dẫn trình bày
  cũng dặn tra kho trước khi nghĩ tới công cụ lõi.

## [1.5.0] — 2026-09-11

### Thêm

- **Tag thật trong nhóm.** Bot viết `@Tên hiển thị` thì sidecar gắn tag Zalo
  thật (người đó nhận thông báo) khi tên khớp trọn đúng một người — lấy từ
  người vừa nhắn trong nhóm và danh sách thành viên. Tên trùng, không khớp, còn
  tiếp bằng chữ hoa ("@Trang Nguyễn"), bị cắt ở cuối chunk thì giữ dạng chữ;
  nhóm đông hơn 200 người chỉ tag người vừa nhắn; tra thành viên quá 4 giây thì
  gửi không tag. Hướng dẫn trình bày dặn chỉ tag khi thật sự cần gọi người đó.
- **Bản soạn đứng riêng một tin.** Nhờ soạn thông báo/tin nhắn thì bot viết đúng
  nội dung, không lời mở đầu, rồi dòng `[[NEW_MESSAGE]]` và một câu xác nhận;
  adapter tách thành hai tin nhắn để copy được ngay. Dấu được nhận cả khi in
  đậm, viết thường, kèm dấu câu hay chung dòng, nên không lọt vào tin nhắn.
- `platforms.zalo.extra.ignore_sender_uids` (hoặc `ZALO_IGNORE_SENDER_UIDS`):
  tin của tài khoản bot khác trong nhóm vẫn giữ làm ngữ cảnh nhưng không gọi dậy
  bot. Không áp cho tin nhắn riêng và không bao giờ áp cho chủ nhân.

### Sửa

- Thông báo nội bộ "💾 Self-improvement review / Memory updated" của Hermes không
  còn gửi vào hội thoại Zalo.
- Chế độ `busy_input_mode: queue` thì tin người ngoài xếp hàng thành lượt riêng,
  nên lượt đang chạy của chủ nhân không bị hạ quyền nữa.

## [1.4.1] — 2026-09-11

### Bảo mật

- **Thành viên nhóm chạy được `terminal`, `read_file`, `vision_analyze`…**
  `toolsets_for_source` chỉ đưa `zalo_public` cho người ngoài, nhưng Hermes
  "đóng băng" danh sách công cụ theo phiên (`restore_agent_tool_prefix`): phiên
  nhóm do chủ nhân mở trước thì lượt sau của bất kỳ ai cũng được cấp lại bộ công
  cụ của chủ nhân. Plugin `zalo_tools` nay đăng ký hook `pre_tool_call` chặn tại
  điểm thực thi: lượt không phải chủ nhân chỉ chạy được công cụ `zalo_public`,
  công cụ MCP và cầu nối Tool Search (`tool_call` xét theo công cụ bên trong).
- **Tin người ngoài chen vào lượt đang chạy của chủ nhân.** Chế độ
  `busy_input_mode` interrupt/steer chèn tin mới vào lượt đang chạy; có người
  ngoài gọi bot trong cùng hội thoại thì phần còn lại của lượt bị hạ về mức
  công khai. Lượt tự chạy tiếp không khớp tin nào (vd. sau khi khởi động lại)
  chỉ giữ công cụ lõi trong hội thoại riêng với chủ nhân.
- Trình cài đặt đặt `plugins.hook_callback_timeout: 0`. Để timeout mặc định thì
  Hermes khoá callback dùng chung giữa mọi luồng, các lời gọi công cụ song song
  bị chặn nhầm "still running" (đo được 286/320 lần); chạy đồng bộ thì 0 lần.

### Sửa

- **Ảnh không tải được vẫn báo "đã đính kèm".** Ảnh JXL của Zalo bị Hermes từ
  chối cache, nhưng prompt vẫn nói đã đính kèm; model đi lục thư mục cache
  chung và nhận xét nhầm ảnh của nhóm khác. Nay prompt ghi đúng số ảnh đính kèm
  và lý do không đọc được (định dạng chưa hỗ trợ, lỗi HTTP, quá thời gian, quá
  dung lượng), dặn bot báo lại người gửi. Tin chỉ có ảnh lỗi vẫn tới được agent.

## [1.4.0] — 2026-09-11

### Sửa

- **Cron và câu trả lời gửi bù không tới được nhóm.** Tin gửi ngoài lượt chat
  mang vai trò `system`, mà sidecar chỉ cho `system` tới chủ nhân hoặc kênh nhà
  — kết quả cron gửi vào nhóm và câu trả lời gửi bù sau khi gateway khởi động
  lại đều bị chặn (`auth_required`, 18 lần trên máy chạy thật 08–11/09). Nay
  `system` gửi chữ và báo đang gõ được tới mọi hội thoại, vẫn không gọi hàm
  Zalo, không đọc lịch sử, không thu hồi.
- **Cron không dùng được công cụ Zalo nào.** Công cụ nay đọc `task_id` của lượt
  cron để biết job: job tạo bằng công cụ cron gốc (chỉ chủ nhân có) chạy với
  quyền chủ nhân trong hội thoại đích; audit ghi mã cron phát lệnh.
- **Tin cron trong nhóm có khung tiếng Anh** `Cronjob Response… (job_id…)`.
  Adapter Zalo bỏ khung này; nền tảng khác giữ nguyên.
- Gắn danh tính lượt chat bị lỗi thì rơi về quyền công khai của đúng người đó,
  không rơi về `system`.
- **Mỗi lệnh Zalo của công cụ chậm đúng 30 giây.** Ack của sidecar tới trên vòng lặp
  gateway nhưng được trả cho lệnh đang chờ trên vòng lặp của luồng agent bằng
  `set_result` gọi thẳng từ luồng khác, nên lệnh chỉ thấy kết quả khi hết thời gian
  chờ — sticker mất 60 giây, gửi tệp, nhắc hẹn, đọc lịch sử, cron mỗi lệnh 30 giây.
  Nay ack đánh thức đúng vòng lặp của lệnh; giới hạn chờ 30 giây và nhịp gửi chống
  khoá tài khoản giữ nguyên.

### Thêm

- **`zalo_group_cron` — thành viên tự hẹn giờ cho nhóm.** Tạo, xem, xoá việc hẹn
  giờ của nhóm đang trò chuyện. Job khoá cứng đích gửi, toolset
  `zalo_cron_member` (tra web, kho tài liệu, `zalo_group_history` của chính
  nhóm), không script/thư mục/skill/model; lặp tối đa 1 lần/ngày, 3 việc/người,
  10 việc/nhóm; chỉ người tạo hoặc chủ nhân xoá được. Prompt qua bộ quét cron
  của Hermes.
- Trình cài khai thêm `zalo_cron` vào `known_plugin_toolsets.zalo`; `doctor`
  kiểm cả toolset này.

## [1.3.0] — 2026-09-11

### Đổi

- **Thao tác nguy hiểm không còn bắt nhập mã xác nhận.** Thu hồi tin, đổi tên
  nhóm, thêm/xoá thành viên, phó nhóm, link nhóm… chủ nhân nhắn là bot làm
  ngay, trong nhóm hay nhắn riêng đều được. Người ngoài vẫn bị chặn: các công cụ
  này chỉ nằm trong bộ của chủ, adapter kiểm `is_owner` và sidecar kiểm lại.
  Ai muốn giữ lớp mã sáu ký tự (chặn cả lệnh ẩn trong tài liệu hay trang web
  bot đọc) thì đặt `ZALO_CONFIRM_DANGEROUS=true` trong `.env` của Hermes.

## [1.2.1] — 2026-09-11

### Sửa

- **Cài bằng `install:hermes` xong mà Hermes không nối được sidecar** ("Thiếu
  ZALO_BRIDGE_TOKEN trong cấu hình Zalo"). Hermes ghi kết quả `_env_enablement`
  của adapter đè lên `platforms.zalo.extra` trong `config.yaml`, mà hàm này luôn
  trả `bridge_token` rỗng, `bridge_url` mặc định và `reply_only_tagged: true`
  kể cả khi `.env` không đặt — xoá mất token trình cài vừa ghi và lờ đi
  `reply_only_tagged: false` của khách. Nay chỉ trả những khoá thật sự có trong
  env. Phát hiện khi nâng một máy chạy thật lên bản này.

## [1.2.0] — 2026-09-11

### Thêm

- **Hẹn giờ đăng Fanpage.** `zalo_fb_publish` nhận thêm `scheduled_publish_time`
  (UNIX timestamp tính bằng giây, từ 10 phút tới 75 ngày sau); bỏ trống thì đăng
  ngay như trước. Giờ hẹn sai định dạng bị từ chối trước khi bản nháp bị dùng
  mất. Tính năng này trước chỉ có trên một máy chạy riêng — nay gộp vào sản phẩm,
  bỏ lời gọi `upload_photo(..., published=False)` sai chữ ký đi kèm bản đó.

## [1.1.1] — 2026-09-11

### Bảo mật

- **Người ngoài mượn được quyền chủ nhân khi tin phải xếp hàng.** Danh tính
  người gửi nằm trong một ContextVar chỉ gán lúc tin tới; Hermes chạy tin xếp
  hàng trong task tạo ra từ lượt trước nên thừa hưởng danh tính người gửi
  trước. Thành viên tag bot đúng lúc chủ nhân đang giao việc là chạy công cụ
  bằng quyền chủ (vd. gửi `data/session.json` lên nhóm). Nay adapter nhớ danh
  tính theo mã tin và gắn lại mỗi lượt trong `toolsets_for_source`; lượt của
  chủ mà có người ngoài nhắn chen vào trước khi chạy (Hermes có thể gộp chữ
  của họ vào chung) thì chạy với quyền công khai. Sidecar chỉ coi là chủ khi
  UID nằm trong allowlist **và** adapter xác nhận `actorRole: owner`.
- **Dashboard 3872 bị DNS rebinding.** Trang web lạ trỏ tên miền về
  `127.0.0.1` là đăng xuất được bot và lấy được ảnh QR. Nay mọi yêu cầu HTTP
  và WebSocket có `Host` khác `127.0.0.1`/`localhost` đều bị từ chối.
- **`zalo_send_voice` cho người ngoài truyền URL tuỳ ý** → sidecar gửi yêu cầu
  tới địa chỉ nội bộ (dò mạng LAN). Nay người ngoài chỉ dùng được địa chỉ web
  công cộng.

### Sửa

- **Xác nhận hai bước không bao giờ khớp trong nhóm**: chữ đem đối chiếu còn
  dính `@tên bot`. Nay bỏ phần tag và gộp khoảng trắng trước khi so.
- **Cron, kênh nhà và thông báo của gateway bị bridge chặn** ("Thiếu ngữ cảnh
  phân quyền") vì ngoài lượt chat không có người gửi. Nay adapter gửi vai trò
  `system`, sidecar chỉ cho vai trò này gửi chữ/báo đang gõ tới chủ nhân hoặc
  `ZALO_HOME_CHANNEL`. UID chủ nhân 19 chữ số không còn bị đoán nhầm là nhóm.
- **`zalo_group_members` luôn ra rỗng**: gọi `getGroupMembersInfo` bằng ID nhóm
  trong khi hàm này nhận ID thành viên. Nay sidecar có lệnh `group_members`
  hỏi `getGroupInfo` trước rồi mới tra hồ sơ (tối đa 200 người).
- **Đổi cổng bridge theo README không ăn**: `ZALO_BRIDGE_PORT` bị đọc lúc nạp
  module, trước khi `.env` được nạp; adapter lại ưu tiên `extra.bridge_url`
  hơn `ZALO_BRIDGE_URL`. Nay cả hai đọc đúng thứ tự.
- **`install:hermes` xoá comment và làm tròn số lớn trong `config.yaml`** (ID
  19 chữ số thành số khác), không giữ bản sao lưu. Nay sửa ngay trên Document
  YAML, giữ nguyên comment và từng chữ số, và lưu `config.yaml.bak-<giờ>`.
- **Cài lại với `--hermes-home` khác không sửa `HERMES_HOME`** trong `.env`
  của sidecar. Nay giá trị được cập nhật.
- **Hermes đã cắm thì người lạ nhắn `/sethome` không nhận được gì.** Nay adapter
  trả UID của chính người nhắn (không cấp quyền). Tin trả lời UID tách chữ
  "tuỳ chọn" ra dòng riêng để chép vào `.env` không dính chữ thừa.
- **`npm test` báo đỏ trên bản clone mới** khi Python hệ thống không có lõi
  Hermes. Nay suite adapter được bỏ qua kèm cảnh báo.
- Tài liệu: các bước `/sethome` đúng thực tế, `doctor` kiểm 9 mục, tên biến
  `ZALO_DM_POLICY`/`ZALO_GROUP_REPLY_ONLY_TAGGED`, `data/` có `zalo.sqlite`,
  giao thức bridge đủ lệnh, gỡ cài đặt để lại khoá nào trong `config.yaml`,
  gợi ý định dạng gửi mô hình bỏ "4000 ký tự" và "tiêu đề đỏ" đã lỗi thời;
  dashboard và mô tả công cụ không còn ghi cứng tên "Lăng Tiêu" hay nói bot
  "vẫn trả lời ở mức trò chuyện" khi Hermes chưa cắm.

- **Bot "điếc" mà vẫn báo khoẻ.** Listener zca-js được bật không kèm
  `retryOnClose` và không ai nghe sự kiện `closed`: kết nối nghe tin tới Zalo
  đứt là bot vẫn đăng nhập, vẫn gửi được, nhưng không nhận thêm tin nào — cả
  nhóm lẫn tin riêng — cho tới khi khởi động lại sidecar, trong khi
  `/api/health` vẫn báo `healthy`. Nay listener tự nối lại, đóng hẳn thì tự mở
  lại theo nhịp 5 giây → 5 phút; `/api/health` có thêm `zalo.listener` và báo
  `degraded` khi không nghe được tin; dashboard có ô "Nghe tin Zalo".
- **Tin dài nhiều emoji và in đậm bị Zalo từ chối trong im lặng.** Zalo chặn
  gói tin có byte UTF-8 của chữ cộng JSON định dạng vượt khoảng 3440, chỉ trả
  "Lỗi không xác định"; bộ chia tin cũ chỉ đếm 2000 ký tự và 40 style nên để
  lọt. Nay mỗi tin còn nằm trong 3000 byte.
- **Một đoạn bị từ chối là mất luôn phần sau.** Cầu nối nay gửi lại đúng đoạn
  bị từ chối dạng chữ thường rồi gửi tiếp; lỗi mạng thì không gửi lại để tránh
  trùng tin. Adapter bỏ câu tiếng Anh `(Response formatting failed, plain
  text:)` mà lõi Hermes chèn khi tự gửi lại, để câu nội bộ không lọt vào nhóm.
- **`/api/status` lộ số điện thoại của tài khoản bot.** Hồ sơ lấy từ Zalo và
  hồ sơ đọc từ phiên cũ nay chỉ giữ UID, tên hiển thị, ảnh đại diện.
- **README ghi sai giới hạn định dạng "khoảng 256 ký tự JSON"** và nhắc hàm
  `capStyles` không còn tồn tại; nay mô tả đúng ngân sách byte đo được và cơ
  chế gửi lại. Dashboard không còn ghi cứng tên "Lăng Tiêu" cho ô kết nối Hermes.

### Thêm

- **Log sidecar ra file** `logs/sidecar.log` kèm giờ địa phương, quá 5 MB tự
  dời sang `logs/sidecar.log.1` — sidecar chạy ngầm vẫn tra được giờ sự cố.

## [1.1.0] — 2026-09-10

### Sửa

- **Vòng luẩn quẩn không lấy được UID khi cài mới.** Trước bản này, khách cài
  mới không có cách nào tự lấy UID Zalo của mình: `ZALO_ALLOWED_USERS` trống
  → gateway chặn mọi người → không ai nhắn được → không lấy được UID → không
  điền được allowlist. Nay khi Hermes chưa cắm vào, nhắn riêng đúng nội dung
  `/sethome` (không phân biệt hoa thường, chấp nhận khoảng trắng thừa) cho
  tài khoản bot sẽ trả về UID của chính người gửi kèm hướng dẫn điền vào
  `.env`. Không tự phong quyền chủ, không ghi tệp nào; trong nhóm thì bỏ qua.
- **Script lấy token Facebook in Page Access Token ra màn hình.** Trái với
  đúng lời docstring của tệp là "không in token hay App Secret ra màn hình" —
  token này tương đương chìa khoá Page, lọt vào lịch sử terminal hay ảnh chụp
  màn hình là mất quyền kiểm soát Page. `scripts/lay-token-facebook.py` nay
  chỉ in tên/ID Page, trạng thái vĩnh viễn và quyền còn thiếu; App Secret và
  token ngắn hạn nhập qua `getpass` (ẩn ký tự).
- **Script lấy token Facebook ghi nhầm thư mục.** Khi `HERMES_HOME` chỉ có
  trong `.env` (không phải biến môi trường thật của tiến trình), script rơi
  về ghi `fb_pages.json` vào `scripts/` thay vì thư mục Hermes — khách tìm
  không thấy tệp. Nay tự dò và báo lỗi rõ ràng thay vì ghi bừa.
- **Trình cài và `server.js` không thấy cấu hình khách đã điền đúng hướng
  dẫn.** `HERMES_HOME`, `ZALO_ALLOWED_USERS` và các biến khác nằm trong
  `.env` của Hermes, nhưng trước bản này sidecar chỉ nạp `.env` của chính nó
  — khách làm đúng theo README mà trình cài vẫn không đọc được. Nay
  `server.js` và trình cài nạp thêm `.env` của Hermes (`loadHermesEnv` trong
  `scripts/setup-env.js`) sau khi đã nạp `.env` của sidecar.
- **`GET /api/health` báo sai "chưa cấu hình chủ nhân" dù đã cấu hình đúng.**
  Hệ quả trực tiếp của lỗi nạp `.env` ở trên: `ownerConfigured` đọc
  `process.env.ZALO_ALLOWED_USERS`, biến này trống vì `.env` chứa nó (của
  Hermes) chưa từng được nạp. Sửa cùng lúc với việc nạp `.env` của Hermes ở
  trên.
- **Ba nơi khai ba phiên bản khác nhau.** `package.json` ghi `1.0.0`, thẻ git
  `v1.1.0`, hai `plugin.yaml` ghi `1.1.0` — `npm pack` ra gói mang số phiên
  bản sai. Đồng bộ về `1.1.0`.
- **Tài liệu nói sai số route API.** README ghi "chỉ còn đúng ba route" trong
  khi `server.js` có bốn (`/api/qr/start`, `/api/status`, `/api/health`,
  `/api/logout`) — thiếu hẳn `GET /api/health` khỏi bảng liệt kê.
