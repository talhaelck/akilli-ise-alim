const BOS_FILTRE = {
  karar: 'all',
  egitim: [],
  deneyimMin: '',
  deneyimMax: '',
  skillMin: '',
  skillMax: '',
  testMin: '',
  testMax: '',
}

function aralikUygun(deger, min, max) {
  if (min !== '' && min != null && deger < Number(min)) return false
  if (max !== '' && max != null && deger > Number(max)) return false
  return true
}

export function adayFiltrele(aday, filtre) {
  if (filtre.karar !== 'all' && aday.etiket !== Number(filtre.karar)) {
    return false
  }

  if (filtre.egitim.length > 0 && !filtre.egitim.includes(aday.egitim)) {
    return false
  }

  if (!aralikUygun(aday.deneyim, filtre.deneyimMin, filtre.deneyimMax)) {
    return false
  }
  if (!aralikUygun(aday.skill, filtre.skillMin, filtre.skillMax)) {
    return false
  }
  if (!aralikUygun(aday.test_skoru, filtre.testMin, filtre.testMax)) {
    return false
  }

  return true
}

export function filtreAktifMi(filtre) {
  return (
    filtre.karar !== 'all' ||
    filtre.egitim.length > 0 ||
    filtre.deneyimMin !== '' ||
    filtre.deneyimMax !== '' ||
    filtre.skillMin !== '' ||
    filtre.skillMax !== '' ||
    filtre.testMin !== '' ||
    filtre.testMax !== ''
  )
}

export { BOS_FILTRE }
