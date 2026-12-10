import { useEffect, useRef, useState } from 'react'
import { assetUrl, getGameVersion, weaponIconUrl } from '../api.js'
import { isBuildInPreparation } from '../constants.js'
import { useBuildCatalog } from '../build-catalog.js'
import { bannerUrl, useHomeBanners } from '../home-banners.js'
import { getLaunchStatus } from '../public-content-status.js'
import FramedBanner from './FramedBanner.jsx'
import releases from '../data/character-releases.json'
import showcases from '../data/combat-showcases.json'

const launchDate = new Map(Object.entries(releases).flatMap(([date, ids]) => ids.map((id) => [id, date])))
const latestShowcases = [...showcases].sort((a, b) => b.publishedOn.localeCompare(a.publishedOn)).slice(0, 3)
const launchWallpapers = import.meta.env.DEV ? {
  1512: { name: 'lily', path: 'local-preview/lily.jpg' },
  1312: { name: 'suoming', path: 'local-preview/suoming.jpg' },
  1311: { name: 'hsin', path: 'local-preview/hsin.jpg' },
} : {}

function hideImage(event) {
  event.currentTarget.hidden = true
}

export function Launches({ characters, elementIcons = {}, wallpapers = launchWallpapers, preview = false, onAxesChange }) {
  const builds = useBuildCatalog()
  const [selected, setSelected] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const buttons = useRef([])
  const touch = useRef(null)
  const count = characters.length
  const current = selected % count
  const character = characters[current]
  const interacting = hovered || focused
  const HeroLink = preview ? 'span' : 'a'

  useEffect(() => {
    if (preview || count < 2 || interacting) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer
    const schedule = () => {
      window.clearTimeout(timer)
      if (!motion.matches && !document.hidden) {
        timer = window.setTimeout(() => setSelected((index) => (index + 1) % count), 5000)
      }
    }
    schedule()
    motion.addEventListener('change', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      motion.removeEventListener('change', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [count, interacting, selected, preview])

  function move(step, focus = false) {
    const next = (current + step + count) % count
    setSelected(next)
    if (focus) buttons.current[next]?.focus()
  }

  function onKeyDown(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    move(event.key === 'ArrowRight' ? 1 : -1, true)
  }

  function onTouchEnd(event) {
    const start = touch.current
    touch.current = null
    if (!start || characters.length < 2) return
    const { clientX, clientY } = event.changedTouches[0]
    const distance = clientX - start.clientX
    if (Math.abs(distance) >= 45 && Math.abs(distance) > Math.abs(clientY - start.clientY)) {
      move(distance < 0 ? 1 : -1)
    }
  }

  return (
    <section
      className="home-launches"
      aria-labelledby="home-launches-title"
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <div
        className={`home-hero elem-${character.Element?.Id}`}
        onTouchStart={(event) => { touch.current = event.touches.length === 1 ? event.touches[0] : null }}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => { touch.current = null }}
      >
        <div className="home-hero-copy">
          <h2 id="home-launches-title">Últimos lanzamientos</h2>
          <div className="home-hero-scenes" aria-live={interacting ? 'polite' : 'off'} aria-atomic="true">
            {characters.map((entry, index) => {
              const active = index === current
              const elementIcon = elementIcons[entry.Element?.Id]
              const weaponIcon = weaponIconUrl(entry)
              return (
                <div className={`home-hero-details${active ? ' is-active' : ''}`} key={entry.Id} aria-hidden={!active}>
                  <h3 className="home-hero-name">{entry.Name}</h3>
                  <ul className="char-page-tags home-hero-tags">
                    <li><span className="home-hero-element" aria-hidden="true">{elementIcon && <img src={elementIcon} alt="" onError={hideImage} />}</span>{entry.Element?.Name}</li>
                    <li>{weaponIcon && <img src={weaponIcon} alt="" onError={hideImage} />}{entry.WeaponType?.Name}</li>
                  </ul>
                  {isBuildInPreparation(builds[entry.Id], entry.Id) && (
                    <p className="home-hero-status">Ficha en preparación</p>
                  )}
                </div>
              )
            })}
          </div>
          <HeroLink className="home-primary-link" href={preview ? undefined : `#/personaje/${character.Id}`}>
            <span>Ver ficha</span>
            <span className="home-primary-link-arrow" aria-hidden="true"><span>→</span></span>
          </HeroLink>
        </div>
        {characters.map((entry, index) => {
          const wallpaper = wallpapers[entry.Id]
          const credit = wallpaper?.url ? wallpaper.credit : '© Kuro Games. Todos los derechos reservados.'
          return (
            <div
              className={`home-hero-media elem-${entry.Element?.Id}${index === current ? ' is-active' : ''}`}
              key={entry.Id}
              aria-hidden="true"
            >
              {wallpaper && (
                <>
                  {wallpaper.url && wallpaper.zoom != null ? (
                    <FramedBanner key={wallpaper.url} wallpaper={wallpaper} onAxesChange={onAxesChange} />
                  ) : <img
                    key={wallpaper.url ?? wallpaper.path}
                    className="home-hero-wallpaper"
                    data-wallpaper={wallpaper.name}
                    src={wallpaper.url ?? `${import.meta.env.BASE_URL}${wallpaper.path}`}
                    style={wallpaper.url ? {
                      objectPosition: `${wallpaper.flipped ? 100 - wallpaper.x : wallpaper.x}% ${wallpaper.y}%`,
                      transform: wallpaper.flipped ? 'scaleX(-1)' : undefined,
                    } : undefined}
                    alt=""
                    decoding="async"
                    onError={hideImage}
                  />}
                  {credit && <span className="home-hero-wallpaper-credit">{credit}</span>}
                </>
              )}
            </div>
          )
        })}
      </div>
      {characters.length > 1 && (
        <div
          className="home-launch-controls"
          role="group"
          aria-label="Elegir personaje destacado"
          onKeyDown={onKeyDown}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(true) }}
          onPointerLeave={() => setHovered(false)}
        >
          {characters.map(({ Id, Name }, index) => (
            <button
              key={Id}
              type="button"
              ref={(node) => { buttons.current[index] = node }}
              aria-pressed={index === current}
              tabIndex={index === current ? 0 : -1}
              onClick={() => setSelected(index)}
            >{Name}</button>
          ))}
        </div>
      )}
    </section>
  )
}

function RecentBuilds({ characters, elementIcons, loading }) {
  const builds = useBuildCatalog()
  const grid = useRef(null)
  const recent = characters.flatMap((character) => {
    const build = builds[character.Id]
    const date = build?.fechaActualizacion
    if (!date || isBuildInPreparation(build, character.Id)) return []
    return [{ character, date, instant: build.instanteActualizacion ?? '' }]
  }).sort((a, b) => b.date.localeCompare(a.date) || b.instant.localeCompare(a.instant)).slice(0, 6)

  useEffect(() => {
    const names = grid.current?.querySelectorAll('.home-build-name')
    if (!names?.length) return
    const measure = () => {
      names.forEach((name) => {
        name.toggleAttribute('data-overflow', name.scrollWidth > name.clientWidth)
      })
    }
    const observer = new ResizeObserver(measure)
    names.forEach((name) => {
      observer.observe(name)
      observer.observe(name.firstElementChild)
    })
    measure()
    return () => observer.disconnect()
  }, [characters])

  if (loading) {
    return (
      <section className="home-section" aria-hidden="true">
        <h2>Últimas builds actualizadas</h2>
        <ul className="home-builds home-build-placeholders">
          {Array.from({ length: 6 }, (_, index) => <li key={index} />)}
        </ul>
      </section>
    )
  }
  if (!recent.length) return null

  return (
    <section className="home-section" aria-labelledby="home-recent-title">
      <h2 id="home-recent-title">Últimas builds actualizadas</h2>
      <ul className="home-builds" ref={grid}>
        {recent.map(({ character, date }) => {
          const icon = elementIcons[character.Element?.Id]
          const portrait = assetUrl(character.RoleHeadIcon)
          return (
            <li key={character.Id}>
              <a href={`#/personaje/${character.Id}`}>
                <span className={`home-build-avatar elem-${character.Element?.Id}`}>
                  {portrait && <img src={portrait} alt="" loading="lazy" onError={hideImage} />}
                </span>
                <span className="home-build-copy">
                  <strong>
                    <span className="home-build-name" title={character.Name}><span>{character.Name}</span></span>
                    {icon && <img className="home-build-element" src={icon} alt="" onError={hideImage} />}
                  </strong>
                  <time dateTime={date}>{date.split('-').reverse().join('/')}</time>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function CombatShowcases() {
  const [activeId, setActiveId] = useState(null)
  const triggers = useRef({})
  const closeButton = useRef(null)
  const restoreFocusTo = useRef(null)

  useEffect(() => {
    if (activeId) closeButton.current?.focus({ preventScroll: true })
    else if (restoreFocusTo.current) {
      triggers.current[restoreFocusTo.current]?.focus({ preventScroll: true })
      restoreFocusTo.current = null
    }
  }, [activeId])

  return (
    <section className="home-section" aria-labelledby="home-showcases-title">
      <h2 id="home-showcases-title">Muestras de combate</h2>
      <ul className="home-rail home-showcases">
        {latestShowcases.map(({ characterId, videoId, name }) => (
          <li className="home-showcase-card" key={characterId}>
            <div className="home-showcase-image">
              {activeId === videoId ? (
                <iframe
                  title={`Muestra de combate de ${name}`}
                  src={`https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1`}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                <button
                  className="home-showcase-trigger"
                  type="button"
                  ref={(node) => { triggers.current[videoId] = node }}
                  aria-label={`Reproducir la muestra de combate de ${name}`}
                  onClick={() => setActiveId(videoId)}
                >
                  <img src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`} alt="" loading="lazy" onError={hideImage} />
                  <span className="home-showcase-play" aria-hidden="true">▶</span>
                </button>
              )}
            </div>
            <div className="home-showcase-caption">
              <strong>{name}</strong>
              <div className="home-showcase-actions">
                {activeId === videoId && (
                  <button type="button" ref={closeButton} aria-label="Cerrar video" onClick={() => {
                    restoreFocusTo.current = videoId
                    setActiveId(null)
                  }}>
                    <span className="home-showcase-close-icon" aria-hidden="true" />
                  </button>
                )}
                <a
                  className="home-showcase-external"
                  href={`https://www.youtube.com/watch?v=${videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Abrir en YouTube la muestra de combate de ${name}`}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M13 5h6v6m0-6-9 9M19 13v6H5V5h6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="home-showcase-link-label" aria-hidden="true">Abrir en YouTube</span>
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function HomeIntro({ findCharacters, status }) {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [gameVersion, setGameVersion] = useState('')
  const field = useRef(null)
  const input = useRef(null)
  const term = search.trim()
  const matches = term ? findCharacters(term).slice(0, 5) : []
  const showResults = open && Boolean(term)

  useEffect(() => {
    let active = true
    getGameVersion()
      .then((version) => { if (active) setGameVersion(version) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!showResults) return undefined
    const dismiss = (event) => {
      if (!field.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [showResults])

  function onSearchKey(event) {
    if (event.key === 'Escape' && showResults) {
      event.preventDefault()
      input.current.focus()
      setOpen(false)
      return
    }
    const links = [...field.current.querySelectorAll('.home-search-results a')]
    if (event.key === 'Enter' && event.target === input.current && links.length) {
      event.preventDefault()
      links[0].click()
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    if (!showResults || !links.length) return
    event.preventDefault()
    const current = links.indexOf(event.target)
    const direction = event.key === 'ArrowDown' ? 1 : -1
    const next = current < 0 ? (direction > 0 ? 0 : links.length - 1) : current + direction
    const target = links[next] ?? input.current
    target.focus()
  }

  return (
    <div className="home-search" role="search" aria-label="Buscar una build">
      <label htmlFor="home-character-search">Busca una build</label>
      <div
        className="home-search-field"
        ref={field}
        onKeyDown={onSearchKey}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
        }}
      >
        <input
          id="home-character-search"
          ref={input}
          type="search"
          placeholder="Buscar personaje…"
          value={search}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setSearch(event.target.value)
            setOpen(true)
          }}
        />
        {showResults && (
          <div className="home-search-popup">
            <p className={matches.length ? 'home-search-count' : 'home-search-status'} role="status">
              {matches.length ? `${matches.length} ${matches.length === 1 ? 'resultado mostrado' : 'resultados mostrados'}`
                : status === 'loading' ? 'Cargando personajes…'
                  : status === 'error' ? 'No se pudieron cargar los personajes.'
                    : 'No se encontraron personajes.'}
            </p>
            {matches.length > 0 && (
              <ul className="home-search-results" aria-label="Personajes encontrados">
                {matches.map(({ Id, Name }) => (
                  <li key={Id}><a href={`#/personaje/${Id}`} onClick={() => setOpen(false)}>{Name} <span aria-hidden="true">→</span></a></li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      {gameVersion && <p className="home-game-version">Wuthering Waves <span>· {gameVersion}</span></p>}
    </div>
  )
}

const firstSteps = [
  { title: 'Armas', advice: 'Empieza por las armas que ya tienes y revisa su refinamiento.' },
  { title: 'Ecos', advice: 'Elige el conjunto y el eco principal antes de afinar estadísticas.' },
  { title: 'Equipos', advice: 'Revisa el rol de cada integrante y las alternativas que propone la ficha.' },
  { title: 'Materiales', advice: 'Revisa los materiales de ascensión y de habilidades para saber qué reunir primero.' },
]

function BuildDiscovery({ featured, loading }) {
  const [step, setStep] = useState(0)
  const portrait = assetUrl(featured?.RoleHeadIcon)

  return (
    <div className="home-build-discovery">
      {loading && <section className="home-featured home-featured-placeholder" aria-hidden="true" />}
      {featured && (
        <section className="home-featured" aria-labelledby="home-featured-title">
          <div className="home-featured-copy">
            <h2 id="home-featured-title">Una build para probar</h2>
            <p className="home-featured-name">{featured.Name}</p>
            <p>Explora sus equipos y compara armas para distintos presupuestos.</p>
            <a href={`#/personaje/${featured.Id}`}>Ver build <span aria-hidden="true">→</span></a>
          </div>
          {portrait && <img className="home-featured-portrait" src={portrait} alt="" loading="lazy" onError={hideImage} />}
        </section>
      )}
      <section className="home-first-steps" aria-labelledby="home-first-steps-title">
        <h2 id="home-first-steps-title">Consejos de build</h2>
        <div className="home-first-steps-options" role="group" aria-label="Tema del consejo">
          {firstSteps.map(({ title }, index) => (
            <button key={title} type="button" aria-pressed={step === index} onClick={() => setStep(index)}>
              {title}
            </button>
          ))}
        </div>
        <div className="home-first-steps-advice">
          {firstSteps.map(({ title, advice }) => <span key={title} aria-hidden="true">{advice}</span>)}
          <p role="status">{firstSteps[step].advice}</p>
        </div>
      </section>
    </div>
  )
}

export default function HomePage({ characters, elementIcons, elements, status, findCharacters }) {
  const builds = useBuildCatalog()
  const { banners, readError } = useHomeBanners()
  const today = new Date().toISOString().slice(0, 10)
  const launched = characters
    .filter(({ Id }) => launchDate.has(Id) && launchDate.get(Id) <= today)
    .sort((a, b) => launchDate.get(b.Id).localeCompare(launchDate.get(a.Id)))
  const latest = banners === null ? launched.slice(0, 3)
    : (banners ?? []).map(({ characterId }) => characters.find(({ Id }) => Id === characterId)).filter(Boolean)
  const launchStatus = getLaunchStatus(banners, readError, status, latest.length > 0)
  const loadingLaunches = launchStatus === 'loading'
  const launchError = launchStatus === 'error'
  const wallpapers = banners && Object.fromEntries(banners.map((banner) => [
    banner.characterId, { ...banner, url: bannerUrl(banner.path) },
  ]))
  const featured = launched.find(({ Id }) => !latest.some((entry) => entry.Id === Id)
    && builds[Id] && !isBuildInPreparation(builds[Id], Id))

  return (
    <div className="home-page">
      <HomeIntro findCharacters={findCharacters} status={status} />
      {launchStatus === 'ready' ? <Launches characters={latest} elementIcons={elementIcons} wallpapers={wallpapers ?? undefined} /> : (
        launchStatus !== 'hidden' &&
        <p className={`app-msg home-launch-status${loadingLaunches ? ' is-loading' : ''}`} role={launchError ? 'alert' : 'status'}>
          {loadingLaunches ? 'Cargando lanzamientos…' : launchError ? 'No se pudieron cargar los lanzamientos.' : 'Todavía no hay lanzamientos disponibles.'}
        </p>
      )}
      <RecentBuilds characters={characters} elementIcons={elementIcons} loading={status === 'loading'} />
      <BuildDiscovery featured={featured} loading={status === 'loading'} />
      <CombatShowcases />
      {elements.length > 0 && (
        <section className="home-section home-element-section" aria-labelledby="home-elements-title">
          <h2 id="home-elements-title">Explora por elemento</h2>
          <ul className="home-elements">
            {[...elements].sort((a, b) => a.id - b.id).map(({ id, name, icon }) => (
              <li key={id}>
                <a className={`elem-${id}`} href={`#/personajes?elemento=${id}`}>
                  <span className="home-element-icon" aria-hidden="true">
                    {icon && <img src={icon} alt="" width="42" height="42" onError={hideImage} />}
                  </span>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
