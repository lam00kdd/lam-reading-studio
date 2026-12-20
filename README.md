# LAM Reading Studio

Ứng dụng web tĩnh để lưu thư viện bài đọc, luyện đọc và tạo video đọc dọc. Mã ứng dụng nằm trong `app/`; không cần cài package hoặc chạy bước build.

## Chạy cục bộ/offline

1. Cần Python 3 có sẵn trên Windows.
2. Mở `app/run.bat`, hoặc chạy từ thư mục gốc:

   ```powershell
   python -m http.server 8000 --directory app
   ```

3. Mở `http://localhost:8000`.

Sau khi tải mã nguồn, app chạy cục bộ và không cần API, tài khoản hay dịch vụ mạng. Không mở `index.html` bằng `file://`; app dùng ES modules và MediaRecorder.

## Dữ liệu cục bộ và quyền thiết bị

- Bài đọc người dùng, ảnh minh họa và bản ghi lưu trong `localStorage`/`IndexedDB` của browser origin hiện tại. Dữ liệu ở `localhost` không tự chuyển sang GitHub Pages và ngược lại.
- Trang GitHub Pages dùng HTTPS. Camera/micro chỉ được yêu cầu sau thao tác **Mở Camera và Micro**; trình duyệt cần người dùng cấp quyền.
- Bản ghi và ảnh người dùng được xử lý trong trình duyệt. App không tự tải chúng lên GitHub.

## Triển khai/cập nhật GitHub Pages

- Repository: <https://github.com/lam00kdd/lam-reading-studio>
- Workflow `.github/workflows/pages.yml` đóng gói các file chạy được trong `app/` và triển khai bằng GitHub Actions khi có commit lên `main` (hoặc chạy thủ công từ tab **Actions**).
- Sau khi workflow hoàn tất, trang ở <https://lam00kdd.github.io/lam-reading-studio/>.
- Lần đầu, chọn **Settings → Pages → Build and deployment → Source → GitHub Actions** rồi chạy workflow. Các lần cập nhật sau tự triển khai; xem log/trạng thái tại tab **Actions**.

Artifact công khai gồm HTML, CSS, JavaScript, các gói học liệu nền JSON trong `app/content-packs/` và ba logo watermark cần cho app; các hồ sơ QA, clip kiểm tra, tài liệu kiểm tra nội bộ và học liệu/prompt ngoài thư mục `app/` không được đóng gói.

## Từ vựng

- Trang **Từ vựng** dùng schema và kho riêng tại `app/vocabulary-packs/`; nội dung không bị nhập lẫn vào thư viện bài đọc hoặc gói ngữ pháp.
- Manifest riêng liệt kê các gói. Gói thử nghiệm English · CEFR A1 có 48 từ/cụm từ trong 6 nhóm, IPA General American, nghĩa và ví dụ dịch tiếng Việt.
- Trang hỗ trợ tìm kiếm, lọc, xem nghĩa/ví dụ và đánh dấu đã học cục bộ. Nội dung hiện ở trạng thái chưa rà soát chuyên môn.

## Luyện viết

- Trang **Luyện viết** dùng schema và kho học liệu riêng tại `app/writing-packs/`, tách khỏi các gói bài đọc, ngữ pháp, từ vựng và luyện nghe.
- Gói English · CEFR A1 thử nghiệm có 12 đề theo 6 nhóm, gợi ý từng bước, checklist tự rà soát và bài tham khảo có thể mở khi cần.
- Bản nháp và checklist lưu cục bộ trong trình duyệt; app không tự chấm điểm hoặc gửi nội dung đi nơi khác.
- Khi bổ sung gói, thêm JSON vào `app/writing-packs/`, cập nhật manifest và danh sách file đóng gói trong Pages workflow.

## Luyện nghe

- Trang **Luyện nghe** có kho học liệu riêng tại `app/listening-packs/`; dữ liệu bài nghe không nhập vào LRP bài đọc, ngữ pháp hoặc từ vựng.
- Gói thử nghiệm English · CEFR A1 có 12 bài trong 6 chủ đề, transcript, bản dịch tiếng Việt, câu hỏi trắc nghiệm và giải thích.
- Âm thanh được tạo bằng Speech Synthesis chỉ khi thiết bị cung cấp giọng `localService`; app không gọi dịch vụ mạng để tạo giọng. Danh sách giọng và chất lượng phát âm phụ thuộc hệ điều hành/trình duyệt.
- Tiến độ “đã học” lưu cục bộ. Khi thêm gói, thêm JSON vào `app/listening-packs/`, cập nhật manifest và Pages workflow.

## Ngữ pháp

- Trang **Ngữ pháp** có kho và schema riêng trong `app/grammar-packs/`; các file này không được nạp vào thư viện bài đọc LRP.
- `manifest.json` liệt kê các gói ngữ pháp. Gói thử nghiệm hiện tại là English · CEFR A1, gồm 28 điểm ngữ pháp, tra cứu theo nhóm/từ khóa, ví dụ dịch Việt, tự luyện nhanh và lưu tiến độ cục bộ.
- Khi thêm gói, đặt JSON vào `app/grammar-packs/`, thêm mục vào manifest và giữ `grammarSchemaVersion` tương thích với bộ nạp. Nội dung hiện ở trạng thái chưa rà soát chuyên môn.

## Học liệu nền

- Các gói học liệu core nằm riêng trong `app/content-packs/`; `manifest.json` liệt kê các gói cần nạp. Các gói hiện có: English CEFR A1/A2/B1/B2/C1/C2, Chinese HSK 1/2/3/4/5/6, Japanese JLPT N1/N2/N3/N4/N5 và Vietnamese KNLTV-DNNN Bậc 1/2/3/4/5/6 và LAM Foundation L0 (English, 中文简体, 日本語, Tiếng Việt). `app/data.js` chỉ giữ hồ sơ ngôn ngữ, không chứa bài đọc mẫu song song.
- Gói Chinese HSK 2 gồm 30 bài, mỗi bài 5 câu tiếng Trung, có Pinyin và bản dịch tiếng Việt.
- App tải manifest và từng gói từ cùng thư mục ứng dụng, kiểm tra bằng validator LRP hiện tại rồi ghép vào thư viện khi khởi động. Gói nền không được ghi vào `localStorage` học liệu người dùng; cập nhật app không xóa hoặc ghi đè dữ liệu riêng.
- Khi bổ sung gói: đặt JSON đã kiểm tra vào `app/content-packs/`, thêm mục vào `manifest.json`, rồi cập nhật danh sách đóng gói trong `.github/workflows/pages.yml` nếu cần mở rộng cấu hình. Tránh dùng `contentId` đã có; loader báo và bỏ qua ID trùng, không ghi đè bài hiện hữu.
- Các tệp JSON được phục vụ cùng origin nên chạy offline qua web server cục bộ và dùng đường dẫn tương đối đúng trên GitHub Pages.

## Trắc nghiệm

Trang Trắc nghiệm dùng học liệu riêng trong `app/quiz-packs/`, độc lập với các pack bài đọc, ngữ pháp, từ vựng, nghe và viết. Manifest liệt kê các gói; mỗi gói xác định ngôn ngữ, chuẩn/cấp độ, nhóm chủ đề và các câu hỏi trắc nghiệm. Tiến độ trả lời được lưu cục bộ trong trình duyệt. Gói English CEFR A1 ban đầu có 12 câu thuộc nhiều chủ đề; có thể mở rộng thêm ngôn ngữ bằng pack mới.
