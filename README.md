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

Artifact công khai chỉ gồm HTML, CSS, JavaScript và ba logo watermark cần cho app; các hồ sơ QA, clip kiểm tra, tài liệu kiểm tra nội bộ và học liệu/prompt ngoài thư mục `app/` không được đóng gói.

