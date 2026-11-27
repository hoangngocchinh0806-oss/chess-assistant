CHESS ASSISTANT v1.5.0 – GIỐNG BẢN CỜ TƯỚNG (Native Stockfish)
=============================================================

1. Giải nén file ZIP vào một thư mục trên máy tính.
2. Mở Chrome và truy cập: chrome://extensions
   (Edge: edge://extensions)
3. Bật "Developer mode" / "Chế độ dành cho nhà phát triển".
4. Chọn "Load unpacked" / "Tải tiện ích đã giải nén".
5. Chọn thư mục chess-assistant-extension vừa giải nén.
6. Ghim biểu tượng Chess Assistant lên thanh công cụ nếu muốn.

CÀI STOCKFISH GỐC (để dùng mức Siêu cao thủ / Thần cờ)
-------------------------------------------------------
Xem file native-host/README-STOCKFISH.txt

Tóm tắt:
- Cài Node.js LTS
- Ghi lại ID extension sau khi Load unpacked
- Sửa EXTENSION_ID trong native-host/install.js
- Chạy native-host/install.bat (Windows) hoặc install.sh (macOS/Linux)
- Khởi động lại trình duyệt

CÁCH DÙNG
- Mức Dễ / Trung bình: dùng dịch vụ online (nhanh, cần mạng).
- Mức Khó trở lên: ưu tiên Stockfish gốc chạy trên máy (native-host).
  + Siêu cao thủ: phân tích ~30 giây
  + Thần cờ: phân tích ~60 giây (sức mạnh tối đa thực dụng)
- Nếu chưa cài native-host thì tự chuyển sang online.
- Bảng nổi trên trang web hoạt động giống bản trước.

CẤU TRÚC
chess-assistant-extension/   – extension Chrome
native-host/                 – cầu nối + Stockfish 19 universal
  engine/                    – Stockfish-Windows / Linux / MacOS
  host.js, stockfish-bridge.js, install.js, check.js, README-STOCKFISH.txt

Nâng cấp theo đúng kiến trúc bản Xiangqi Study Assistant (Pikafish native-host).
