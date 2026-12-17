# PhotoShare — Final Project

Ứng dụng này được hoàn thiện từ **Lab2_PhotoSharing.zip** của bạn. Lab 2 kế thừa dữ liệu và bố cục PhotoShare của bài thực hành 1; ZIP bài 1 còn các màn hình mẫu chưa triển khai. Bản Final giữ các component `UserList`, `UserDetail`, `UserPhotos`, `UserComments`, API đọc dữ liệu, 6 người dùng, 12 ảnh và 13 bình luận gốc của Lab 2.

## Chạy nhanh trên StackBlitz hoặc Codespaces

```bash
npm install
npm start
```

Mở cổng **3000**. Backend Express chạy ở cổng **8081**. Không cần MongoDB để thử: mặc định dùng dữ liệu Lab 2 trong bộ nhớ. Tài khoản mẫu: **admin / 123456** (hoặc ellen, peregrin, rey, april, john; cùng mật khẩu). Tài khoản admin hiển thị hồ sơ Ian Malcolm trong dữ liệu Lab 2.

## Chạy trên máy Windows khi không có Internet

Máy hiện tại đã có Node.js và npm. Tải và giải nén bản **photo-sharing-offline.zip** trước buổi thi; bản này chứa sẵn thư mục `node_modules`. Mở terminal tại thư mục `photo-sharing-final-labs` vừa giải nén rồi chạy:

```bash
npm start
```

Mở `http://localhost:3000` và đăng nhập **admin / 123456**. Khi sửa React hoặc server, lưu file để xem thay đổi. Có thể chạy `npm test` và `npm run build` khi không có mạng. Dữ liệu mẫu mặc định nằm trong bộ nhớ nên sẽ trở về ban đầu khi khởi động lại server.

## Bốn phần Final Project

1. **Login/Logout:** `POST /admin/login`, `POST /admin/logout`; session lưu ID người dùng. API xem dữ liệu từ Lab 2 trả 401 khi chưa đăng nhập.
2. **Bình luận mới:** `POST /commentsOfPhoto/:photo_id`; nội dung rỗng trả 400; giao diện tải lại bình luận ngay.
3. **Tải ảnh:** `POST /photos/new`; chấp nhận trường file `photo` hoặc `uploadedphoto`; không có file trả 400. Nút **Add Photo** ở thanh trên.
4. **Đăng ký:** `POST /user`; kiểm tra tên đăng nhập trùng, các trường bắt buộc và xác nhận mật khẩu ở giao diện. Mật khẩu được băm bằng bcrypt trước khi lưu.

Các API của Lab 2 như `/user/list`, `/user/:id`, `/photosOfUser/:id`, `/user/counts` và `/user/:id/comments` vẫn hoạt động. Đường dẫn dưới `/api` cũng được hỗ trợ để Vite proxy tới backend.

## Thêm video

Nút **Add Video** ở thanh trên cho phép tải MP4 hoặc WebM (tối đa 30 MB). Nút **View videos** trong hồ sơ mở danh sách video của người dùng. API `POST /videos/new` và `GET /videosOfUser/:id` yêu cầu đăng nhập. MongoDB lưu `user_id`, `file_name`, `date_time` trong collection `videos` (`_id` do MongoDB tạo); file nằm ở `photo-sharing-server/uploads`. Ở chế độ offline không có `DB_URL`, thông tin video nằm trong bộ nhớ và sẽ mất khi khởi động lại server.

## Dùng MongoDB thật

Trong `photo-sharing-server`, tạo `.env` theo `.env.example` rồi đặt `DB_URL` và `SESSION_SECRET`. Sau đó chạy:

```bash
npm run seed
npm start
```

**Chỉ chạy `npm run seed` với database riêng dành cho bài này:** script của Lab 2 xóa dữ liệu trong các collection liên quan rồi nạp 6 người dùng, 12 ảnh và 13 bình luận mẫu. Bản Final bổ sung login/password đã băm cho các tài khoản mẫu.

Khi có `DB_URL`, user, ảnh và bình luận được lưu trong MongoDB. File ảnh tải lên nằm ở `photo-sharing-server/uploads`; thư mục này cần ổ đĩa bền vững nếu triển khai lâu dài. Không commit `.env`.

## Kiểm tra

```bash
npm test
npm run build
```

