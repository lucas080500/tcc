import { useEffect, useState } from 'react'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'

interface Service {
  id: string
  name: string
  price: number
}

export default function Agendamento() {
  const [services, setServices] = useState<Service[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/api/services').then(res => {
      setServices(res.data.services)
    })
  }, [])

  return (
    <div className="container">
      <h1>Escolha o serviço</h1>

      <div className="grid">
        {services.map(s => (
          <div key={s.id} className="card">
            <div className="card-header">{s.name}</div>
            <div className="card-body mb-2">
              <strong>R$ {s.price.toFixed(2)}</strong>
            </div>
            <div className="card-footer">
              <button
                className="btn"
                onClick={() =>
                  navigate(`/horarios/${s.id}`, {
                    state: { service: s }
                  })
                }
              >
                Agendar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}