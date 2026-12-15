# Gợi ý báo cáo PhotoShare

## Nguồn bài

- **Bài 1:** khung React có TopBar, UserList, UserDetail, UserPhotos và modelData. Một số màn hình còn là đoạn hướng dẫn mẫu.
- **Bài 2:** frontend hoàn chỉnh hơn, Express API, MongoDB schema, ảnh mẫu và màn hình bình luận. Đây là mã nguồn chính được mở rộng cho Final Project.
- **Final:** thêm đăng nhập, đăng ký, bình luận mới và tải ảnh; giữ các chức năng của bài 2.

## Giải thích theo file

| File | Việc chính |
|---|---|
| `photo-sharing-client/main.jsx` | Giữ user đang đăng nhập, chuyển màn hình, nút Add Photo và Logout |
| `components/LoginRegister/index.jsx` | Form đăng nhập và đăng ký, kiểm tra hai mật khẩu khớp |
| `components/UserPhotos/index.jsx` | Hiện ảnh/bình luận gốc và form bình luận mới |
| `photo-sharing-server/app.js` | Session, kiểm tra 401, API login/register/comment/upload |
| `services/demoService.js` | Dữ liệu mẫu Lab 2 cho StackBlitz |
| `services/mongoService.js` | Ghi user, bình luận và ảnh vào MongoDB |
| `db/userModel.js` | Thêm `login_name` và `password` vào schema gốc |

## Demo 3 phút

1. Đăng nhập `admin / 123456`; chỉ ra **Hi Ian** và danh sách 6 người dùng (admin là tên đăng nhập của hồ sơ Ian Malcolm).
2. Mở ảnh của Ian; đăng một bình luận và cho thấy nó xuất hiện ngay.
3. Bấm **Add Photo**, chọn ảnh JPG/PNG; ảnh mới hiện trong trang ảnh của Ian.
4. Logout; danh sách user biến mất và chỉ còn form đăng nhập.
5. Chọn **Register**, thử hai mật khẩu khác nhau rồi sửa đúng để tạo tài khoản.

## Lưu ý khi trả lời câu hỏi

- StackBlitz dùng dữ liệu Lab 2 trong bộ nhớ nên các thay đổi mất khi khởi động lại.
- Khi đặt `DB_URL`, các bản ghi nằm trong MongoDB; tệp ảnh tải lên vẫn nằm trên ổ đĩa server.
- Server chỉ giữ ID user trong session. Mật khẩu lưu dưới dạng bcrypt hash, không trả về frontend.
- `npm run seed` chỉ dùng trên database riêng vì nó thay dữ liệu mẫu.
