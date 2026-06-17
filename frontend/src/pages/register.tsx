import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export default function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async () => {
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await api.post('/api/auth/register', {
        name,
        email,
        password,
      })

      localStorage.setItem('token', response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))

      setSuccess('Usuário cadastrado com sucesso!')
      setName('')
      setEmail('')
      setPassword('')

      setTimeout(() => navigate('/'), 1000)
    } catch (error: any) {
      const message =
        error.response?.data?.errors?.[0]?.msg ||
        error.response?.data?.message ||
        'Erro ao cadastrar'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="form-container">
      <h1 className="text-center mb-4">Cadastro</h1>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="form-group">
        <input
          placeholder="Nome"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </div>

      <div className="form-group">
        <input
          placeholder="E-mail"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />
      </div>

      <div className="form-group">
        <input
          type="password"
          placeholder="Senha"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
      </div>

      <button className="btn" onClick={handleRegister} disabled={loading}>
        {loading ? 'Cadastrando...' : 'Cadastrar'}
      </button>

      <p className="text-center mt-4">
        Já tem conta?{' '}
        <span className="text-link" onClick={() => navigate('/')}>
          Fazer login
        </span>
      </p>
    </div>
  )
}