import { useState } from 'react'
import { ArrowRight, BookOpen, GraduationCap, LockKeyhole, Mail, Sparkles, UserRound } from 'lucide-react'
import api, { saveSession } from './api.js'

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())
    try {
      const { data } = await api.post(`/auth/${mode === 'login' ? 'login' : 'register'}`, payload)
      saveSession(data)
      onAuthenticated(data.user)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Không thể kết nối máy chủ. Hãy kiểm tra API và MongoDB.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="auth-screen"><section className="auth-aside"><a className="auth-brand" href="#home"><span className="brand-mark"><GraduationCap size={20} /></span> lớp học<span className="brand-dot">.</span></a><div className="auth-message"><div className="date-label"><Sparkles size={14} /> KHÔNG GIAN HỌC TẬP CỦA BẠN</div><h1>Học cùng nhau,<br /><em>tiến xa hơn.</em></h1><p>Một nơi để lớp học, bài giảng và những ý tưởng mới gặp nhau.</p><div className="auth-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="book-stack"><BookOpen size={52} strokeWidth={1.2} /></div><div className="art-note note-top">Buổi học mới <span>✳</span></div><div className="art-note note-bottom"><i /> 24 bạn đang học</div></div></div><div className="auth-aside-foot">© 2026 Lớp học trực tuyến <span>Học tập chủ động, kết nối mỗi ngày</span></div></section><section className="auth-main"><div className="auth-form-wrap"><div className="auth-mobile-brand"><span className="brand-mark"><GraduationCap size={18} /></span> lớp học<span className="brand-dot">.</span></div><div className="eyebrow">CHÀO MỪNG BẠN</div><h2>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</h2><p className="auth-intro">{mode === 'login' ? 'Tiếp tục hành trình học tập của bạn.' : 'Bắt đầu xây dựng không gian học tập của riêng bạn.'}</p><form className="auth-form" onSubmit={handleSubmit}>{mode === 'register' && <><label htmlFor="name">Họ và tên</label><div className="field-wrap"><UserRound size={16} /><input id="name" name="name" placeholder="Nguyễn Minh Anh" autoComplete="name" required /></div></>}<label htmlFor="email">Email</label><div className="field-wrap"><Mail size={16} /><input id="email" name="email" type="email" placeholder="ban@email.com" autoComplete="email" required /></div><label htmlFor="password">Mật khẩu</label><div className="field-wrap"><LockKeyhole size={16} /><input id="password" name="password" type="password" placeholder="Tối thiểu 8 ký tự" minLength="8" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></div>{mode === 'register' && <><label htmlFor="role">Bạn là</label><select className="role-select" id="role" name="role"><option value="student">Sinh viên</option><option value="teacher">Giảng viên</option></select></>}{error && <div className="form-error" role="alert">{error}</div>}<button className="primary-button auth-submit" disabled={busy}>{busy ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'} <ArrowRight size={16} /></button></form><div className="auth-switch">{mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Đăng ký' : 'Đăng nhập'}</button></div><div className="auth-security"><LockKeyhole size={13} /> Thông tin của bạn được bảo vệ an toàn</div></div></section></main>
}