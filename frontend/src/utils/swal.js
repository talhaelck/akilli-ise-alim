import Swal from 'sweetalert2'

const swalDefaults = {
  customClass: { popup: 'swal-dark' },
  background: '#1e293b',
  color: '#f1f5f9',
  confirmButtonColor: '#2563eb',
}

export function showSuccess(title, html) {
  return Swal.fire({
    ...swalDefaults,
    icon: 'success',
    title,
    html,
    confirmButtonText: 'Tamam',
  })
}

export function showWarning(title, html) {
  return Swal.fire({
    ...swalDefaults,
    icon: 'warning',
    title,
    html,
    confirmButtonText: 'Tamam',
    confirmButtonColor: '#f59e0b',
  })
}

export function showError(title, text) {
  return Swal.fire({
    ...swalDefaults,
    icon: 'error',
    title,
    text,
    confirmButtonText: 'Tamam',
    confirmButtonColor: '#dc3545',
  })
}

export function showConfirm(title, text) {
  return Swal.fire({
    ...swalDefaults,
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: 'Evet, sil',
    cancelButtonText: 'İptal',
    confirmButtonColor: '#dc3545',
  })
}

export function showInfo(title, html) {
  return Swal.fire({
    ...swalDefaults,
    icon: 'info',
    title,
    html,
    width: 560,
    confirmButtonText: 'Kapat',
  })
}
