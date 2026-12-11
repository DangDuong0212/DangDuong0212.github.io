# Gợi ý báo cáo PhotoShare

## 1. Nói ngắn về cấu trúc

- `client/src/main.jsx`: giao diện React, gồm đăng nhập/đăng ký, danh sách người dùng, trang cá nhân và ảnh.
- `server/app.js`: các API Express và kiểm tra session.
- `server/store.js`: đọc/ghi dữ liệu. Không có `MONGODB_URI` thì dùng dữ liệu mẫu; có biến này thì dùng MongoDB.
- `server/models.js`: 2 schema Mongoose là User và Photo. Bình luận nằm trong mảng `comments` của Photo.
- `server/auth.js`: băm và kiểm tra mật khẩu bằng bcrypt.

## 2. Giải thích bốn yêu cầu

1. **Đăng nhập:** gửi `login_name` và `password` tới `POST /admin/login`. Server kiểm tra mật khẩu rồi lưu ID người dùng trong session. Middleware chặn API còn lại bằng mã 401 khi chưa đăng nhập. `POST /admin/logout` xóa session.
2. **Bình luận:** trong trang ảnh, nhập nội dung rồi gửi `POST /commentsOfPhoto/:photo_id`. Server thêm người viết, thời gian và nội dung vào ảnh. Giao diện tải lại danh sách ảnh nên bình luận hiện ngay.
3. **Tải ảnh:** nút **Add Photo** chọn tệp. React gửi `FormData` tới `POST /photos/new`. Multer đặt tên tệp ngẫu nhiên, lưu vào `server/uploads`, sau đó tạo Photo trong dữ liệu.
4. **Đăng ký:** điền thông tin User và xác nhận mật khẩu. React chỉ gửi khi hai mật khẩu khớp. Server kiểm tra các trường bắt buộc, tên đăng nhập trùng và lưu mật khẩu đã băm.

## 3. Demo trước lớp

1. Mở link StackBlitz, đợi project khởi động; tài khoản mẫu `alice / 123456`.
2. Cho xem trang cá nhân, danh sách ảnh, đăng một bình luận.
3. Bấm **Add Photo**, chọn ảnh JPG/PNG, xem ảnh mới xuất hiện.
4. Logout, thử mở lại trang ảnh để thấy màn hình đăng nhập.
5. Tạo tài khoản mới, thử mật khẩu xác nhận sai rồi sửa đúng.

## 4. Điểm cần nói rõ

- Dữ liệu mẫu trên StackBlitz nằm trong bộ nhớ nên sẽ mất khi khởi động lại.
- Khi cấu hình `MONGODB_URI`, người dùng, ảnh và bình luận lưu trong MongoDB. Tệp ảnh vẫn ở thư mục `server/uploads`.
- Không đưa chuỗi kết nối MongoDB hay `SESSION_SECRET` lên GitHub.

