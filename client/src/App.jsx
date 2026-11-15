import { useEffect, useState } from 'react'
import {
  ArrowDownRight, ArrowRight, Bell, BookOpen, CalendarDays, Check, ChevronDown,
  CircleHelp, Clock3, FileText, GraduationCap, LayoutDashboard, LogOut,
  Menu, MoreHorizontal, Plus, Search, Settings, Sparkles, Users, X
} from 'lucide-react'
import api, { clearSession } from './api.js'
import AuthPage from './AuthPage.jsx'
import Workspace from './Workspace.jsx'

const courses = [
  { title: 'Thiết kế giao diện số', code: 'UIX · 204', teacher: 'Nguyễn Minh Anh', color: 'peach', icon: '✳', progress: 72, next: 'Thiết kế hệ thống lưới', time: '10:30 · Hôm nay', students: 28 },
  { title: 'Lập trình Web nâng cao', code: 'WEB · 312', teacher: 'Trần Quốc Bảo', color: 'blue', icon: '</>', progress: 46, next: 'REST API với Express', time: '14:00 · Thứ 5', students: 34 },
  { title: 'Cơ sở dữ liệu', code: 'DB · 201', teacher: 'Lê Thu Hà', color: 'yellow', icon: '◉', progress: 88, next: 'Aggregation trong MongoDB', time: '09:00 · Thứ 6', students: 31 },
]

const assignments = [
  { title: 'Bài tập 04 · Responsive layout', course: 'Thiết kế giao diện số', due: 'Hôm nay, 23:59', status: 'Cần nộp', urgent: true },
  { title: 'Mini project · REST API', course: 'Lập trình Web nâng cao', due: 'Thứ 5, 23:59', status: 'Đang làm', urgent: false },
  { title: 'Truy vấn dữ liệu nâng cao', course: 'Cơ sở dữ liệu', due: '18 tháng 11', status: 'Đã nộp', urgent: false },
]

const navItems = [
  { label: 'Tổng quan', icon: LayoutDashboard },
  { label: 'Lớp học của tôi', icon: BookOpen },
  { label: 'Lịch học', icon: CalendarDays },
  { label: 'Tài liệu', icon: FileText },
]

function App() {
  const [activeNav, setActiveNav] = useState('Tổng quan')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [showJoin, setShowJoin] = useState(false)
  const [query, setQuery] = useState('')
  const visibleCourses = courses.filter((course) => course.title.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><GraduationCap size={20} strokeWidth={2.2} /></div><span>lớp học<span className="brand-dot">.</span></span><button className="icon-button close-menu" onClick={() => setMobileMenu(false)} aria-label="Đóng menu"><X size={18} /></button></div>
        <div className="workspace-switch"><div className="workspace-avatar">ĐH</div><div className="workspace-copy"><strong>Đại học công nghệ Đồng Nai</strong><span>Không gian học tập</span></div><ChevronDown size={15} /></div>
        <div className="nav-caption">KHÔNG GIAN HỌC</div>
        <nav className="main-nav" aria-label="Điều hướng chính">
          {navItems.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActiveNav(label); setMobileMenu(false) }} className={`nav-item ${activeNav === label ? 'active' : ''}`}><Icon size={18} /><span>{label}</span>{label === 'Lịch học' && <span className="nav-count">2</span>}</button>)}
        </nav>
        <div className="sidebar-divider" />
        <div className="nav-caption">CÁ NHÂN</div>
        <nav className="main-nav">
          <button className="nav-item" onClick={() => setActiveNav('Tiến độ học tập')}><ArrowDownRight size={18} /><span>Tiến độ học tập</span></button>
          <button className="nav-item" onClick={() => setActiveNav('Cộng đồng')}><Users size={18} /><span>Cộng đồng</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-box"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Cần trợ giúp?</strong><span>Gửi câu hỏi cho chúng tôi</span></div><ArrowRight size={15} /></div>
          <button className="profile-row"><div className="profile-avatar">AT</div><div className="profile-copy"><strong>Anh Tuấn</strong><span>Sinh viên</span></div><MoreHorizontal size={19} /></button>
        </div>
      </aside>
      {mobileMenu && <button className="scrim" aria-label="Đóng menu" onClick={() => setMobileMenu(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button menu-toggle" onClick={() => setMobileMenu(true)} aria-label="Mở menu"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Không gian học</span><span className="crumb-slash">/</span><strong>{activeNav}</strong></div>
          <div className="top-actions"><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm lớp học..." /><kbd>⌘ K</kbd></label><button className="icon-button notification-button" aria-label="Thông báo"><Bell size={18} /><i /></button><div className="top-avatar">AT</div></div>
        </header>

        <div className="page-content">
          <section className="welcome-row"><div><div className="date-label"><Sparkles size={14} /> THỨ HAI, 16 THÁNG 11, 2026</div><h1>Chào buổi sáng, Tuấn<span>!</span></h1><p>Một ngày tốt để học thêm điều mới. Bạn có <strong>2 lớp học</strong> và <strong>1 bài tập</strong> đang chờ.</p></div><button className="primary-button" onClick={() => setShowJoin(true)}><Plus size={17} /> Tham gia lớp học</button></section>

          <section className="stats-grid" aria-label="Tổng quan học tập">
            <article className="stat-card"><div className="stat-top"><span>Lớp học đang tham gia</span><span className="stat-icon stat-icon-green"><BookOpen size={17} /></span></div><div className="stat-value">03 <span>lớp</span></div><div className="stat-foot"><span className="trend-up"><ArrowDownRight size={14} /> +1</span> so với học kỳ trước</div></article>
            <article className="stat-card"><div className="stat-top"><span>Giờ học tuần này</span><span className="stat-icon stat-icon-yellow"><Clock3 size={17} /></span></div><div className="stat-value">12.5 <span>giờ</span></div><div className="stat-foot">Mục tiêu tuần <span className="goal-text">15 giờ</span><span className="goal-track"><i /></span></div></article>
            <article className="stat-card"><div className="stat-top"><span>Bài tập hoàn thành</span><span className="stat-icon stat-icon-blue"><Check size={17} /></span></div><div className="stat-value">08 <span>/ 10</span></div><div className="stat-foot">Tiến độ học kỳ <strong className="progress-percent">80%</strong></div></article>
          </section>

          <div className="content-grid">
            <section className="courses-section">
              <div className="section-heading"><div><div className="eyebrow">HỌC TẬP</div><h2>Lớp học của tôi <span className="heading-count">03</span></h2></div><button className="text-button" onClick={() => setActiveNav('Lớp học của tôi')}>Tất cả lớp học <ArrowRight size={15} /></button></div>
              <div className="course-list">{visibleCourses.length ? visibleCourses.map((course) => <article className="course-card" key={course.code}><div className={`course-art ${course.color}`}><span>{course.icon}</span><small>{course.code}</small></div><div className="course-info"><div className="course-title-row"><div><h3>{course.title}</h3><span className="teacher-name">{course.teacher}</span></div><button className="icon-button more-button" aria-label={`Tùy chọn ${course.title}`}><MoreHorizontal size={19} /></button></div><div className="course-next"><span className="next-dot" /><span>Bài tiếp theo</span><strong>{course.next}</strong><span className="course-time">{course.time}</span></div><div className="course-progress-row"><div className="progress-track"><i style={{ width: `${course.progress}%` }} /></div><span>{course.progress}%</span><span className="student-count"><Users size={13} /> {course.students}</span></div></div></article>) : <div className="empty-state">Không tìm thấy lớp học phù hợp.</div>}</div>
            </section>

            <aside className="right-column">
              <section className="assignments-panel"><div className="section-heading compact"><div><div className="eyebrow">ĐỪNG BỎ LỠ</div><h2>Bài tập <span className="heading-count">03</span></h2></div><button className="icon-button panel-more" aria-label="Thêm tùy chọn"><MoreHorizontal size={19} /></button></div><div className="assignment-list">{assignments.map((item, index) => <article className="assignment-item" key={item.title}><div className={`assignment-date ${item.urgent ? 'date-urgent' : ''}`}><span>{index === 0 ? '16' : index === 1 ? '19' : '22'}</span><small>THG 11</small></div><div className="assignment-copy"><h3>{item.title}</h3><span>{item.course}</span><div className={`assignment-status ${item.status === 'Đã nộp' ? 'submitted' : item.urgent ? 'urgent' : ''}`}><Clock3 size={12} /> {item.due}</div></div></article>)}</div><button className="all-assignments" onClick={() => setActiveNav('Bài tập')}>Xem tất cả bài tập <ArrowRight size={15} /></button></section>

              <section className="week-panel"><div className="week-heading"><div><div className="eyebrow">LỊCH TRÌNH</div><h2>Tuần này</h2></div><button className="icon-button calendar-button" aria-label="Mở lịch"><CalendarDays size={17} /></button></div><div className="week-days">{[['T2','16',true],['T3','17',false],['T4','18',false],['T5','19',true],['T6','20',false],['T7','21',false],['CN','22',false]].map(([day,date,hasClass]) => <div className={`week-day ${date === '16' ? 'today' : ''}`} key={date}><span>{day}</span><strong>{date}</strong>{hasClass && <i />}</div>)}</div><div className="next-class"><div className="class-time-block"><strong>10:30</strong><span>45 phút</span></div><div className="class-detail"><span className="class-line" /><div><strong>Thiết kế hệ thống lưới</strong><span>Thiết kế giao diện số · Phòng 402</span></div></div><button className="icon-button class-arrow" aria-label="Xem chi tiết"><ArrowRight size={17} /></button></div></section>
            </aside>
          </div>
          <footer className="page-footer"><span>© 2026 Lớp học trực tuyến</span><span>Học tập chủ động, kết nối mỗi ngày <span className="footer-star">✳</span></span></footer>
        </div>
      </main>

      {showJoin && <div className="modal-backdrop" onClick={() => setShowJoin(false)}><div className="join-modal" role="dialog" aria-modal="true" aria-labelledby="join-title" onClick={(event) => event.stopPropagation()}><button className="icon-button modal-close" onClick={() => setShowJoin(false)} aria-label="Đóng"><X size={19} /></button><div className="modal-mark"><GraduationCap size={22} /></div><div className="eyebrow">MỞ RỘNG KHÔNG GIAN HỌC</div><h2 id="join-title">Tham gia lớp học</h2><p>Nhập mã lớp được giảng viên chia sẻ để ghi danh.</p><form onSubmit={(event) => { event.preventDefault(); setShowJoin(false) }}><label htmlFor="class-code">Mã lớp học</label><input id="class-code" placeholder="Ví dụ: WEB-312" autoFocus required /><button className="primary-button" type="submit">Gửi yêu cầu <ArrowRight size={16} /></button></form></div></div>}
    </div>
  )
}

function SessionApp() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('classroom-user')) } catch { return null }
  })
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('classroom-token')))

  useEffect(() => {
    if (!localStorage.getItem('classroom-token')) return
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => { clearSession(); setUser(null) })
      .finally(() => setChecking(false))
  }, [])

  if (checking) return <div className="loading-screen"><span className="brand-mark"><GraduationCap size={20} /></span><span>Đang mở không gian học...</span></div>
  if (!user) return <AuthPage onAuthenticated={setUser} />
  return <Workspace user={user} onLogout={() => { clearSession(); setUser(null) }} />
}

export default SessionApp