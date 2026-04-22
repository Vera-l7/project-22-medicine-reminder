import { useState, useEffect } from 'react'
import './App.css'

interface Medicine {
  id: string
  name: string
  dosage: string
  frequency: 'daily' | 'weekly' | 'monthly' | 'as-needed'
  times: string[]
  startDate: string
  endDate?: string
  notes: string
  color: string
  reminderEnabled: boolean
}

interface ReminderLog {
  id: string
  medicineId: string
  medicineName: string
  time: string
  taken: boolean
  takenAt?: string
}

const colors = [
  { bg: 'rgba(59, 130, 246, 0.2)', border: '#3b82f6', text: '#3b82f6' },
  { bg: 'rgba(16, 185, 129, 0.2)', border: '#10b981', text: '#10b981' },
  { bg: 'rgba(245, 158, 11, 0.2)', border: '#f59e0b', text: '#f59e0b' },
  { bg: 'rgba(239, 68, 68, 0.2)', border: '#ef4444', text: '#ef4444' },
  { bg: 'rgba(139, 92, 246, 0.2)', border: '#8b5cf6', text: '#8b5cf6' },
  { bg: 'rgba(236, 72, 153, 0.2)', border: '#ec4899', text: '#ec4899' },
]

const frequencyLabels: Record<string, string> = {
  daily: '每日',
  weekly: '每周',
  monthly: '每月',
  'as-needed': '按需'
}

const defaultMedicines: Medicine[] = [
  {
    id: '1',
    name: '维生素C',
    dosage: '100mg',
    frequency: 'daily',
    times: ['08:00', '20:00'],
    startDate: '2026-01-01',
    notes: '饭后服用',
    color: '0',
    reminderEnabled: true
  },
  {
    id: '2',
    name: '钙片',
    dosage: '600mg',
    frequency: 'daily',
    times: ['21:00'],
    startDate: '2026-01-01',
    notes: '睡前服用',
    color: '1',
    reminderEnabled: true
  }
]

function App() {
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [logs, setLogs] = useState<ReminderLog[]>([])
  const [showForm, setShowForm] = useState(false)
  const [showLogModal, setShowLogModal] = useState(false)
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [formData, setFormData] = useState({
    name: '',
    dosage: '',
    frequency: 'daily' as const,
    times: ['08:00'],
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    notes: '',
    color: '0',
    reminderEnabled: true
  })

  useEffect(() => {
    const savedMedicines = localStorage.getItem('medicines')
    const savedLogs = localStorage.getItem('medicineLogs')
    if (savedMedicines) {
      setMedicines(JSON.parse(savedMedicines))
    } else {
      setMedicines(defaultMedicines)
    }
    if (savedLogs) {
      setLogs(JSON.parse(savedLogs))
    }

    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    localStorage.setItem('medicines', JSON.stringify(medicines))
  }, [medicines])

  useEffect(() => {
    localStorage.setItem('medicineLogs', JSON.stringify(logs))
  }, [logs])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newMedicine: Medicine = {
      id: Date.now().toString(),
      name: formData.name,
      dosage: formData.dosage,
      frequency: formData.frequency,
      times: formData.times.filter(t => t),
      startDate: formData.startDate,
      endDate: formData.endDate || undefined,
      notes: formData.notes,
      color: formData.color,
      reminderEnabled: formData.reminderEnabled
    }
    setMedicines([...medicines, newMedicine])
    setFormData({
      name: '',
      dosage: '',
      frequency: 'daily',
      times: ['08:00'],
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      notes: '',
      color: '0',
      reminderEnabled: true
    })
    setShowForm(false)
  }

  const deleteMedicine = (id: string) => {
    setMedicines(medicines.filter(m => m.id !== id))
    setLogs(logs.filter(l => l.medicineId !== id))
  }

  const addTimeSlot = () => {
    setFormData({ ...formData, times: [...formData.times, '08:00'] })
  }

  const removeTimeSlot = (index: number) => {
    setFormData({ ...formData, times: formData.times.filter((_, i) => i !== index) })
  }

  const updateTimeSlot = (index: number, value: string) => {
    const newTimes = [...formData.times]
    newTimes[index] = value
    setFormData({ ...formData, times: newTimes })
  }

  const markAsTaken = (medicine: Medicine, time: string) => {
    const today = new Date().toISOString().split('T')[0]
    const existingLog = logs.find(l => 
      l.medicineId === medicine.id && 
      l.time.startsWith(today) &&
      l.time.includes(time)
    )

    if (existingLog) {
      setLogs(logs.map(l => 
        l.id === existingLog.id 
          ? { ...l, taken: !l.taken, takenAt: !l.taken ? new Date().toISOString() : undefined }
          : l
      ))
    } else {
      const newLog: ReminderLog = {
        id: Date.now().toString(),
        medicineId: medicine.id,
        medicineName: medicine.name,
        time: `${today} ${time}`,
        taken: true,
        takenAt: new Date().toISOString()
      }
      setLogs([...logs, newLog])
    }
  }

  const isTakenToday = (medicineId: string, time: string) => {
    const today = new Date().toISOString().split('T')[0]
    return logs.some(l => 
      l.medicineId === medicineId && 
      l.time.startsWith(today) &&
      l.time.includes(time) &&
      l.taken
    )
  }

  const getTodayMedicines = () => {
    const today = new Date().toISOString().split('T')[0]
    return medicines.filter(m => {
      if (m.endDate && m.endDate < today) return false
      if (m.startDate > today) return false
      if (m.frequency === 'daily') return true
      if (m.frequency === 'weekly') {
        const dayOfWeek = new Date().getDay()
        return dayOfWeek === 1
      }
      if (m.frequency === 'monthly') {
        const dayOfMonth = new Date().getDate()
        return dayOfMonth === 1
      }
      return true
    })
  }

  const getMedicineLogs = (medicineId: string) => {
    return logs
      .filter(l => l.medicineId === medicineId)
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
  }

  const getAdherenceRate = (medicine: Medicine) => {
    const medicineLogs = logs.filter(l => l.medicineId === medicine.id)
    if (medicineLogs.length === 0) return 100
    const taken = medicineLogs.filter(l => l.taken).length
    return Math.round((taken / medicineLogs.length) * 100)
  }

  const todayMedicines = getTodayMedicines()
  const currentHour = currentTime.getHours()
  const currentMinute = currentTime.getMinutes()
  const currentTimeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`

  return (
    <div className="app">
      <header className="header">
        <h1>💊 药物提醒助手</h1>
        <p className="subtitle">按时服药，健康生活</p>
        <div className="current-time">{currentTime.toLocaleString('zh-CN')}</div>
      </header>

      <div className="stats-bar">
        <div className="stat-card">
          <span className="stat-value">{medicines.length}</span>
          <span className="stat-label">药物总数</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{todayMedicines.length}</span>
          <span className="stat-label">今日需服</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">
            {logs.filter(l => l.taken && l.time.startsWith(new Date().toISOString().split('T')[0])).length}
          </span>
          <span className="stat-label">今日已服</span>
        </div>
      </div>

      <div className="action-bar">
        <button className="add-btn" onClick={() => setShowForm(true)}>
          + 添加药物
        </button>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>添加药物</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>药物名称</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    required
                    placeholder="例如：维生素C"
                  />
                </div>
                <div className="form-group">
                  <label>剂量</label>
                  <input
                    type="text"
                    value={formData.dosage}
                    onChange={e => setFormData({...formData, dosage: e.target.value})}
                    required
                    placeholder="例如：100mg"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>服用频率</label>
                  <select
                    value={formData.frequency}
                    onChange={e => setFormData({...formData, frequency: e.target.value as any})}
                  >
                    <option value="daily">每日</option>
                    <option value="weekly">每周</option>
                    <option value="monthly">每月</option>
                    <option value="as-needed">按需</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>标签颜色</label>
                  <div className="color-picker">
                    {colors.map((c, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`color-option ${formData.color === String(i) ? 'active' : ''}`}
                        style={{ background: c.bg, borderColor: c.border }}
                        onClick={() => setFormData({...formData, color: String(i)})}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label>服用时间</label>
                {formData.times.map((time, index) => (
                  <div key={index} className="time-slot">
                    <input
                      type="time"
                      value={time}
                      onChange={e => updateTimeSlot(index, e.target.value)}
                      required
                    />
                    {formData.times.length > 1 && (
                      <button type="button" className="remove-time-btn" onClick={() => removeTimeSlot(index)}>
                        删除
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" className="add-time-btn" onClick={addTimeSlot}>
                  + 添加时间
                </button>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>开始日期</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={e => setFormData({...formData, startDate: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>结束日期（可选）</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={e => setFormData({...formData, endDate: e.target.value})}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>备注</label>
                <textarea
                  value={formData.notes}
                  onChange={e => setFormData({...formData, notes: e.target.value})}
                  rows={2}
                  placeholder="服用注意事项..."
                />
              </div>
              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.reminderEnabled}
                    onChange={e => setFormData({...formData, reminderEnabled: e.target.checked})}
                  />
                  启用提醒
                </label>
              </div>
              <div className="form-actions">
                <button type="submit" className="submit-btn">添加</button>
                <button type="button" className="cancel-btn" onClick={() => setShowForm(false)}>取消</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showLogModal && selectedMedicine && (
        <div className="modal-overlay" onClick={() => setShowLogModal(false)}>
          <div className="modal log-modal" onClick={e => e.stopPropagation()}>
            <h2>{selectedMedicine.name} - 服用记录</h2>
            <div className="adherence-rate">
              <span className="rate-label">依从率</span>
              <span className="rate-value" style={{ color: colors[parseInt(selectedMedicine.color)].text }}>
                {getAdherenceRate(selectedMedicine)}%
              </span>
            </div>
            <div className="logs-list">
              {getMedicineLogs(selectedMedicine.id).length === 0 ? (
                <p className="empty-logs">暂无记录</p>
              ) : (
                getMedicineLogs(selectedMedicine.id).map(log => (
                  <div key={log.id} className={`log-item ${log.taken ? 'taken' : 'missed'}`}>
                    <span className="log-date">{new Date(log.time).toLocaleString('zh-CN')}</span>
                    <span className="log-status">{log.taken ? '✓ 已服用' : '✗ 未服用'}</span>
                  </div>
                ))
              )}
            </div>
            <div className="form-actions">
              <button type="button" className="cancel-btn" onClick={() => setShowLogModal(false)}>关闭</button>
            </div>
          </div>
        </div>
      )}

      <div className="section">
        <h3>今日提醒</h3>
        <div className="today-list">
          {todayMedicines.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">💊</div>
              <p>今日无需服药</p>
            </div>
          ) : (
            todayMedicines.map(medicine => {
              const color = colors[parseInt(medicine.color)]
              return (
                <div key={medicine.id} className="medicine-card" style={{ borderColor: color.border }}>
                  <div className="medicine-header">
                    <div className="medicine-color" style={{ background: color.bg }} />
                    <div className="medicine-info">
                      <h4>{medicine.name}</h4>
                      <span className="dosage">{medicine.dosage}</span>
                    </div>
                    <button 
                      className="view-logs-btn"
                      onClick={() => {
                        setSelectedMedicine(medicine)
                        setShowLogModal(true)
                      }}
                    >
                      记录
                    </button>
                  </div>
                  <div className="time-list">
                    {medicine.times.map((time, idx) => {
                      const taken = isTakenToday(medicine.id, time)
                      const isCurrent = time === currentTimeStr
                      return (
                        <button
                          key={idx}
                          className={`time-pill ${taken ? 'taken' : ''} ${isCurrent ? 'current' : ''}`}
                          style={taken ? { background: color.bg, color: color.text } : {}}
                          onClick={() => markAsTaken(medicine, time)}
                        >
                          {taken ? '✓ ' : ''}{time}
                        </button>
                      )
                    })}
                  </div>
                  {medicine.notes && <p className="medicine-notes">{medicine.notes}</p>}
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="section">
        <h3>所有药物</h3>
        <div className="medicines-grid">
          {medicines.map(medicine => {
            const color = colors[parseInt(medicine.color)]
            const adherence = getAdherenceRate(medicine)
            return (
              <div key={medicine.id} className="medicine-item" style={{ borderColor: color.border }}>
                <div className="medicine-color-bar" style={{ background: color.bg }} />
                <div className="medicine-content">
                  <div className="medicine-main">
                    <h4>{medicine.name}</h4>
                    <span className="dosage">{medicine.dosage}</span>
                  </div>
                  <div className="medicine-meta">
                    <span className="frequency">{frequencyLabels[medicine.frequency]}</span>
                    <span className="times">{medicine.times.join(', ')}</span>
                  </div>
                  <div className="medicine-footer">
                    <span className="adherence" style={{ color: color.text }}>
                      依从率 {adherence}%
                    </span>
                    <button 
                      className="delete-btn"
                      onClick={() => deleteMedicine(medicine.id)}
                    >
                      删除
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <footer className="footer">
        <p>药物提醒助手 v1.0 | 按时服药，健康生活</p>
      </footer>
    </div>
  )
}

export default App
