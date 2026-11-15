# Lớp học trực tuyến

Ứng dụng MERN hỗ trợ giảng viên tổ chức lớp học trực tuyến, quản lý bài học và bài tập; sinh viên ghi danh, theo dõi tiến độ và nộp bài; quản trị viên quản lý tài khoản và danh mục.

## Công nghệ

- Frontend: React 18, Vite, Axios, Lucide React
- Backend: Node.js, Express 4, JWT, bcrypt, Multer
- Cơ sở dữ liệu: MongoDB, Mongoose

## Chạy cục bộ

Yêu cầu Node.js 20 trở lên và MongoDB đang chạy (local hoặc MongoDB Atlas).

1. Cài dependencies từ thư mục gốc:

   ```sh
   npm install
   ```

2. Tạo `server/.env` từ `server/.env.example`, rồi đặt `MONGODB_URI` và một `JWT_SECRET` ngẫu nhiên dài tối thiểu 32 ký tự. Đổi mật khẩu quản trị trước khi tạo tài khoản admin.

3. Tạo tài khoản quản trị ban đầu:

   ```sh
   npm run seed:admin --workspace=server
   ```

4. Khởi chạy API và frontend:

   ```sh
   npm run dev
   ```

   Frontend: http://localhost:5173  
   API: http://localhost:5000/api  
   Health check: http://localhost:5000/api/health

Đăng ký tài khoản Sinh viên hoặc Giảng viên tại màn hình đăng nhập. Tài khoản Admin được tạo bằng lệnh seed ở trên. Tệp tải lên được lưu cục bộ trong `server/uploads/` và không được đưa vào Git.

## Lệnh thường dùng

```sh
npm run build
npm start
npm run dev --workspace=client
npm run dev --workspace=server
```

## API chính

Tất cả API trả JSON; các endpoint cần đăng nhập dùng header `Authorization: Bearer <token>`.

| Phương thức | Endpoint | Quyền | Mục đích |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Công khai | Tạo tài khoản sinh viên/giảng viên |
| POST | `/api/auth/login` | Công khai | Đăng nhập và nhận JWT |
| GET | `/api/auth/me` | Đã đăng nhập | Lấy tài khoản hiện tại |
| GET, POST | `/api/courses` | Công khai xem; Teacher/Admin tạo | Danh mục lớp học / tạo lớp |
| GET, PATCH, DELETE | `/api/courses/:courseId` | Công khai xem mô tả; Teacher sở hữu/Admin quản lý | Xem, sửa, xóa lớp |
| POST | `/api/courses/:courseId/lessons` | Teacher sở hữu/Admin | Thêm bài học hoặc tệp |
| PATCH, DELETE | `/api/courses/:courseId/lessons/:lessonId` | Teacher sở hữu/Admin | Sửa, xóa bài học |
| GET | `/api/courses/:courseId/students` | Teacher sở hữu/Admin | Danh sách sinh viên và tiến độ |
| GET, POST | `/api/enrollments/mine`, `/api/enrollments/:courseId` | Student | Xem lớp đã ghi danh / ghi danh |
| PATCH | `/api/enrollments/:courseId/progress` | Student đã ghi danh | Cập nhật tiến độ bài học |
| GET, POST | `/api/assignments/course/:courseId` | Thành viên xem; Teacher sở hữu/Admin tạo | Bài tập theo lớp |
| POST | `/api/assignments/:assignmentId/submissions` | Student đã ghi danh | Nộp nội dung hoặc tệp |
| GET | `/api/assignments/:assignmentId/submissions` | Teacher sở hữu/Admin | Xem bài nộp |
| PATCH | `/api/assignments/submissions/:submissionId/grade` | Teacher sở hữu/Admin | Chấm điểm và phản hồi |
| GET, PATCH | `/api/admin/users`, `/api/admin/users/:userId` | Admin | Quản lý, khóa/mở khóa tài khoản |
| GET, POST, PATCH, DELETE | `/api/admin/categories` | Admin | Quản lý danh mục khóa học |

## Cấu trúc

```text
client/                 React + Vite
server/src/config/      Kết nối MongoDB
server/src/controllers/ Điều khiển nghiệp vụ
server/src/middleware/  JWT, role, upload, xử lý lỗi
server/src/models/      User, Course, Enrollment, Assignment, Submission, Category
server/src/routes/      REST API
docs/                   Báo cáo in/PDF
```

## An toàn thông tin

Không commit `.env`, mật khẩu, JWT secret, `node_modules` hoặc dữ liệu tải lên. Đăng ký công khai chỉ cho phép vai trò Student/Teacher; không có endpoint công khai để tự tạo Admin. Tệp upload giới hạn 15 MB và MIME allowlist.