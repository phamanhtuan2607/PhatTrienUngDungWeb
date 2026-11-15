import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowRight, Bell, BookOpen, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, FileText, GraduationCap, LayoutDashboard, LogOut, Menu, MoreHorizontal, Plus, Search, Settings, Sparkles, Users, X } from 'lucide-react'
import api from './api.js'

const roleNames = { student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' }
const courseColors = ['peach', 'blue', 'yellow', 'green']

export default function Workspace({ user, onLogout }) {
  const [activeNav, setActiveNav] = useState('Tổng quan')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [query, setQuery] = useState('')
  const [courses, setCourses] = useState([])
  const [catalog, setCatalog] = useState([])
  const [assignments, setAssignments] = useState([])
  const [adminUsers, setAdminUsers] = useState([])
  const [categories, setCategories] = useState([])
  const [adminTab, setAdminTab] = useState('users')
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [courseAssignments, setCourseAssignments] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [roster, setRoster] = useState([])
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const isTeacher = user.role === 'teacher'
  const isAdmin = user.role === 'admin'
  const isStudent = user.role === 'student'

  async function loadWorkspace() {
    setLoading(true)
    setError('')
    try {
      const catalogResponse = await api.get('/courses')
      setCatalog(catalogResponse.data.courses || [])
      if (isStudent) {
        const [enrollmentResponse, assignmentResponse] = await Promise.all([api.get('/enrollments/mine'), api.get('/assignments/mine')])
        setCourses(enrollmentResponse.data.enrollments.map((entry) => ({ ...entry.course, progress: entry.progress, completedLessons: entry.completedLessons })))
        setAssignments(assignmentResponse.data.assignments)
      } else if (isTeacher) {
        const { data } = await api.get('/courses?mine=true')
        setCourses(data.courses)
        const results = await Promise.all(data.courses.map((course) => api.get(`/assignments/course/${course._id}`).catch(() => ({ data: { assignments: [] } }))))
        setAssignments(results.flatMap((result) => result.data.assignments))
      } else {
        const [usersResponse, categoriesResponse] = await Promise.all([api.get('/admin/users'), api.get('/admin/categories')])
        setAdminUsers(usersResponse.data.users)
        setCategories(categoriesResponse.data.categories)
        setCourses(catalogResponse.data.courses)
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Không thể tải dữ liệu. Kiểm tra API và MongoDB.')
    } finally { setLoading(false) }
  }

  useEffect(() => { loadWorkspace() }, [user.id, user.role])

  const navItems = [
    { label: 'Tổng quan', icon: LayoutDashboard },
    { label: isStudent ? 'Lớp học của tôi' : 'Lớp học quản lý', icon: BookOpen },
    ...(isStudent ? [{ label: 'Khám phá lớp học', icon: Search }] : []),
    { label: 'Bài tập', icon: FileText }, { label: 'Lịch học', icon: CalendarDays }
  ]
  const visibleCourses = (activeNav === 'Khám phá lớp học' ? catalog : courses).filter((course) => `${course.title} ${course.code}`.toLowerCase().includes(query.toLowerCase()))
  const visibleAssignments = assignments.filter((item) => `${item.title} ${item.course?.title || ''}`.toLowerCase().includes(query.toLowerCase()))
  const showMessage = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 3500) }

  async function openCourse(course) {
    try {
      const [courseResponse, assignmentsResponse] = await Promise.all([api.get(`/courses/${course._id}`), api.get(`/assignments/course/${course._id}`).catch(() => ({ data: { assignments: [] } }))])
      setSelectedCourse({ ...courseResponse.data.course, completedLessons: course.completedLessons || [] })
      setCourseAssignments(assignmentsResponse.data.assignments)
      setModal({ type: 'course' })
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể mở lớp học.') }
  }

  async function handleJoin(event) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code')).trim().toUpperCase()
    try {
      const course = catalog.find((item) => item.code.toUpperCase() === code)
      if (!course) throw new Error('Không tìm thấy mã lớp đang mở.')
      await api.post(`/enrollments/${course._id}`)
      setModal(null); await loadWorkspace(); showMessage(`Bạn đã tham gia lớp ${course.title}.`)
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.message) }
  }

  async function handleCreateCourse(event) {
    event.preventDefault()
    try {
      await api.post('/courses', Object.fromEntries(new FormData(event.currentTarget).entries()))
      setModal(null); await loadWorkspace(); showMessage('Đã tạo lớp học mới.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể tạo lớp học.') }
  }

  async function handleUpdateCourse(event) {
    event.preventDefault()
    try {
      await api.patch(`/courses/${selectedCourse._id}`, Object.fromEntries(new FormData(event.currentTarget).entries()))
      const { data } = await api.get(`/courses/${selectedCourse._id}`)
      setSelectedCourse(data.course); setModal({ type: 'course' }); await loadWorkspace(); showMessage('Đã cập nhật lớp học.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể cập nhật lớp học.') }
  }

  async function deleteCourse() {
    if (!window.confirm(`Xóa lớp ${selectedCourse.title}? Bài tập, bài nộp và ghi danh liên quan cũng sẽ bị xóa.`)) return
    try {
      await api.delete(`/courses/${selectedCourse._id}`)
      setSelectedCourse(null); setModal(null); await loadWorkspace(); showMessage('Đã xóa lớp học.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể xóa lớp học.') }
  }

  async function showRoster(course) {
    try {
      const { data } = await api.get(`/courses/${course._id}/students`)
      setRoster(data.students); setModal({ type: 'roster' })
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể tải danh sách sinh viên.') }
  }

  async function handleAddLesson(event) {
    event.preventDefault()
    try {
      await api.post(`/courses/${selectedCourse._id}/lessons`, new FormData(event.currentTarget), { headers: { 'Content-Type': 'multipart/form-data' } })
      const { data } = await api.get(`/courses/${selectedCourse._id}`)
      setSelectedCourse(data.course); setModal({ type: 'course' }); showMessage('Đã thêm bài học.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể thêm bài học.') }
  }

  async function handleCreateAssignment(event) {
    event.preventDefault()
    try {
      await api.post(`/assignments/course/${selectedCourse._id}`, Object.fromEntries(new FormData(event.currentTarget).entries()))
      const { data } = await api.get(`/assignments/course/${selectedCourse._id}`)
      setCourseAssignments(data.assignments); setModal({ type: 'course' }); showMessage('Đã tạo bài tập.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể tạo bài tập.') }
  }

  async function handleSubmitAssignment(event) {
    event.preventDefault()
    try {
      await api.post(`/assignments/${modal.assignment._id}/submissions`, new FormData(event.currentTarget), { headers: { 'Content-Type': 'multipart/form-data' } })
      setModal(null); await loadWorkspace(); showMessage('Đã nộp bài tập.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể nộp bài.') }
  }

  async function showSubmissions(assignment) {
    try {
      const { data } = await api.get(`/assignments/${assignment._id}/submissions`)
      setSubmissions(data.submissions); setModal({ type: 'grade', assignment })
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể tải bài nộp.') }
  }

  async function gradeSubmission(event, submission) {
    event.preventDefault()
    try {
      await api.patch(`/assignments/submissions/${submission._id}/grade`, Object.fromEntries(new FormData(event.currentTarget).entries()))
      await showSubmissions(modal.assignment); showMessage('Đã lưu điểm và nhận xét.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể lưu điểm.') }
  }

  async function toggleUser(item) {
    try {
      const { data } = await api.patch(`/admin/users/${item._id}`, { active: !item.active })
      setAdminUsers((users) => users.map((entry) => entry._id === item._id ? { ...entry, active: data.user.active } : entry))
      showMessage(data.user.active ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể cập nhật tài khoản.') }
  }

  async function handleCategory(event) {
    event.preventDefault()
    try {
      await api.post('/admin/categories', Object.fromEntries(new FormData(event.currentTarget).entries()))
      const { data } = await api.get('/admin/categories')
      setCategories(data.categories); setModal(null); showMessage('Đã tạo danh mục khóa học.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể tạo danh mục.') }
  }

  async function markLesson(lesson, completed) {
    try {
      await api.patch(`/enrollments/${selectedCourse._id}/progress`, { lessonId: lesson._id, completed })
      await loadWorkspace(); showMessage('Đã cập nhật tiến độ học tập.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể cập nhật tiến độ.') }
  }

  async function updateCategory(category) {
    const name = window.prompt('Tên danh mục', category.name)
    if (!name?.trim()) return
    try {
      await api.patch(`/admin/categories/${category._id}`, { name: name.trim(), description: category.description })
      const { data } = await api.get('/admin/categories')
      setCategories(data.categories); showMessage('Đã cập nhật danh mục.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể cập nhật danh mục.') }
  }

  async function removeCategory(category) {
    if (!window.confirm(`Xóa danh mục “${category.name}”?`)) return
    try {
      await api.delete(`/admin/categories/${category._id}`)
      setCategories((items) => items.filter((item) => item._id !== category._id))
      showMessage('Đã xóa danh mục.')
    } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể xóa danh mục.') }
  }

  const action = isTeacher ? { label: 'Tạo lớp học', icon: Plus, run: () => setModal({ type: 'createCourse' }) } : isAdmin ? { label: 'Quản lý người dùng', icon: Users, run: () => setActiveNav('Quản trị') } : { label: 'Tham gia lớp học', icon: Plus, run: () => { setError(''); setModal({ type: 'join' }) } }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><GraduationCap size={20} /></div><span>lớp học<span className="brand-dot">.</span></span><button className="icon-button close-menu" onClick={() => setMobileMenu(false)} aria-label="Đóng menu"><X size={18} /></button></div>s
      <div className="workspace-switch"><div className="workspace-avatar">ĐH</div><div className="workspace-copy"><strong>Đại học công nghệ Đồng Nai</strong><span>Không gian học tập</span></div><ChevronDown size={15} /></div>
      <div className="nav-caption">KHÔNG GIAN HỌC</div><nav className="main-nav">{navItems.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActiveNav(label); setMobileMenu(false) }} className={`nav-item ${activeNav === label ? 'active' : ''}`}><Icon size={18} /><span>{label}</span>{label === 'Bài tập' && assignments.length > 0 && <span className="nav-count">{assignments.length}</span>}</button>)}</nav>
      {isAdmin && <><div className="sidebar-divider" /><div className="nav-caption">HỆ THỐNG</div><nav className="main-nav"><button className={`nav-item ${activeNav === 'Quản trị' ? 'active' : ''}`} onClick={() => setActiveNav('Quản trị')}><Settings size={18} /><span>Quản trị</span></button></nav></>}
      <div className="sidebar-divider" /><div className="nav-caption">CÁ NHÂN</div><nav className="main-nav"><button className="nav-item" onClick={() => setActiveNav('Tiến độ học tập')}><ArrowDownRight size={18} /><span>Tiến độ học tập</span></button><button className="nav-item" onClick={() => setActiveNav('Cộng đồng')}><Users size={18} /><span>Cộng đồng</span></button></nav>
      <div className="sidebar-bottom"><div className="help-box"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Cần trợ giúp?</strong><span>Gửi câu hỏi cho chúng tôi</span></div><ArrowRight size={15} /></div><button className="profile-row" onClick={onLogout}><div className="profile-avatar">{user.name.slice(0, 1)}</div><div className="profile-copy"><strong>{user.name}</strong><span>{roleNames[user.role]}</span></div><LogOut size={17} /></button></div>
    </aside>
    {mobileMenu && <button className="scrim" aria-label="Đóng menu" onClick={() => setMobileMenu(false)} />}
    <main className="main-area"><header className="topbar"><button className="icon-button menu-toggle" onClick={() => setMobileMenu(true)} aria-label="Mở menu"><Menu size={20} /></button><div className="breadcrumbs"><span>Không gian học</span><span className="crumb-slash">/</span><strong>{activeNav}</strong></div><div className="top-actions"><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm lớp học..." /><kbd>⌘ K</kbd></label><button className="icon-button notification-button" aria-label="Thông báo"><Bell size={18} /><i /></button><div className="top-avatar">{user.name.slice(0, 1)}</div></div></header>
      <div className="page-content"><section className="welcome-row"><div><div className="date-label"><Sparkles size={14} /> KHÔNG GIAN HỌC TẬP · {roleNames[user.role].toUpperCase()}</div><h1>{activeNav === 'Tổng quan' ? <>Chào bạn, {user.name.trim().split(/\s+/).at(-1)}<span>!</span></> : activeNav}</h1><p>{isStudent ? <>Tiếp tục hành trình học tập. Bạn đang tham gia <strong>{courses.length} lớp học</strong>.</> : isTeacher ? <>Quản lý lớp học, bài giảng và tiến độ của sinh viên.</> : <>Theo dõi người dùng và danh mục toàn hệ thống.</>}</p></div><button className="primary-button" onClick={action.run}><action.icon size={17} /> {action.label}</button></section>
        {error && <div className="notice error-notice" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Đóng"><X size={16} /></button></div>}{notice && <div className="notice success-notice" role="status"><Check size={16} /><span>{notice}</span></div>}
        {activeNav === 'Quản trị' && isAdmin ? <AdminView users={adminUsers} categories={categories} tab={adminTab} setTab={setAdminTab} onToggleUser={toggleUser} onCreateCategory={() => setModal({ type: 'category' })} onUpdateCategory={updateCategory} onDeleteCategory={removeCategory} /> : activeNav === 'Bài tập' ? <AssignmentView assignments={visibleAssignments} isStudent={isStudent} onSubmit={(item) => setModal({ type: 'submit', assignment: item })} onGrade={showSubmissions} /> : ['Tổng quan', 'Lớp học của tôi', 'Lớp học quản lý', 'Khám phá lớp học'].includes(activeNav) ? <>
          {activeNav === 'Tổng quan' && <section className="stats-grid"><StatCard title={isTeacher ? 'Lớp học đang giảng dạy' : 'Lớp học đang tham gia'} value={courses.length} unit="lớp" icon={<BookOpen size={17} />} tone="green" foot={isTeacher ? 'Các lớp do bạn quản lý' : 'Trong không gian học tập'} /><StatCard title="Bài tập cần theo dõi" value={assignments.filter((item) => item.submission?.score == null).length} unit="bài" icon={<Clock3 size={17} />} tone="yellow" foot="Cập nhật từ các lớp học" /><StatCard title={isStudent ? 'Bài tập đã chấm điểm' : 'Tổng số sinh viên'} value={isStudent ? assignments.filter((item) => item.submission?.score != null).length : courses.reduce((sum, item) => sum + (item.studentCount || 0), 0)} unit={isStudent ? 'bài' : 'bạn'} icon={<Check size={17} />} tone="blue" foot={isStudent ? 'Xem điểm trong mục Bài tập' : 'Đã ghi danh vào lớp'} /></section>}
          <div className="content-grid"><section className="courses-section"><div className="section-heading"><div><div className="eyebrow">{activeNav === 'Khám phá lớp học' ? 'DANH MỤC MỞ' : 'HỌC TẬP'}</div><h2>{activeNav === 'Khám phá lớp học' ? 'Lớp học đang mở' : isStudent ? 'Lớp học của tôi' : 'Lớp học quản lý'} <span className="heading-count">{visibleCourses.length}</span></h2></div>{isStudent && activeNav !== 'Khám phá lớp học' && <button className="text-button" onClick={() => setActiveNav('Khám phá lớp học')}>Khám phá lớp <ArrowRight size={15} /></button>}</div>{loading ? <div className="empty-state">Đang tải dữ liệu lớp học...</div> : visibleCourses.length ? <div className="course-list">{visibleCourses.map((course, index) => <CourseCard key={course._id} course={course} index={index} isCatalog={activeNav === 'Khám phá lớp học'} isStudent={isStudent} onOpen={() => openCourse(course)} onJoin={async () => { try { await api.post(`/enrollments/${course._id}`); await loadWorkspace(); showMessage(`Đã ghi danh lớp ${course.title}.`) } catch (requestError) { setError(requestError.response?.data?.message || 'Không thể ghi danh.') } }} />)}</div> : <div className="empty-state">{isStudent && activeNav !== 'Khám phá lớp học' ? 'Bạn chưa tham gia lớp học nào. Hãy khám phá các lớp đang mở.' : 'Chưa có dữ liệu phù hợp.'}</div>}</section><aside className="right-column"><AssignmentPanel assignments={assignments.slice(0, 3)} onOpen={() => setActiveNav('Bài tập')} /><WeekPanel /></aside></div>
        </> : activeNav === 'Lịch học' ? <WeekPanel expanded /> : activeNav === 'Tài liệu' ? <MaterialView courses={courses} onOpen={openCourse} /> : <div className="empty-state">Mục này sẽ được cập nhật khi có dữ liệu.</div>}
        <footer className="page-footer"><span>© 2026 Lớp học trực tuyến</span><span>Học tập chủ động, kết nối mỗi ngày <span className="footer-star">✳</span></span></footer>
      </div>
    </main>
    {modal && <Modal title={modalTitle(modal.type)} onClose={() => { setModal(null); setError('') }} error={error}>
      {modal.type === 'join' && <form className="modal-form" onSubmit={handleJoin}><p>Nhập mã lớp được giảng viên chia sẻ để ghi danh.</p><label htmlFor="join-code">Mã lớp học</label><input id="join-code" name="code" placeholder="Ví dụ: WEB-312" required autoFocus /><button className="primary-button">Gửi yêu cầu <ArrowRight size={16} /></button></form>}
      {modal.type === 'createCourse' && <form className="modal-form" onSubmit={handleCreateCourse}><p>Tạo không gian học tập mới cho sinh viên.</p><label htmlFor="create-course-title">Tên lớp học</label><input id="create-course-title" name="title" required /><label htmlFor="create-course-code">Mã lớp</label><input id="create-course-code" name="code" placeholder="WEB-312" required /><label htmlFor="create-course-description">Mô tả</label><textarea id="create-course-description" name="description" rows="3" required /><label htmlFor="create-course-status">Trạng thái</label><select id="create-course-status" name="status"><option value="open">Đang mở đăng ký</option><option value="closed">Đã đóng</option></select><button className="primary-button">Tạo lớp học <Plus size={16} /></button></form>}
      {modal.type === 'editCourse' && selectedCourse && <form className="modal-form" onSubmit={handleUpdateCourse}><p>Cập nhật thông tin lớp học.</p><label htmlFor="edit-course-title">Tên lớp học</label><input id="edit-course-title" name="title" defaultValue={selectedCourse.title} required /><label htmlFor="edit-course-code">Mã lớp</label><input id="edit-course-code" name="code" defaultValue={selectedCourse.code} required /><label htmlFor="edit-course-description">Mô tả</label><textarea id="edit-course-description" name="description" rows="3" defaultValue={selectedCourse.description} required /><label htmlFor="edit-course-status">Trạng thái</label><select id="edit-course-status" name="status" defaultValue={selectedCourse.status}><option value="open">Đang mở đăng ký</option><option value="closed">Đã đóng</option></select><button className="primary-button">Lưu thay đổi <Check size={16} /></button></form>}
      {modal.type === 'addLesson' && <form className="modal-form" onSubmit={handleAddLesson}><p>Thêm bài đọc, video hoặc tài liệu cho lớp.</p><label>Tên bài học</label><input name="title" required /><label>Loại nội dung</label><select name="type"><option value="reading">Bài đọc</option><option value="video">Video / liên kết</option><option value="file">Tài liệu</option></select><label>Nội dung hoặc đường dẫn video</label><textarea name="content" rows="3" /><label>Tệp đính kèm (tối đa 15 MB)</label><input type="file" name="file" accept=".pdf,.txt,.doc,.docx,.pptx,.png,.jpg,.jpeg,.webp,.zip" /><button className="primary-button">Thêm bài học <Plus size={16} /></button></form>}
      {modal.type === 'createAssignment' && <form className="modal-form" onSubmit={handleCreateAssignment}><p>Giao bài tập mới cho sinh viên trong lớp.</p><label>Tên bài tập</label><input name="title" required /><label>Mô tả yêu cầu</label><textarea name="description" rows="3" required /><label>Hạn nộp</label><input type="datetime-local" name="dueDate" required /><label>Điểm tối đa</label><input type="number" name="maxScore" min="1" max="100" defaultValue="10" required /><button className="primary-button">Tạo bài tập <Plus size={16} /></button></form>}
      {modal.type === 'course' && selectedCourse && <CourseDetail course={selectedCourse} assignments={courseAssignments} isStudent={isStudent} onAddLesson={() => setModal({ type: 'addLesson' })} onAddAssignment={() => setModal({ type: 'createAssignment' })} onSubmit={(item) => setModal({ type: 'submit', assignment: item })} onGrade={showSubmissions} onMarkLesson={markLesson} onEdit={() => setModal({ type: 'editCourse' })} onDelete={deleteCourse} onStudents={() => showRoster(selectedCourse)} />}
      {modal.type === 'roster' && <div className="data-list">{roster.length ? roster.map((entry) => <article className="data-row" key={entry._id}><div className="profile-avatar table-avatar">{entry.student.name.slice(0, 1)}</div><div className="data-main"><strong>{entry.student.name}</strong><span>{entry.student.email}</span></div><span className="score-pill">{entry.progress}%</span></article>) : <div className="detail-empty">Chưa có sinh viên ghi danh.</div>}</div>}
      {modal.type === 'submit' && <form className="modal-form" onSubmit={handleSubmitAssignment}><p>{modal.assignment.title}</p><label>Nội dung bài làm</label><textarea name="text" rows="5" /><label>Tệp bài làm (PDF, Word, ảnh hoặc ZIP; tối đa 15 MB)</label><input type="file" name="file" accept=".pdf,.txt,.doc,.docx,.pptx,.png,.jpg,.jpeg,.webp,.zip" /><button className="primary-button">Nộp bài <ArrowRight size={16} /></button></form>}
      {modal.type === 'grade' && <SubmissionList assignment={modal.assignment} submissions={submissions} onGrade={gradeSubmission} />}
      {modal.type === 'category' && <form className="modal-form" onSubmit={handleCategory}><p>Tạo danh mục để phân loại khóa học.</p><label>Tên danh mục</label><input name="name" required /><label>Mô tả</label><textarea name="description" rows="3" /><button className="primary-button">Tạo danh mục <Plus size={16} /></button></form>}
    </Modal>}
  </div>
}

function StatCard({ title, value, unit, icon, tone, foot }) { return <article className="stat-card"><div className="stat-top"><span>{title}</span><span className={`stat-icon stat-icon-${tone}`}>{icon}</span></div><div className="stat-value">{value} <span>{unit}</span></div><div className="stat-foot">{foot}</div></article> }

function CourseCard({ course, index, isCatalog, isStudent, onOpen, onJoin }) {
  return <article className="course-card course-card-interactive" onClick={onOpen} onKeyDown={(event) => { if (event.key === 'Enter') onOpen() }} role="button" tabIndex="0"><div className={`course-art ${courseColors[index % courseColors.length]}`}><span>{course.code?.split('-')[0] || '✳'}</span><small>{course.code}</small></div><div className="course-info"><div className="course-title-row"><div><h3>{course.title}</h3><span className="teacher-name">{course.teacher?.name || 'Lớp học trực tuyến'}{course.category?.name ? ` · ${course.category.name}` : ''}</span></div><button className="icon-button more-button" onClick={(event) => { event.stopPropagation(); onOpen() }} aria-label={`Mở ${course.title}`}><MoreHorizontal size={19} /></button></div><div className="course-next"><span className="next-dot" /><span>{isCatalog ? 'Mã lớp' : 'Tiến độ'}</span><strong>{isCatalog ? course.code : `${course.progress ?? 0}% hoàn thành`}</strong><span className="course-time">{course.studentCount ?? 0} sinh viên</span></div><div className="course-progress-row"><div className="progress-track"><i style={{ width: `${isCatalog ? 100 : course.progress ?? 0}%` }} /></div><span>{isCatalog ? 'Mở' : `${course.progress ?? 0}%`}</span><span className="student-count"><Users size={13} /> {course.studentCount ?? 0}</span>{isCatalog && isStudent && <button className="small-action" onClick={(event) => { event.stopPropagation(); onJoin() }}>Ghi danh</button>}</div></div></article>
}

function AssignmentPanel({ assignments, onOpen }) {
  return <section className="assignments-panel"><div className="section-heading compact"><div><div className="eyebrow">ĐỪNG BỎ LỠ</div><h2>Bài tập <span className="heading-count">{assignments.length}</span></h2></div><button className="icon-button panel-more" onClick={onOpen} aria-label="Xem tất cả"><MoreHorizontal size={19} /></button></div><div className="assignment-list">{assignments.length ? assignments.map((item, index) => <article className="assignment-item" key={item._id}><div className={`assignment-date ${index === 0 ? 'date-urgent' : ''}`}><span>{new Date(item.dueDate).getDate()}</span><small>THG {new Date(item.dueDate).getMonth() + 1}</small></div><div className="assignment-copy"><h3>{item.title}</h3><span>{item.course?.title || 'Lớp học'}</span><div className={`assignment-status ${item.submission?.score != null ? 'submitted' : index === 0 ? 'urgent' : ''}`}><Clock3 size={12} />{item.submission?.score != null ? `Đã chấm · ${item.submission.score} điểm` : new Date(item.dueDate).toLocaleDateString('vi-VN')}</div></div></article>) : <div className="detail-empty">Chưa có bài tập.</div>}</div><button className="all-assignments" onClick={onOpen}>Xem tất cả bài tập <ArrowRight size={15} /></button></section>
}

function WeekPanel({ expanded = false }) {
  const today = new Date(); const monday = new Date(today); monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const days = Array.from({ length: 7 }, (_, index) => { const day = new Date(monday); day.setDate(monday.getDate() + index); return day })
  return <section className={`week-panel ${expanded ? 'week-expanded' : ''}`}><div className="week-heading"><div><div className="eyebrow">LỊCH TRÌNH</div><h2>Tuần này</h2></div><button className="icon-button calendar-button" aria-label="Lịch học"><CalendarDays size={17} /></button></div><div className="week-days">{days.map((day) => <div className={`week-day ${day.toDateString() === today.toDateString() ? 'today' : ''}`} key={day.toISOString()}><span>{['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][day.getDay()]}</span><strong>{day.getDate()}</strong></div>)}</div><div className="next-class"><div className="class-time-block"><strong>--:--</strong><span>Chưa có lịch</span></div><div className="class-detail"><span className="class-line" /><div><strong>Lịch học sẽ hiển thị tại đây</strong><span>Giảng viên có thể cập nhật lịch lớp học</span></div></div></div></section>
}

function AssignmentView({ assignments, isStudent, onSubmit, onGrade }) {
  return <section className="table-view"><div className="section-heading"><div><div className="eyebrow">THEO DÕI TIẾN ĐỘ</div><h2>Danh sách bài tập</h2></div></div>{assignments.length ? <div className="data-list">{assignments.map((item) => <article className="data-row" key={item._id}><div className="data-icon"><FileText size={18} /></div><div className="data-main"><strong>{item.title}</strong><span>{item.course?.title || 'Lớp học'} · Hạn nộp {new Date(item.dueDate).toLocaleString('vi-VN')}{item.submission?.score != null ? ` · Điểm ${item.submission.score}/${item.maxScore}` : ''}</span>{item.submission?.feedback && <span>Nhận xét: {item.submission.feedback}</span>}</div>{isStudent && item.submission?.score != null ? <span className="score-pill">Đã chấm</span> : isStudent ? <button className="small-action" onClick={() => onSubmit(item)}>{item.submission ? 'Cập nhật bài' : 'Nộp bài'}</button> : <button className="small-action" onClick={() => onGrade(item)}>Xem bài nộp</button>}</article>)}</div> : <div className="empty-state">Chưa có bài tập nào trong các lớp học của bạn.</div>}</section>
}

function AdminView({ users, categories, tab, setTab, onToggleUser, onCreateCategory, onUpdateCategory, onDeleteCategory }) {
  return <section className="table-view"><div className="admin-tabs"><button className={tab === 'users' ? 'selected' : ''} onClick={() => setTab('users')}>Người dùng <span>{users.length}</span></button><button className={tab === 'categories' ? 'selected' : ''} onClick={() => setTab('categories')}>Danh mục <span>{categories.length}</span></button>{tab === 'categories' && <button className="primary-button admin-add" onClick={onCreateCategory}><Plus size={15} /> Tạo danh mục</button>}</div>{tab === 'users' ? <div className="data-list">{users.map((item) => <article className="data-row" key={item._id}><div className="profile-avatar table-avatar">{item.name.slice(0, 1)}</div><div className="data-main"><strong>{item.name}</strong><span>{item.email} · {roleNames[item.role]}</span></div><span className={`status-pill ${item.active ? 'status-active' : 'status-blocked'}`}>{item.active ? 'Đang hoạt động' : 'Đã khóa'}</span><button className="small-action" onClick={() => onToggleUser(item)}>{item.active ? 'Khóa' : 'Mở khóa'}</button></article>)}</div> : <div className="data-list">{categories.length ? categories.map((item) => <article className="data-row" key={item._id}><div className="data-icon"><BookOpen size={18} /></div><div className="data-main"><strong>{item.name}</strong><span>{item.description || 'Chưa có mô tả'}</span></div><button className="small-action" onClick={() => onUpdateCategory(item)}>Sửa</button><button className="small-action danger-action" onClick={() => onDeleteCategory(item)}>Xóa</button></article>) : <div className="empty-state">Chưa có danh mục khóa học.</div>}</div>}</section>
}

function MaterialView({ courses, onOpen }) {
  return <section className="table-view"><div className="section-heading"><div><div className="eyebrow">TÀI NGUYÊN HỌC TẬP</div><h2>Tài liệu theo lớp học</h2></div></div>{courses.length ? <div className="data-list">{courses.map((course) => <article className="data-row" key={course._id}><div className="data-icon"><BookOpen size={18} /></div><div className="data-main"><strong>{course.title}</strong><span>{course.code} · {course.lessons?.length || 0} bài học và tài liệu</span></div><button className="small-action" onClick={() => onOpen(course)}>Mở nội dung</button></article>)}</div> : <div className="empty-state">Bạn chưa tham gia lớp học nào.</div>}</section>
}

function CourseDetail({ course, assignments, isStudent, onAddLesson, onAddAssignment, onSubmit, onGrade, onMarkLesson, onEdit, onDelete, onStudents }) {
  return <div className="course-detail"><div className="detail-summary"><span className="course-code-tag">{course.code}</span><p>{course.description}</p><span className="teacher-name">Giảng viên: {course.teacher?.name || 'Chưa cập nhật'}</span>{!isStudent && <div className="course-manage-actions"><button className="small-action" onClick={onEdit}>Chỉnh sửa lớp</button><button className="small-action" onClick={onStudents}>Danh sách sinh viên</button><button className="small-action danger-action" onClick={onDelete}>Xóa lớp</button></div>}</div><div className="detail-section-title"><h3>Bài học và tài liệu</h3>{!isStudent && <button className="text-button" onClick={onAddLesson}><Plus size={14} /> Thêm bài học</button>}</div>{course.lessons?.length ? <div className="lesson-list">{course.lessons.map((lesson, index) => { const completed = course.completedLessons?.some((id) => String(id) === String(lesson._id)); return <div className="lesson-row" key={lesson._id}><span className="lesson-number">{String(index + 1).padStart(2, '0')}</span><div><strong>{lesson.title}</strong><span>{lesson.type === 'video' ? 'Video' : lesson.type === 'file' ? 'Tài liệu' : 'Bài đọc'}{lesson.content ? ' · ' : ''}{lesson.type === 'video' && /^https?:\/\//i.test(lesson.content) ? <a href={lesson.content} target="_blank" rel="noreferrer">Mở video</a> : lesson.content}</span></div>{lesson.fileUrl && <a className="icon-button" href={lesson.fileUrl} target="_blank" rel="noreferrer" aria-label="Mở tài liệu"><ArrowRight size={16} /></a>}{isStudent && <button className={`lesson-check ${completed ? 'lesson-completed' : ''}`} onClick={() => onMarkLesson(lesson, !completed)} aria-label={completed ? 'Đánh dấu chưa hoàn thành' : 'Đánh dấu hoàn thành'}><Check size={15} /></button>}</div> })}</div> : <div className="detail-empty">Chưa có nội dung học tập.</div>}<div className="detail-section-title assignment-detail-heading"><h3>Bài tập</h3>{!isStudent && <button className="text-button" onClick={onAddAssignment}><Plus size={14} /> Tạo bài tập</button>}</div>{assignments.length ? <div className="lesson-list">{assignments.map((item) => <div className="lesson-row" key={item._id}><span className="lesson-number"><FileText size={14} /></span><div><strong>{item.title}</strong><span>Hạn nộp: {new Date(item.dueDate).toLocaleString('vi-VN')}{item.submission?.score != null ? ` · Điểm: ${item.submission.score}` : ''}</span></div>{isStudent ? <button className="small-action" onClick={() => onSubmit(item)}>{item.submission ? 'Cập nhật bài' : 'Nộp bài'}</button> : <button className="small-action" onClick={() => onGrade(item)}>Bài nộp</button>}</div>)}</div> : <div className="detail-empty">Chưa có bài tập nào.</div>}</div>
}

function SubmissionList({ assignment, submissions, onGrade }) {
  return <div className="submission-list">{submissions.length ? submissions.map((submission) => <form key={submission._id} className="submission-item" onSubmit={(event) => onGrade(event, submission)}><div className="submission-heading"><strong>{submission.student?.name}</strong><span>{new Date(submission.submittedAt).toLocaleString('vi-VN')}</span></div>{submission.text && <p>{submission.text}</p>}{submission.fileUrl && <a href={submission.fileUrl} target="_blank" rel="noreferrer">{submission.originalFileName || 'Mở tệp bài làm'} <ArrowRight size={13} /></a>}<div className="grade-fields"><label>Điểm<input type="number" name="score" min="0" max={assignment.maxScore} step="0.5" defaultValue={submission.score ?? ''} required /></label><label>Nhận xét<input name="feedback" defaultValue={submission.feedback} placeholder="Nhận xét cho sinh viên" /></label><button className="small-action">Lưu điểm</button></div></form>) : <div className="detail-empty">Chưa có sinh viên nộp bài.</div>}</div>
}

function Modal({ title, onClose, error, children }) {
  return <div className="modal-backdrop" onClick={onClose}><div className="join-modal app-modal" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}><button className="icon-button modal-close" onClick={onClose} aria-label="Đóng"><X size={19} /></button><div className="eyebrow">KHÔNG GIAN HỌC TẬP</div><h2>{title}</h2>{error && <div className="form-error">{error}</div>}{children}</div></div>
}

function modalTitle(type) { return ({ join: 'Tham gia lớp học', createCourse: 'Tạo lớp học', editCourse: 'Chỉnh sửa lớp học', addLesson: 'Thêm bài học', createAssignment: 'Tạo bài tập', course: 'Chi tiết lớp học', submit: 'Nộp bài tập', grade: 'Bài nộp của sinh viên', roster: 'Danh sách sinh viên', category: 'Tạo danh mục' })[type] }