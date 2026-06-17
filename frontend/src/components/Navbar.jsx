import { Link, useNavigate } from 'react-router-dom'
import './Navbar.css'

export default function Navbar() {
  const navigate = useNavigate()
  const token = localStorage.getItem('token')
  const userData = localStorage.getItem('user')
  
  let user = null
  try {
    user = userData ? JSON.parse(userData) : null
  } catch {
    user = null
  }

  const isAdmin = user?.role === 'admin'

  if (!token || !isAdmin) return null

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/')
  }

  return (
    <nav className="navbar">
      <div className="navbar-content">
        <Link to="/dashboard">📊 Dashboard</Link>
        <Link to="/admin-usuarios">👥 Usuários</Link>
        <Link to="/admin-horarios">⏰ Horários</Link>
        <button onClick={logout}>🚪 Sair</button>
      </div>
    </nav>
  )
}
