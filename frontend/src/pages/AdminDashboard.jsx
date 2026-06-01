import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../api/client'
import { showConfirm, showError, showInfo, showSuccess } from '../utils/swal'
import { adayFiltrele, BOS_FILTRE, filtreAktifMi } from '../utils/adayFiltre'

const BOS_ADAY = {
  ad_soyad: '',
  email: '',
  telefon: '',
  deneyim: '',
  egitim: '',
  skill: '',
  test_skoru: '',
}

const EGITIM_LABEL = { 1: 'Lisans', 2: 'Yüksek Lisans', 3: 'Doktora' }

const EGITIM_SECENEKLER = [
  { value: 1, label: 'Lisans' },
  { value: 2, label: 'Yüksek Lisans' },
  { value: 3, label: 'Doktora' },
]

function aciklamaHtml(aciklama, etiket) {
  if (!aciklama) return ''
  let html = `<p>${aciklama.ozet}</p>`
  const liste = etiket === 1 ? aciklama.olumlu_faktorler : aciklama.olumsuz_faktorler
  if (liste?.length) {
    const baslik = etiket === 1 ? 'Güçlü yönler:' : 'Neden uygun değil?'
    html += `<p class="fw-bold">${baslik}</p><ul class="text-start">`
    liste.forEach((m) => {
      html += `<li>${m}</li>`
    })
    html += '</ul>'
  }
  return html
}

function AdminDashboard() {
  const [adaylar, setAdaylar] = useState([])
  const [filtre, setFiltre] = useState(BOS_FILTRE)
  const [yukleniyor, setYukleniyor] = useState(true)
  const [modalAcik, setModalAcik] = useState(false)
  const [duzenleId, setDuzenleId] = useState(null)
  const [form, setForm] = useState(BOS_ADAY)
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const [filtreAcik, setFiltreAcik] = useState(false)

  const listeyiYukle = useCallback(async () => {
    setYukleniyor(true)
    try {
      const res = await api.get('/api/adaylar')
      setAdaylar(res.data.adaylar || [])
    } catch {
      await showError('Hata', 'Adaylar yüklenemedi.')
    } finally {
      setYukleniyor(false)
    }
  }, [])

  useEffect(() => {
    listeyiYukle()
  }, [listeyiYukle])

  const filtrelenmisAdaylar = useMemo(
    () => adaylar.filter((a) => adayFiltrele(a, filtre)),
    [adaylar, filtre]
  )

  const istatistikler = useMemo(() => {
    const uygun = adaylar.filter((a) => a.etiket === 1).length
    const uygunDegil = adaylar.filter((a) => a.etiket === 0).length
    const ortTest =
      adaylar.length > 0
        ? Math.round(
            adaylar.reduce((s, a) => s + a.test_skoru, 0) / adaylar.length
          )
        : 0
    return { toplam: adaylar.length, uygun, uygunDegil, ortTest }
  }, [adaylar])

  const filtreSifirla = () => setFiltre(BOS_FILTRE)

  const toggleEgitim = (deger) => {
    setFiltre((f) => ({
      ...f,
      egitim: f.egitim.includes(deger)
        ? f.egitim.filter((x) => x !== deger)
        : [...f.egitim, deger],
    }))
  }

  const setFiltreAlan = (alan, deger) => {
    setFiltre((f) => ({ ...f, [alan]: deger }))
  }

  const modalAc = (aday = null) => {
    if (aday) {
      setDuzenleId(aday.id)
      setForm({
        ad_soyad: aday.ad_soyad || '',
        email: aday.email || '',
        telefon: aday.telefon || '',
        deneyim: String(aday.deneyim),
        egitim: String(aday.egitim),
        skill: String(aday.skill),
        test_skoru: String(aday.test_skoru),
      })
    } else {
      setDuzenleId(null)
      setForm(BOS_ADAY)
    }
    setModalAcik(true)
  }

  const modalKapat = () => {
    setModalAcik(false)
    setDuzenleId(null)
    setForm(BOS_ADAY)
  }

  const handleKaydet = async (e) => {
    e.preventDefault()
    if (kaydediliyor) return
    setKaydediliyor(true)
    try {
      if (duzenleId) {
        await api.put(`/api/adaylar/${duzenleId}`, form)
      } else {
        await api.post('/api/adaylar', form)
      }
      modalKapat()
      listeyiYukle()
      await showSuccess(duzenleId ? 'Güncellendi' : 'Eklendi', '')
    } catch (error) {
      await showError('Hata', error.response?.data?.mesaj || 'İşlem başarısız.')
    } finally {
      setKaydediliyor(false)
    }
  }

  const handleSil = async (id, ad) => {
    const onay = await showConfirm('Silmek istediğinize emin misiniz?', ad)
    if (!onay.isConfirmed) return
    try {
      await api.delete(`/api/adaylar/${id}`)
      listeyiYukle()
      await showSuccess('Silindi', '')
    } catch (error) {
      await showError('Hata', error.response?.data?.mesaj || 'Silinemedi.')
    }
  }

  const handleAciklama = async (id) => {
    try {
      const res = await api.get(`/api/adaylar/${id}/aciklama`)
      const { aciklama, etiket } = res.data
      await showInfo(
        etiket === 1 ? 'Uygun — Model Açıklaması' : 'Uygun Değil — Model Açıklaması',
        aciklamaHtml(aciklama, etiket)
      )
    } catch {
      await showError('Hata', 'Açıklama alınamadı.')
    }
  }

  return (
    <div className="dashboard-wrap">
      <div className="dashboard-header d-flex flex-wrap justify-content-between align-items-start mb-3 gap-3">
        <div>
          <p className="section-eyebrow mb-0">İK yönetimi</p>
          <h2>Geçmiş adaylar</h2>
          <p className="text-muted-custom mb-0">
            Kayıtlı adayları görüntüleyin, filtreleyin ve yönetin.
          </p>
        </div>
        <button type="button" className="btn btn-brand" onClick={() => modalAc()}>
          + Yeni Aday
        </button>
      </div>

      <div className="stat-cards">
        <div className="glass-card stat-card cyan">
          <div className="stat-label">Toplam Aday</div>
          <div className="stat-value">{istatistikler.toplam}</div>
        </div>
        <div className="glass-card stat-card green">
          <div className="stat-label">Uygun</div>
          <div className="stat-value">{istatistikler.uygun}</div>
        </div>
        <div className="glass-card stat-card red">
          <div className="stat-label">Uygun Değil</div>
          <div className="stat-value">{istatistikler.uygunDegil}</div>
        </div>
        <div className="glass-card stat-card gold">
          <div className="stat-label">Ort. Test Skoru</div>
          <div className="stat-value">{istatistikler.ortTest}</div>
        </div>
      </div>

      <div className="glass-card filter-panel">
        <button
          type="button"
          className="filter-toggle-btn"
          onClick={() => setFiltreAcik((a) => !a)}
          aria-expanded={filtreAcik}
          aria-controls="filter-panel-body"
        >
          <span className="filter-toggle-label">
            Filtreler
            {filtreAktifMi(filtre) && (
              <span className="filter-badge">Aktif</span>
            )}
          </span>
          <span className="filter-toggle-meta">
            {filtrelenmisAdaylar.length} / {adaylar.length} aday
          </span>
          <span className={`filter-chevron ${filtreAcik ? 'open' : ''}`} aria-hidden="true">
            ▼
          </span>
        </button>

        {filtreAcik && (
          <div id="filter-panel-body" className="filter-panel-body">
            <p className="filter-panel-hint">Tüm seçimler birlikte uygulanır (VE).</p>

        <div className="filter-row">
          <div className="filter-group">
            <label>Karar</label>
            <div className="filter-karar-btns">
              {[
                { v: 'all', t: 'Tümü' },
                { v: '1', t: 'Uygun' },
                { v: '0', t: 'Uygun değil' },
              ].map(({ v, t }) => (
                <button
                  key={v}
                  type="button"
                  className={`btn-filter ${filtre.karar === v ? 'active' : ''}`}
                  onClick={() => setFiltreAlan('karar', v)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label>Eğitim (çoklu seçim)</label>
            <div className="filter-checkboxes">
              {EGITIM_SECENEKLER.map(({ value, label }) => (
                <label key={value} className="filter-checkbox-label">
                  <input
                    type="checkbox"
                    checked={filtre.egitim.includes(value)}
                    onChange={() => toggleEgitim(value)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-row mt-2">
          <div className="filter-group">
            <label>Deneyim (yıl)</label>
            <div className="filter-range">
              <input
                type="number"
                className="form-control form-control-dark"
                placeholder="Min"
                min="0"
                max="20"
                value={filtre.deneyimMin}
                onChange={(e) => setFiltreAlan('deneyimMin', e.target.value)}
              />
              <span>–</span>
              <input
                type="number"
                className="form-control form-control-dark"
                placeholder="Max"
                min="0"
                max="20"
                value={filtre.deneyimMax}
                onChange={(e) => setFiltreAlan('deneyimMax', e.target.value)}
              />
            </div>
          </div>

          <div className="filter-group">
            <label>Skill (0-10)</label>
            <div className="filter-range">
              <input
                type="number"
                className="form-control form-control-dark"
                placeholder="Min"
                min="0"
                max="10"
                value={filtre.skillMin}
                onChange={(e) => setFiltreAlan('skillMin', e.target.value)}
              />
              <span>–</span>
              <input
                type="number"
                className="form-control form-control-dark"
                placeholder="Max"
                min="0"
                max="10"
                value={filtre.skillMax}
                onChange={(e) => setFiltreAlan('skillMax', e.target.value)}
              />
            </div>
          </div>

          <div className="filter-group">
            <label>Test skoru (0-100)</label>
            <div className="filter-range">
              <input
                type="number"
                className="form-control form-control-dark"
                placeholder="Min"
                min="0"
                max="100"
                value={filtre.testMin}
                onChange={(e) => setFiltreAlan('testMin', e.target.value)}
              />
              <span>–</span>
              <input
                type="number"
                className="form-control form-control-dark"
                placeholder="Max"
                min="0"
                max="100"
                value={filtre.testMax}
                onChange={(e) => setFiltreAlan('testMax', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="filter-footer">
          {filtreAktifMi(filtre) && (
            <button type="button" className="btn-filter-reset" onClick={filtreSifirla}>
              Filtreleri temizle
            </button>
          )}
        </div>
          </div>
        )}
      </div>

      {yukleniyor ? (
        <div className="page-loading">
          <div className="spinner-border text-accent" role="status" />
        </div>
      ) : (
        <div className="table-glass glass-card">
          {filtreAktifMi(filtre) && (
            <div className="table-result-hint">
              Aktif filtreler uygulanıyor — örneğin seçili eğitimler ve girilen min/max
              aralıkları birlikte (VE) değerlendirilir.
            </div>
          )}
          <div className="table-responsive">
            <table className="table table-striped table-hover mb-0 align-middle">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Ad Soyad</th>
                  <th>E-posta</th>
                  <th>Telefon</th>
                  <th>Deneyim</th>
                  <th>Eğitim</th>
                  <th>Skill</th>
                  <th>Test</th>
                  <th className="th-karar">Karar</th>
                  <th>Kayıt</th>
                  <th className="th-actions">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {filtrelenmisAdaylar.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="text-center text-muted-custom py-5">
                      {adaylar.length === 0
                        ? 'Henüz kayıt yok.'
                        : 'Filtrelere uygun aday bulunamadı.'}
                    </td>
                  </tr>
                ) : (
                  filtrelenmisAdaylar.map((a) => (
                    <tr key={a.id}>
                      <td>{a.id}</td>
                      <td className="fw-semibold">{a.ad_soyad}</td>
                      <td>{a.email || '—'}</td>
                      <td>{a.telefon || '—'}</td>
                      <td>{a.deneyim}</td>
                      <td>{EGITIM_LABEL[a.egitim] || a.egitim}</td>
                      <td>{a.skill}</td>
                      <td>{a.test_skoru}</td>
                      <td className="td-karar">
                        <span
                          className={
                            a.etiket === 1 ? 'badge-uygun' : 'badge-uygun-degil'
                          }
                        >
                          {a.etiket === 1 ? 'Uygun' : 'Uygun değil'}
                        </span>
                      </td>
                      <td className="small text-muted-custom">{a.kayit_tarihi}</td>
                      <td className="td-actions">
                        <div className="action-group">
                          <button
                            type="button"
                            className="btn btn-brand-outline btn-action"
                            onClick={() => handleAciklama(a.id)}
                          >
                            Açıklama
                          </button>
                          <button
                            type="button"
                            className="btn btn-brand-outline btn-action"
                            onClick={() => modalAc(a)}
                          >
                            Düzenle
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-action-danger"
                            onClick={() => handleSil(a.id, a.ad_soyad)}
                          >
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalAcik && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content glass-card">
              <div className="modal-header">
                <h5 className="modal-title">
                  {duzenleId ? 'Aday Düzenle' : 'Yeni Aday Ekle'}
                </h5>
                <button type="button" className="btn-close" onClick={modalKapat} />
              </div>
              <form onSubmit={handleKaydet}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Ad Soyad</label>
                      <input
                        className="form-control form-control-dark"
                        value={form.ad_soyad}
                        onChange={(e) => setForm({ ...form, ad_soyad: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">E-posta</label>
                      <input
                        type="email"
                        className="form-control form-control-dark"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Telefon</label>
                      <input
                        className="form-control form-control-dark"
                        value={form.telefon}
                        onChange={(e) => setForm({ ...form, telefon: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Deneyim (0-20)</label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        className="form-control form-control-dark"
                        value={form.deneyim}
                        onChange={(e) => setForm({ ...form, deneyim: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Eğitim</label>
                      <select
                        className="form-select form-control-dark"
                        value={form.egitim}
                        onChange={(e) => setForm({ ...form, egitim: e.target.value })}
                        required
                      >
                        <option value="" disabled>
                          Seçiniz
                        </option>
                        <option value="1">Lisans</option>
                        <option value="2">Yüksek Lisans</option>
                        <option value="3">Doktora</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Skill (0-10)</label>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        className="form-control form-control-dark"
                        value={form.skill}
                        onChange={(e) => setForm({ ...form, skill: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Test Skoru (0-100)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        className="form-control form-control-dark"
                        value={form.test_skoru}
                        onChange={(e) =>
                          setForm({ ...form, test_skoru: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                  <p className="text-muted-custom small mt-3 mb-0">
                    ML alanları kaydedildiğinde etiket otomatik yeniden hesaplanır.
                  </p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={modalKapat}
                  >
                    İptal
                  </button>
                  <button type="submit" className="btn btn-brand" disabled={kaydediliyor}>
                    {kaydediliyor ? 'Kaydediliyor...' : 'Kaydet'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminDashboard
