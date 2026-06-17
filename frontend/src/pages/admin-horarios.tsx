import { useEffect, useState } from 'react'
import api from '../services/api'

interface BusinessHour {
  id: string
  day_of_week: number
  open_time: string
  close_time: string
  is_open: boolean
}

interface Appointment {
  id: string
  client_id?: string
  client_name?: string
  user_name?: string
  date: string
  start_time: string
  end_time: string
  status: string
  total_price?: number
  services?: Array<{ id: string; name: string; price: number }>
}

const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export default function AdminHorarios() {
  // Componente administrativo que mostra agenda do dia e configura horários de funcionamento.
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)
  const [editingDay, setEditingDay] = useState<number | null>(null)
  const [tempData, setTempData] = useState<Partial<BusinessHour>>({ is_open: false, open_time: '', close_time: '', day_of_week: 0 })
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState<string | null>(null)

  // Função que busca os horários de funcionamento do backend.
  async function fetchBusinessHours() {
    try {
      setLoading(true)
      const res = await api.get('/api/dashboard/business-hours')
      setBusinessHours(res.data.business_hours || [])
    } catch (err) {
      console.error(err)
      alert('Erro ao carregar horários')
    } finally {
      setLoading(false)
    }
  }

  // Função que busca agendamentos para a data selecionada.
  async function fetchAppointmentsForDay(date: string) {
    try {
      const res = await api.get(`/api/appointments?date=${date}`)
      setAppointments(res.data.appointments || [])
    } catch (err) {
      console.error(err)
      setAppointments([])
    }
  }

  async function updateAppointmentStatus(appointmentId: string, newStatus: string) {
    try {
      setUpdatingAppointmentId(appointmentId)
      await api.put(`/api/appointments/${appointmentId}`, { status: newStatus })
      alert('Agendamento atualizado!')
      fetchAppointmentsForDay(selectedDate)
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.message || 'Erro ao atualizar agendamento')
    } finally {
      setUpdatingAppointmentId(null)
    }
  }

  // Função que cancela um agendamento como administrador.
  async function cancelAppointment(appointmentId: string) {
    if (!window.confirm('Cancelar este agendamento?')) return
    try {
      setUpdatingAppointmentId(appointmentId)
      await api.patch(`/api/appointments/${appointmentId}/cancel`)
      alert('Agendamento cancelado!')
      fetchAppointmentsForDay(selectedDate)
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.message || 'Erro ao cancelar agendamento')
    } finally {
      setUpdatingAppointmentId(null)
    }
  }

  // Função que inicia edição de um dia de horário comercial.
  const handleEdit = (day: BusinessHour) => {
    setEditingDay(day.day_of_week)
    setTempData({ ...day })
  }

  // Função que cancela a edição de horários e restaura o estado original.
  const handleCancel = () => {
    setEditingDay(null)
    setTempData({})
  }

  // Função que salva as alterações de horário no backend.
  const handleSave = async () => {
    try {
      setLoading(true)
      await api.patch('/api/dashboard/business-hours', {
        day_of_week: tempData.day_of_week,
        open_time: tempData.open_time,
        close_time: tempData.close_time,
        is_open: !!tempData.is_open
      })
      alert('Horários atualizados com sucesso!')
      setEditingDay(null)
      fetchBusinessHours()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.message || 'Erro ao atualizar horários')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBusinessHours()
  }, [])

  useEffect(() => {
    if (selectedDate) {
      fetchAppointmentsForDay(selectedDate)
    }
  }, [selectedDate])

  return (
    <div style={{ padding: 20, maxWidth: 1200, margin: '0 auto', marginBottom: 40 }}>
      <h1>⏰ Administração — Horários & Agenda</h1>

      {/* Seção de Agendamentos do Dia */}
      <div style={{
        marginBottom: 40,
        padding: 20,
        backgroundColor: '#e3f2fd',
        borderRadius: 8,
        border: '1px solid #2196f3'
      }}>
        <h2 style={{ margin: '0 0 15px 0' }}>📅 Agendamentos do Dia</h2>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 10, fontWeight: 'bold' }}>
            Selecione a data:
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{
              padding: '8px 12px',
              border: '1px solid #2196f3',
              borderRadius: 4,
              fontSize: 16
            }}
          />
        </div>

        {appointments.length === 0 ? (
          <p style={{ color: '#666' }}>Nenhum agendamento para este dia.</p>
        ) : (
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            backgroundColor: 'white'
          }}>
            <thead>
              <tr style={{ backgroundColor: '#1976d2', color: 'white' }}>
                <th style={{ padding: 12, textAlign: 'left', borderBottom: '2px solid #ddd' }}>Cliente</th>
                <th style={{ padding: 12, textAlign: 'left', borderBottom: '2px solid #ddd' }}>Serviços</th>
                <th style={{ padding: 12, textAlign: 'center', borderBottom: '2px solid #ddd' }}>Horário</th>
                <th style={{ padding: 12, textAlign: 'center', borderBottom: '2px solid #ddd' }}>Valor</th>
                <th style={{ padding: 12, textAlign: 'center', borderBottom: '2px solid #ddd' }}>Status</th>
                <th style={{ padding: 12, textAlign: 'center', borderBottom: '2px solid #ddd' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => (
                <tr key={appt.id} style={{ borderBottom: '1px solid #ddd', backgroundColor: '#fafafa' }}>
                  <td style={{ padding: 12, textAlign: 'left' }}>
                    <strong>{appt.user_name ?? appt.client_name ?? appt.client_id}</strong>
                  </td>
                  <td style={{ padding: 12, textAlign: 'left', fontSize: 12 }}>
                    {appt.services?.map((s) => s.name).join(', ') || '—'}
                  </td>
                  <td style={{ padding: 12, textAlign: 'center' }}>
                    {appt.start_time}
                  </td>
                  <td style={{ padding: 12, textAlign: 'center' }}>
                    {appt.total_price ? `R$ ${appt.total_price.toFixed(2)}` : '—'}
                  </td>
                  <td style={{ padding: 12, textAlign: 'center' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 8px',
                      borderRadius: 4,
                      backgroundColor:
                        appt.status === 'scheduled' ? '#c8e6c9' :
                        appt.status === 'completed' ? '#bbdefb' :
                        appt.status === 'cancelled' ? '#ffcdd2' :
                        appt.status === 'blocked' ? '#ffe0b2' : '#e0e0e0',
                      color:
                        appt.status === 'scheduled' ? '#2e7d32' :
                        appt.status === 'completed' ? '#1565c0' :
                        appt.status === 'cancelled' ? '#c62828' :
                        appt.status === 'blocked' ? '#e65100' : '#424242',
                      fontSize: 11,
                      fontWeight: 'bold'
                    }}>
                      {appt.status === 'scheduled' && 'Agendado'}
                      {appt.status === 'completed' && 'Concluído'}
                      {appt.status === 'cancelled' && 'Cancelado'}
                      {appt.status === 'blocked' && 'Bloqueado'}
                    </span>
                  </td>
                  <td style={{ padding: 12, textAlign: 'center' }}>
                    {appt.status === 'scheduled' && (
                      <div style={{ display: 'flex', gap: 5, justifyContent: 'center' }}>
                        <button
                          onClick={() => updateAppointmentStatus(appt.id, 'completed')}
                          disabled={updatingAppointmentId === appt.id}
                          style={{
                            padding: '4px 10px',
                            fontSize: 11,
                            backgroundColor: '#4caf50',
                            color: 'white',
                            border: 'none',
                            borderRadius: 3,
                            cursor: 'pointer'
                          }}
                        >
                          ✓ Concluir
                        </button>
                        <button
                          onClick={() => cancelAppointment(appt.id)}
                          disabled={updatingAppointmentId === appt.id}
                          style={{
                            padding: '4px 10px',
                            fontSize: 11,
                            backgroundColor: '#f44336',
                            color: 'white',
                            border: 'none',
                            borderRadius: 3,
                            cursor: 'pointer'
                          }}
                        >
                          ✕ Cancelar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Seção de Horários de Funcionamento */}
      <div style={{
        marginBottom: 30,
        padding: 15,
        backgroundColor: '#e8f5e9',
        borderRadius: 8,
        border: '1px solid #4caf50'
      }}>
        <p style={{ margin: 0 }}>
          <strong>ℹ️ Dica:</strong> Configure os horários de funcionamento semanal abaixo.
        </p>
      </div>

      {businessHours.length === 0 ? (
        <p>Carregando horários...</p>
      ) : (
        <>
          <h3 style={{ marginTop: 20, marginBottom: 15 }}>Horários por Dia da Semana</h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: 15
          }}>
            {businessHours.map((day) => (
              <div
                key={day.day_of_week}
                style={{
                  padding: 20,
                  backgroundColor: editingDay === day.day_of_week ? '#fff3cd' : '#f5f5f5',
                  borderRadius: 8,
                  border: editingDay === day.day_of_week
                    ? '2px solid #ffc107'
                    : '1px solid #ddd',
                  transition: 'all 0.3s'
                }}
              >
                <h3 style={{ margin: '0 0 15px 0' }}>
                  {dayNames[day.day_of_week]}
                </h3>

                {editingDay === day.day_of_week ? (
                  // Modo edição
                  <div>
                    <div style={{ marginBottom: 15 }}>
                      <label style={{ display: 'block', marginBottom: 5 }}>
                        <input
                          type="checkbox"
                          checked={!!tempData.is_open}
                          onChange={(e) =>
                            setTempData({ ...tempData, is_open: e.target.checked })
                          }
                        />
                        {' '}Aberto
                      </label>
                    </div>

                    {tempData.is_open && (
                      <>
                        <div style={{ marginBottom: 15 }}>
                          <label style={{ display: 'block', marginBottom: 5 }}>
                            <strong>Abre às:</strong>
                          </label>
                          <input
                            type="time"
                            value={tempData.open_time || ''}
                            onChange={(e) =>
                              setTempData({ ...tempData, open_time: e.target.value })
                            }
                            style={{
                              padding: '8px',
                              border: '1px solid #ccc',
                              borderRadius: 4,
                              width: '100%'
                            }}
                          />
                        </div>

                        <div style={{ marginBottom: 15 }}>
                          <label style={{ display: 'block', marginBottom: 5 }}>
                            <strong>Fecha às:</strong>
                          </label>
                          <input
                            type="time"
                            value={tempData.close_time || ''}
                            onChange={(e) =>
                              setTempData({ ...tempData, close_time: e.target.value })
                            }
                            style={{
                              padding: '8px',
                              border: '1px solid #ccc',
                              borderRadius: 4,
                              width: '100%'
                            }}
                          />
                        </div>
                      </>
                    )}

                    <div style={{ display: 'flex', gap: 10 }}>
                      <button
                        onClick={handleSave}
                        disabled={loading}
                        style={{
                          flex: 1,
                          padding: '10px',
                          backgroundColor: '#4caf50',
                          color: 'white',
                          border: 'none',
                          borderRadius: 4,
                          cursor: loading ? 'not-allowed' : 'pointer',
                          opacity: loading ? 0.6 : 1
                        }}
                      >
                        {loading ? 'Salvando...' : 'Salvar'}
                      </button>
                      <button
                        onClick={handleCancel}
                        disabled={loading}
                        style={{
                          flex: 1,
                          padding: '10px',
                          backgroundColor: '#9e9e9e',
                          color: 'white',
                          border: 'none',
                          borderRadius: 4,
                          cursor: 'pointer'
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  // Modo visualização
                  <div>
                    <p style={{ margin: '0 0 10px 0' }}>
                      <strong>Status:</strong>{' '}
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 8px',
                        borderRadius: 4,
                        backgroundColor: day.is_open ? '#d4edda' : '#f8d7da',
                        color: day.is_open ? '#155724' : '#721c24',
                        fontSize: 12
                      }}>
                        {day.is_open ? 'ABERTO' : 'FECHADO'}
                      </span>
                    </p>

                    {day.is_open && (
                      <>
                        <p style={{ margin: '10px 0 5px 0' }}>
                          <strong>Horário:</strong> {day.open_time} - {day.close_time}
                        </p>
                      </>
                    )}

                    <button
                      onClick={() => handleEdit(day)}
                      style={{
                        width: '100%',
                        padding: '8px',
                        marginTop: 10,
                        backgroundColor: '#2196f3',
                        color: 'white',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer'
                      }}
                    >
                      ✏️ Editar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
