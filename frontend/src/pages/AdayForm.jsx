import { useState } from 'react'
import api from '../api/client'
import ZorunluLabel from '../components/ZorunluLabel'
import { showError, showSuccess, showWarning } from '../utils/swal'

const BOS_FORM = {
  ad_soyad: '',
  email: '',
  telefon: '',
  deneyim: '',
  egitim: '',
  skill: '',
  test_skoru: '',
}

function aciklamaHtml(aciklama, sonucKodu) {
  if (!aciklama) return ''
  let html = `<p class="mb-2">${aciklama.ozet}</p>`
  const liste =
    sonucKodu === 1 ? aciklama.olumlu_faktorler : aciklama.olumsuz_faktorler
  if (liste && liste.length > 0) {
    const baslik = sonucKodu === 1 ? 'Güçlü yönler:' : 'Neden uygun değil?'
    html += `<p class="fw-bold mb-1">${baslik}</p><ul class="text-start mb-0">`
    liste.forEach((madde) => {
      html += `<li>${madde}</li>`
    })
    html += '</ul>'
  }
  return html
}

function AdayForm() {
  const [formData, setFormData] = useState(BOS_FORM)
  const [yukleniyor, setYukleniyor] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (yukleniyor) return

    setYukleniyor(true)
    try {
      const response = await api.post('/api/tahmin', formData)
      const data = response.data
      setFormData(BOS_FORM)

      const uygun = data.sonuc_kodu === 1
      const html = `<p>${data.mesaj}</p>${aciklamaHtml(data.aciklama, data.sonuc_kodu)}`
      if (uygun) {
        await showSuccess('Değerlendirme tamamlandı', html)
      } else {
        await showWarning('Sonuç: Uygun değil', html)
      }
    } catch (error) {
      const mesaj =
        error.response?.data?.mesaj ||
        'Sunucuya bağlanırken bir hata oluştu. Flask çalışıyor mu?'
      await showError('Hata', mesaj)
    } finally {
      setYukleniyor(false)
    }
  }

  return (
    <>
      <header className="page-header">
        <h1>Aday Değerlendirme</h1>
        <p>
          Bilgileri doldurun; sistem uygunluk skorunu hesaplayıp kayıt altına alır.
        </p>
      </header>

      <div className="form-card-wrap">
        <div className="glass-card form-card">
          <h2 className="section-title">Başvuru formu</h2>
          <p className="section-subtitle">
            <span className="required-star">*</span> ile işaretli alanlar zorunludur.
          </p>

          <form onSubmit={handleSubmit}>
            <p className="form-group-label">Kişisel bilgiler</p>
            <div className="row g-2 mb-2">
              <div className="col-md-4">
                <ZorunluLabel>Ad Soyad</ZorunluLabel>
                <input
                  type="text"
                  className="form-control form-control-dark"
                  name="ad_soyad"
                  value={formData.ad_soyad}
                  required
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label text-muted-custom">E-posta (isteğe bağlı)</label>
                <input
                  type="email"
                  className="form-control form-control-dark"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label text-muted-custom">Telefon (isteğe bağlı)</label>
                <input
                  type="text"
                  className="form-control form-control-dark"
                  name="telefon"
                  value={formData.telefon}
                  onChange={handleChange}
                />
              </div>
            </div>

            <hr className="form-divider" />

            <p className="form-group-label">Değerlendirme kriterleri</p>
            <div className="row g-2 mb-3">
              <div className="col-6 col-md-3">
                <ZorunluLabel>Deneyim (yıl)</ZorunluLabel>
                <input
                  type="number"
                  className="form-control form-control-dark"
                  name="deneyim"
                  min="0"
                  max="20"
                  value={formData.deneyim}
                  required
                  onChange={handleChange}
                />
              </div>
              <div className="col-6 col-md-3">
                <ZorunluLabel>Eğitim</ZorunluLabel>
                <select
                  className="form-select form-control-dark"
                  name="egitim"
                  value={formData.egitim}
                  required
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    Seçin
                  </option>
                  <option value="1">Lisans</option>
                  <option value="2">Y. Lisans</option>
                  <option value="3">Doktora</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <ZorunluLabel>Yetenek (0-10)</ZorunluLabel>
                <input
                  type="number"
                  className="form-control form-control-dark"
                  name="skill"
                  min="0"
                  max="10"
                  value={formData.skill}
                  required
                  onChange={handleChange}
                />
              </div>
              <div className="col-6 col-md-3">
                <ZorunluLabel>Test (0-100)</ZorunluLabel>
                <input
                  type="number"
                  className="form-control form-control-dark"
                  name="test_skoru"
                  min="0"
                  max="100"
                  value={formData.test_skoru}
                  required
                  onChange={handleChange}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-success-glow w-100 py-2 d-flex align-items-center justify-content-center gap-2"
              disabled={yukleniyor}
            >
              {yukleniyor && (
                <span className="spinner-border spinner-border-sm" aria-hidden="true" />
              )}
              {yukleniyor ? 'Gönderiliyor...' : 'Değerlendir ve kaydet'}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}

export default AdayForm
