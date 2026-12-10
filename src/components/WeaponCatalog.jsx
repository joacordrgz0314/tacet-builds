import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getWeapons, weaponIconUrl } from '../api.js'
import { useBuildCatalog } from '../build-catalog.js'
import { getCatalogResultStatus } from '../public-content-status.js'
import releases from '../data/character-releases.json'
import ScrollableRow from './ScrollableRow.jsx'

const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const characterOrder = Object.keys(releases).sort().reverse().flatMap((date) => releases[date])
const getSignatureOrder = (personalWeapons) => new Map(
  characterOrder.slice(0, characterOrder.indexOf(1404) + 1)
    .flatMap((characterId, position) => {
      // El Errante Aero comparte arma entre sus dos variantes. Basta su primera aparición.
      const weaponId = personalWeapons?.[characterId] ?? (characterId === 1406 ? 21020046 : null)
      return weaponId == null ? [] : [[weaponId, position]]
    }),
)

function compareWeapons(a, b, signatureOrder) {
  return b.QualityId - a.QualityId
    || (signatureOrder.get(a.Id) ?? characterOrder.length) - (signatureOrder.get(b.Id) ?? characterOrder.length)
    || a.Name.localeCompare(b.Name, 'es')
}

export default function WeaponCatalog({ filters, onFilterChange, onReady, backToTopButton }) {
  const { _armaPersonal: personalWeapons } = useBuildCatalog()
  const [source, setWeapons] = useState(null)
  const weapons = useMemo(() => {
    const signatureOrder = getSignatureOrder(personalWeapons)
    return source && [...source.values()]
      .filter(({ Name }) => typeof Name === 'string' && Name.trim())
      .sort((a, b) => compareWeapons(a, b, signatureOrder))
  }, [source, personalWeapons])
  const [error, setError] = useState(false)
  const [requestedIcons, setRequestedIcons] = useState(() => new Set())
  const grid = useRef(null)
  const keepButtonVisible = useRef(false)
  const { query, type, rarity } = filters
  function changeFilter(key, value) {
    onFilterChange((previous) => ({ ...previous, [key]: value }))
  }

  useEffect(() => {
    let active = true
    function settle(update) {
      if (!active) return
      const button = backToTopButton.current
      // La respuesta cambia la altura del catálogo y desplaza el pie.
      if (button && button === document.activeElement) {
        const { top, bottom } = button.getBoundingClientRect()
        keepButtonVisible.current = top >= 0 && bottom <= window.innerHeight
      }
      update()
    }
    getWeapons().then((result) => settle(() => setWeapons(result)))
      .catch(() => settle(() => setError(true)))
    return () => { active = false }
  }, [backToTopButton])

  useLayoutEffect(() => {
    if (!keepButtonVisible.current) return
    keepButtonVisible.current = false
    const button = backToTopButton.current
    if (button && button === document.activeElement) {
      const { top, bottom } = button.getBoundingClientRect()
      if (top < 0 || bottom > window.innerHeight) {
        button.scrollIntoView({ block: 'center', behavior: 'instant' })
      }
    }
  }, [source, error, backToTopButton])

  useEffect(() => {
    if (weapons || error) onReady?.(true)
  }, [weapons, error, onReady])

  const types = [...new Map(weapons?.map(({ Type, TypeName, TypeIcon }) => [Type, {
    id: Type,
    name: TypeName,
    icon: weaponIconUrl({ WeaponType: { Icon: TypeIcon?.split('.')[0] } }),
  }])).values()].sort((a, b) => a.id - b.id)
  const rarities = [...new Set(weapons?.map((weapon) => weapon.QualityId))]
    .sort((a, b) => b - a)
    .map((id) => ({
      id,
      name: <>{id} <span aria-hidden="true" className={`build-stars rarity-${id}`}>★</span></>,
      label: `${id} ${id === 1 ? 'estrella' : 'estrellas'}`,
    }))
  const filterGroups = [
    { key: 'type', label: 'Tipo de arma', options: types, value: type },
    { key: 'rarity', label: 'Rareza', options: rarities, value: rarity },
  ]
  const search = normalize(query.trim())
  const visible = useMemo(() => weapons?.filter((weapon) => (
    (type == null || weapon.Type === type)
    && (rarity == null || weapon.QualityId === rarity)
    && normalize(weapon.Name).includes(search)
  )), [weapons, type, rarity, search])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const mobile = window.matchMedia('(max-width: 800px)')
    let observer

    function observeIcons() {
      observer?.disconnect()
      const icons = grid.current?.querySelectorAll('[data-pending-icon]')
      if (!icons?.length) return

      // En una columna se recorren más filas antes de que lleguen las imágenes.
      const margin = mobile.matches ? 1440 : 240
      observer = new IntersectionObserver((entries, current) => {
        if (current !== observer) return
        const nearby = entries.filter(({ isIntersecting }) => isIntersecting)
        if (!nearby.length) return
        nearby.forEach(({ target }) => current.unobserve(target))
        setRequestedIcons((previous) => new Set([
          ...previous,
          ...nearby.map(({ target }) => Number(target.dataset.pendingIcon)),
        ]))
      }, { rootMargin: `${margin}px 0px` })
      icons.forEach((icon) => observer.observe(icon))
    }

    observeIcons()
    mobile.addEventListener('change', observeIcons)
    return () => {
      mobile.removeEventListener('change', observeIcons)
      observer?.disconnect()
      observer = undefined
    }
  }, [visible])

  const nativeLazy = typeof IntersectionObserver === 'undefined'
  const catalogResult = weapons && getCatalogResultStatus(weapons.length, visible.length)

  return (
    <section className="weapon-catalog" aria-labelledby="weapon-catalog-title">
      <h2 className="catalog-title" id="weapon-catalog-title">Armas</h2>
      {error && <p className="app-msg" role="alert">No se pudieron cargar las armas. Recarga la página para reintentar.</p>}
      {!weapons && !error && <p className="app-msg page-loading" role="status">Cargando armas…</p>}
      {visible && (
        <>
          <nav className="filters" aria-label="Filtros de armas">
            <div className="filter-top">
              <input type="search" className="search-input" aria-label="Buscar arma" placeholder="Buscar arma…" value={query} onChange={(event) => changeFilter('query', event.target.value)} />
              <p className="filter-count" aria-live="polite">
                {visible.length === weapons.length ? `${weapons.length} armas` : `${visible.length} de ${weapons.length} armas`}
              </p>
            </div>
            <div className="filter-row">
              {filterGroups.map(({ key, label, options, value }) => (
                <div className="filter-group" role="group" aria-label={label} key={key}>
                  {options.map((option) => (
                    <button
                      key={option.id}
                      className="filter-chip"
                      type="button"
                      aria-label={option.label}
                      aria-pressed={value === option.id}
                      onClick={() => changeFilter(key, value === option.id ? null : option.id)}
                    >
                      {option.icon && <img src={option.icon} alt="" onError={(event) => { event.currentTarget.hidden = true }} />}
                      {option.name}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </nav>
          <div className="grid-rule" aria-hidden="true" />
          {catalogResult === 'empty' ? (
            <p className="app-msg">No hay armas disponibles.</p>
          ) : catalogResult === 'no-matches' ? (
            <p className="app-msg">Ningún arma coincide. Cambia la búsqueda o quita un filtro.</p>
          ) : (
            <ul className="weapon-catalog-grid build-weapons" ref={grid}>
              {visible.map(({ Id, Name, Icon, TypeName, QualityId }) => (
                <li key={Id}>
                  <a className={`char-card-link weapon-card weapon-catalog-link rarity-${QualityId}`} href={`#/armas/${Id}`} aria-label={Name}>
                    <div className="weapon-icon" data-pending-icon={Icon && !nativeLazy && !requestedIcons.has(Id) ? Id : undefined}>
                      {Icon && (nativeLazy || requestedIcons.has(Id)) && (
                        <img src={Icon} alt="" loading={nativeLazy ? 'lazy' : undefined}
                          decoding="async" onError={(event) => { event.currentTarget.hidden = true }} />
                      )}
                    </div>
                    <div className="weapon-catalog-info">
                      <ScrollableRow focusable={false}>
                        <strong>{Name}</strong>
                      </ScrollableRow>
                      <span className="weapon-catalog-type">{TypeName}</span>
                      <span className={`build-stars rarity-${QualityId}`} role="img" aria-label={`${QualityId} ${QualityId === 1 ? 'estrella' : 'estrellas'}`}>
                        {'★'.repeat(QualityId)}
                      </span>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
