import { Link, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import './Navbar.css' // 👈 mantém seu CSS original

export default function Navbar() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)

  // 🔄 Carrega usuário do localStorage
  useEffect(() => {
    const userData = localStorage.getItem('user')

    if (userData) {
      try {
        setUser(JSON.parse(userData))
      } catch {
        setUser(null)
      }
    }
  }, [])

  const token = localStorage.getItem('token')

  // 🚪 Logout
  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/')
  }

  const isAdmin = user?.role === 'admin'
  const isLogged = !!token

  if (!isLogged) return null

  return (
    <footer className="navbar">
      <div className="navbar-content">

        {/* 👤 CLIENT */}
        {!isAdmin && (
          <>
            <Link to="/agendamento">Agendar</Link>
            <Link to="/meus-agendamentos">Meus agendamentos</Link>
          </>
        )}

        {/* 🔥 ADMIN */}
        {isAdmin && (
          <>
            <Link to="/dashboard">📊 Dashboard</Link>
            <Link to="/admin-usuarios">👥 Usuários</Link>
            <Link to="/admin-horarios">⏰ Horários</Link>
          </>
        )}

        {/* 🚪 Logout (sempre logado) */}
        <button onClick={logout}>Sair</button>

      </div>
    </footer>
  )
}