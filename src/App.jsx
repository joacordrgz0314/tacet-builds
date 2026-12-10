import { useEffect, useMemo, useRef, useState } from 'react'
import { getCharacters, getSpanishCharacters, loadElementIcons, weaponIconUrl } from './api.js'
import CharacterCard from './components/CharacterCard.jsx'
import FilterBar from './components/FilterBar.jsx'
import CharacterPage from './components/CharacterPage.jsx'
import HomePage from './components/HomePage.jsx'
import WeaponCatalog from './components/WeaponCatalog.jsx'
import WeaponPage from './components/WeaponPage.jsx'
import Ambient from './components/Ambient.jsx'
import { getCatalogResultStatus } from './public-content-status.js'
import { version } from '../package.json'

const EAGER = 7
const MOBILE_VIEW = '(max-width: 800px)'
const VISIT_KEY = 'wuwa-builds:visited'

function isFirstVisit() {
  try {
    return localStorage.getItem(VISIT_KEY) !== '1'
  } catch {
    return true
  }
}

const UPCOMING = [
  { name: 'Anna', elementId: 2, element: 'Fusión', weapon: 'Rectificador' },
  { name: 'Lucielle', elementId: 5, element: 'Espectro', weapon: 'Pistolas' },
]

// Partículas ascendentes de la pantalla de carga (posición, tamaño y tiempos fijos, sin aleatoriedad en cada render).
const LOADER_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  '--x': `${(i * 37 + 8) % 100}%`,
  '--s': `${2 + (i % 3)}px`,
  '--d': `${7 + (i % 5) * 1.6}s`,
  '--w': `${-((i * 1.9) % 9)}s`,
}))

// Texto sin acentos ni mayúsculas para comparar en el buscador.
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const matchesCharacterName = (character, query) =>
  norm(character.Name).includes(query) || norm(character.EnName).includes(query)

function readRoute() {
  const hash = window.location.hash
  const character = /^#\/personaje\/(\d+)$/.exec(hash)
  const weaponDetail = /^#\/armas\/([^/]*)$/.exec(hash)
  const characterCatalog = /^#\/personajes\?elemento=([1-6])$/.exec(hash)
  return {
    routeId: character ? Number(character[1]) : null,
    isHome: hash === '' || hash === '#/',
    isWeapons: hash === '#/armas' || Boolean(weaponDetail),
    weaponId: weaponDetail ? weaponDetail[1] : null,
    catalogElement: characterCatalog ? Number(characterCatalog[1]) : null,
  }
}

// Opciones únicas (por id) de los personajes.
function uniqueOptions(characters, pick, iconOf) {
  const map = new Map()
  characters.forEach((c) => {
    const item = pick(c)
    if (item?.Id == null || map.has(item.Id)) return
    map.set(item.Id, { id: item.Id, name: item.Name, icon: iconOf(c) })
  })
  return [...map.values()]
}

function UpcomingDetail({ label, icon }) {
  return (
    <span className="upcoming-detail">
      {icon && <img src={icon} alt="" width="14" height="14" onError={(e) => { e.currentTarget.hidden = true }} />}
      {label}
    </span>
  )
}

export default function App() {
  const [characters, setCharacters] = useState([])
  const [elementIcons, setElementIcons] = useState({})
  const [state, setState] = useState('loading')
  const [loaderOn, setLoaderOn] = useState(isFirstVisit)
  const [loaderLeaving, setLoaderLeaving] = useState(false)
  const [weaponReady, setWeaponReady] = useState(false)
  const [localElement, setLocalElement] = useState(null)
  const [weapon, setWeapon] = useState(null)
  const [query, setQuery] = useState('')
  const [{ routeId, isHome, isWeapons, weaponId, catalogElement }, setRoute] = useState(readRoute)
  const element = catalogElement ?? localElement
  const [weaponFilters, setWeaponFilters] = useState({ query: '', type: null, rarity: null })
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuHidden, setMenuHidden] = useState(false)
  const [narrowViewport, setNarrowViewport] = useState(() => window.matchMedia(MOBILE_VIEW).matches)
  const menuButton = useRef(null)
  const backToTopButton = useRef(null)

  useEffect(() => {
    if (isWeapons) return undefined
    let active = true

    getCharacters().then((list) => {
      if (active) setCharacters(list)
    }).catch(() => {})

    getSpanishCharacters().then((list) => {
      if (!active) return
      setCharacters((current) => current.length ? current : list)
      setState('ok')
      loadElementIcons(list, (id, icon) => {
        if (active) setElementIcons((current) => current[id] === icon ? current : { ...current, [id]: icon })
      })
    }).catch(() => {
      if (active) setState('error')
    })

    return () => { active = false }
  }, [isWeapons])

  useEffect(() => {
    if (!loaderOn) return
    try {
      localStorage.setItem(VISIT_KEY, '1')
    } catch {
      // Si el navegador bloquea el almacenamiento, la visita sigue normalmente.
    }
  }, [loaderOn])

  const pageReady = isWeapons ? weaponReady : state !== 'loading'
  useEffect(() => {
    if (loaderOn && pageReady) setLoaderLeaving(true)
  }, [loaderOn, pageReady])

  useEffect(() => {
    if (!loaderOn || !loaderLeaving) return undefined
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 700
    const timer = setTimeout(() => setLoaderOn(false), duration)
    return () => clearTimeout(timer)
  }, [loaderOn, loaderLeaving])

  useEffect(() => {
    const onHash = (event) => {
      const next = readRoute()
      const previousHash = new URL(event.oldURL).hash
      if (next.catalogElement != null && (previousHash === '' || previousHash === '#/')) {
        setWeapon(null)
        setQuery('')
      }
      setRoute(next)
      setMenuOpen(false)
      setMenuHidden(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  function changeElement(value) {
    setLocalElement(value)
    if (catalogElement == null) return
    window.history.replaceState(null, '', value == null ? '#/personajes' : `#/personajes?elemento=${value}`)
    setRoute(readRoute())
  }

  useEffect(() => {
    const mobile = window.matchMedia(MOBILE_VIEW)
    let previousY = Math.max(0, window.scrollY)
    setNarrowViewport(mobile.matches)

    function resetMenu() {
      setNarrowViewport(mobile.matches)
      previousY = Math.max(0, window.scrollY)
      setMenuOpen(false)
      setMenuHidden(false)
    }

    function onScroll() {
      if (!mobile.matches || menuOpen) return
      const y = Math.max(0, window.scrollY)
      const delta = y - previousY
      if (y <= 2) {
        setMenuHidden(false)
      } else if (Math.abs(delta) >= 8) {
        setMenuHidden(delta > 0 && y >= 48)
      } else {
        return
      }
      previousY = y
    }

    mobile.addEventListener('change', resetMenu)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      mobile.removeEventListener('change', resetMenu)
      window.removeEventListener('scroll', onScroll)
    }
  }, [menuOpen])

  function onMenuKeyDown(event) {
    if (!menuOpen || event.key !== 'Escape') return
    event.preventDefault()
    setMenuOpen(false)
    menuButton.current.focus()
  }

  const elements = useMemo(
    () => uniqueOptions(characters, (c) => c.Element, (c) => elementIcons[c.Element?.Id] ?? ''),
    [characters, elementIcons],
  )
  const weapons = useMemo(
    () => uniqueOptions(characters, (c) => c.WeaponType, weaponIconUrl),
    [characters],
  )
  const q = norm(query.trim())
  const visible = useMemo(() => characters.filter(
    (c) => (element == null || c.Element?.Id === element) && (weapon == null || c.WeaponType?.Id === weapon)
      && matchesCharacterName(c, q),
  ), [characters, element, weapon, q])
  const catalogResult = getCatalogResultStatus(characters.length, visible.length)

  return (
    <div className="shell">
      <aside
        className={`side${menuOpen ? ' is-menu-open' : ''}${menuHidden ? ' is-menu-hidden' : ''}`}
        onKeyDown={onMenuKeyDown}
        onBlur={(event) => {
          if (menuOpen && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
        }}
      >
        <div className="side-brand">
          <img className="side-emblem" src={`${import.meta.env.BASE_URL}tacet-emblem.png`} alt="" width="40" height="40" />
          <h1 className="side-title"><span>Tacet Builds</span><span>Guías de Wuthering Waves</span></h1>
        </div>
        <button
          className="side-toggle"
          type="button"
          ref={menuButton}
          aria-controls="site-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => {
            setMenuHidden(false)
            setMenuOpen(!menuOpen)
          }}
        >
          <span aria-hidden="true"><i /><i /><i /></span>
        </button>
        <nav className="side-nav" id="site-navigation" aria-label="Secciones">
          <a
            className={`side-link${isHome ? ' is-active' : ''}`}
            href="#/"
            aria-current={isHome ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
          >Inicio</a>
          <a
            className={`side-link${isHome || isWeapons ? '' : ' is-active'}`}
            href="#/personajes"
            aria-current={!isHome && !isWeapons && routeId == null ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
          >Personajes</a>
          <a
            className={`side-link${isWeapons ? ' is-active' : ''}`}
            href="#/armas"
            aria-current={isWeapons ? (weaponId == null ? 'page' : 'location') : undefined}
            onClick={() => setMenuOpen(false)}
          >Armas</a>
        </nav>
        <div className="side-foot">
          <span className="side-rule" aria-hidden="true" />
          <p className="side-version">v{version}</p>
        </div>
      </aside>
    <main className="app">
      {routeId == null && <Ambient />}
      {isHome && (
        <HomePage characters={characters} elementIcons={elementIcons} elements={elements} status={state} findCharacters={(term) => {
          const search = norm(term)
          return characters.filter((character) => matchesCharacterName(character, search))
        }} />
      )}
      {isWeapons && (weaponId == null
        ? <WeaponCatalog filters={weaponFilters} onFilterChange={setWeaponFilters} onReady={setWeaponReady}
          backToTopButton={backToTopButton} />
        : <WeaponPage key={weaponId} weaponId={weaponId} onReady={setWeaponReady} />)}
      {loaderOn && (
        <div className={`loader${loaderLeaving ? ' is-leaving' : ''}`} role="status" aria-live="polite">
          <div className="loader-rings" aria-hidden="true"><span /><span /><span /></div>
          <div className="loader-particles" aria-hidden="true">
            {LOADER_PARTICLES.map((p, i) => <span key={i} style={p} />)}
          </div>
          <div className="loader-center">
            <p className="loader-title"><span>Tacet Builds</span><span>Guías de Wuthering Waves</span></p>
            <div className="loader-bar" aria-hidden="true">
              <span style={{ transform: `scaleX(${loaderLeaving ? 1 : 0.38})` }} />
            </div>
            <p className="loader-sub">{isWeapons ? 'Cargando armas…' : isHome ? 'Cargando Inicio…' : 'Cargando personajes…'}</p>
            <p className="loader-note">La primera vez puede tardar un poco</p>
          </div>
        </div>
      )}
      {!isHome && !isWeapons && state === 'loading' && (
        <p className="app-msg catalog-loading" role={loaderOn ? undefined : 'status'} aria-hidden={loaderOn || undefined}>Cargando personajes…</p>
      )}
      {!isHome && !isWeapons && state === 'error' && (
        routeId == null
          ? <p className="app-msg" role="alert">No se pudieron cargar los personajes. Recarga la página para reintentar.</p>
          : <p className="app-msg">No se pudo conectar con la API. Revisa tu conexión o recarga la página.</p>
      )}
      {!isWeapons && state === 'ok' && routeId != null && (
        <CharacterPage
          key={routeId}
          character={characters.find((c) => c.Id === routeId)}
          characters={characters}
          elementIcon={elementIcons[characters.find((c) => c.Id === routeId)?.Element?.Id]}
          elementIcons={elementIcons}
        />
      )}
      {!isHome && !isWeapons && state === 'ok' && routeId == null && (
        <>
          {UPCOMING.length > 0 && (
            <section className="upcoming" aria-labelledby="upcoming-title">
              <h2 id="upcoming-title">Próximamente <span>Versión 4.0</span></h2>
              <ul className="upcoming-roster">
                {UPCOMING.map(({ name, elementId, element, weapon }) => (
                  <li key={name} className={`elem-${elementId}`}>
                    <div className="upcoming-character-heading">
                      <strong>{name}</strong>
                      <span className="upcoming-rarity" aria-label="5 estrellas">5★</span>
                    </div>
                    <span className="upcoming-details">
                      <UpcomingDetail label={element} icon={elementIcons[elementId]} />
                      <UpcomingDetail label={weapon} icon={weapons.find((option) => norm(option.name) === norm(weapon))?.icon} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <h2 className="catalog-title">Personajes</h2>
          <FilterBar
            elements={elements}
            weapons={weapons}
            element={element}
            weapon={weapon}
            query={query}
            count={visible.length}
            total={characters.length}
            onQuery={setQuery}
            onElement={changeElement}
            onWeapon={setWeapon}
          />
          <div className="grid-rule" aria-hidden="true" />
          {catalogResult === 'empty' ? (
            <p className="app-msg">No hay personajes disponibles.</p>
          ) : catalogResult === 'no-matches' ? (
            <p className="app-msg">Ningún personaje coincide. Cambia la búsqueda o quita un filtro.</p>
          ) : (
            <section className="grid">
              {visible.map((c, i) => (
                <CharacterCard
                  key={c.Id}
                  character={c}
                  elementIcon={elementIcons[c.Element?.Id]}
                  lazy={narrowViewport || i >= EAGER}
                />
              ))}
            </section>
          )}
        </>
      )}
      <footer className={isHome ? 'app-footer app-footer-home' : 'app-footer'} role="contentinfo">
        <div>
          <p className="app-footer-name">
            <img src={`${import.meta.env.BASE_URL}tacet-emblem.png`} alt="" width="24" height="24" />
            Tacet Builds
          </p>
          <p>Sitio de fans, no oficial.</p>
          <p>Wuthering Waves es propiedad de Kuro Games.</p>
        </div>
        <div className="app-footer-actions">
          {isHome && (
            <nav className="home-footer-nav" aria-label="Explorar catálogos">
              <a href="#/personajes">Personajes</a>
              <a href="#/armas">Armas</a>
            </nav>
          )}
          <p>Datos de <a href="https://encore.moe/">Encore</a><span className="app-footer-version"> · v{version}</span></p>
          <button ref={backToTopButton} type="button" onClick={() => window.scrollTo(0, 0)}>Volver arriba <span aria-hidden="true">↑</span></button>
        </div>
      </footer>
    </main>
    </div>
  )
}
