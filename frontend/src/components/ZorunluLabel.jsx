function ZorunluLabel({ children, htmlFor }) {
  return (
    <label className="form-label" htmlFor={htmlFor}>
      {children}
      <span className="required-star" title="Zorunlu alan" aria-label="zorunlu">
        {' '}
        *
      </span>
    </label>
  )
}

export default ZorunluLabel
