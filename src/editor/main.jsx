import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import BuildSections from '../components/BuildSections.jsx'
import HomeBannerEditor from './HomeBannerEditor.jsx'
import { supabaseKey, supabaseUrl } from '../build-catalog.js'
import { loadCatalog, mainStats, subStats } from './catalog.js'
import { changeTeamRole, draftFrom, maxWeapons, previewBuild, secondaryCost4, teamTitle, toBuild, validateBuild } from './model.js'
import '../styles.css'
import './editor.css'

const tabs = [['ecos', 'Ecos'], ['armas', 'Armas'], ['equipos', 'Equipos']]
const initialTeam = (id) => ({ pivot: 0, pair: [{ id, sets: [] }, { id: null, sets: [] }], supports: [] })
const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

function Picture({ item }) {
  return item?.icon && <img src={item.icon} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true }} />
}

function Picker({ label, items, value, onChange, disabled, inline }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [placement, setPlacement] = useState(null)
  const toggle = useRef(null)
  const input = useRef(null)
  const menu = useRef(null)
  const results = useRef(null)

  useLayoutEffect(() => {
    if (!open) return undefined
    input.current.focus({ preventScroll: true })
    if (inline) return undefined

    const viewport = window.visualViewport
    function positionMenu() {
      const bounds = toggle.current.getBoundingClientRect()
      const viewportTop = viewport?.offsetTop ?? 0
      const viewportHeight = viewport?.height ?? window.innerHeight
      const above = bounds.top - viewportTop - 12
      const below = viewportTop + viewportHeight - bounds.bottom - 12
      const chrome = menu.current.offsetHeight - results.current.offsetHeight
      const rootSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
      const preferred = chrome + Math.min(results.current.scrollHeight, window.innerHeight * 0.4, rootSize * 18)
      const up = below < preferred && above > below
      const height = Math.max(0, Math.floor((up ? above : below) - chrome))
      setPlacement((previous) => previous?.up === up && previous.height === height ? previous : { up, height })
    }

    positionMenu()
    window.addEventListener('resize', positionMenu)
    window.addEventListener('scroll', positionMenu, { passive: true })
    viewport?.addEventListener('resize', positionMenu)
    viewport?.addEventListener('scroll', positionMenu)
    return () => {
      window.removeEventListener('resize', positionMenu)
      window.removeEventListener('scroll', positionMenu)
      viewport?.removeEventListener('resize', positionMenu)
      viewport?.removeEventListener('scroll', positionMenu)
    }
  }, [open, inline])

  const closePicker = () => {
    setOpen(false)
    toggle.current?.focus({ preventScroll: true })
  }
  const selected = items.find(({ id }) => id === value)
  const matches = open ? items.filter(({ name }) => normalize(name).includes(normalize(search.trim()))) : []
  const selectedName = selected?.name ?? label
  useLayoutEffect(() => {
    const names = [
      toggle.current?.querySelector('.editor-picker-name'),
      ...(results.current?.querySelectorAll('.editor-picker-name') ?? []),
    ].filter(Boolean)
    const measure = (name) => name.toggleAttribute('data-overflow', name.scrollWidth > name.clientWidth)
    names.forEach(measure)
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver((entries) => entries.forEach(({ target }) => measure(target)))
    names.forEach((name) => observer.observe(name))
    return () => observer.disconnect()
  }, [open, search, selectedName])
  return (
    <div className={inline ? "editor-picker is-inline" : "editor-picker"} onKeyDown={(event) => {
      if (open && event.key === 'Escape') closePicker()
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button type="button" className="editor-picker-toggle" ref={toggle} disabled={disabled} aria-expanded={open}
        onClick={() => { setSearch(''); setOpen(!open) }}>
        <Picture key={selected?.id} item={selected} />
        <span className="editor-picker-name" title={selectedName}>{selectedName}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && <div ref={menu} className={`editor-picker-menu${!inline && placement?.up ? ' opens-up' : ''}`}
        style={!inline && placement ? { '--picker-results-height': `${placement.height}px` } : undefined}>
        <input ref={input} aria-label={`Buscar: ${label}`} placeholder="Buscar por nombre" value={search}
          onChange={(event) => setSearch(event.target.value)} />
        <div ref={results} className="editor-picker-results">
          {matches.map((item) => <button type="button" key={item.id} aria-pressed={item.id === value}
            onClick={() => { onChange(item.id); closePicker() }}>
            <Picture item={item} /><span className="editor-picker-name" title={item.name}>{item.name}</span>
            {item.rarity > 0 && <span className={`editor-picker-stars build-stars rarity-${item.rarity}`} role="img"
              aria-label={`${item.rarity} ${item.rarity === 1 ? 'estrella' : 'estrellas'}`}>{'★'.repeat(item.rarity)}</span>}
          </button>)}
          {matches.length === 0 && <p>Sin resultados</p>}
        </div>
      </div>}
    </div>
  )
}

function revealEditorPanel(heading, panel) {
  requestAnimationFrame(() => {
    if (!heading.isConnected || !panel.getClientRects().length) return

    const toolbar = heading.closest('.build-editor')?.querySelector('.editor-toolbar')
    const toolbarHeight = toolbar && getComputedStyle(toolbar).position === 'sticky' ? toolbar.offsetHeight : 0
    const headingBounds = heading.getBoundingClientRect()
    const panelBounds = panel.getBoundingClientRect()
    const top = toolbarHeight + 12
    const bottom = window.innerHeight - 12
    const previewBottom = Math.min(panelBounds.bottom, headingBounds.bottom + 180)
    const availableScroll = headingBounds.top - top
    const delta = Math.min(Math.max(0, previewBottom - bottom), availableScroll)

    if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' })
  })
}

function OrderedRows({ items, onChange, add, addLabel, limit = Infinity, render, rowTitle, initiallyOpen = true }) {
  const [activeIndex, setActiveIndex] = useState(initiallyOpen && items.length ? 0 : null)
  const accordionId = useId()
  const replace = (index, item) => onChange(items.map((current, position) => position === index ? item : current))
  const move = (index, delta) => {
    const next = [...items]
    const swap = index + delta
    next[index] = items[swap]
    next[swap] = items[index]
    setActiveIndex((current) => current === index ? swap : current === swap ? index : current)
    onChange(next)
  }
  const remove = (index) => {
    setActiveIndex((current) => {
      if (current === index) return null
      return current > index ? current - 1 : current
    })
    onChange(items.filter((_, position) => index !== position))
  }
  const append = () => {
    setActiveIndex(items.length)
    onChange([...items, add()])
  }
  return (
    <div className="editor-list">
      {items.map((item, index) => {
        const panelId = `${accordionId}-${index}`
        const title = rowTitle?.(item, index)
        const expanded = !title || activeIndex === index
        return (
          <div className="editor-item" key={index}>
            <div className="editor-item-content">
              {title && <button type="button" className="editor-row-toggle" aria-expanded={expanded}
                aria-controls={panelId} onClick={(event) => {
                  setActiveIndex(expanded ? null : index)
                  if (!expanded) revealEditorPanel(event.currentTarget, event.currentTarget.nextElementSibling)
                }}>
                <span>{title}</span><span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
              </button>}
              <div id={title ? panelId : undefined} hidden={!expanded} className={title ? 'editor-row-panel' : undefined}>
                {expanded && render(item, (next) => replace(index, next), index)}
              </div>
            </div>
            <div className="editor-item-actions">
              <button type="button" aria-label={`Subir opción ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
              <button type="button" aria-label={`Bajar opción ${index + 1}`} disabled={index === items.length - 1} onClick={() => move(index, 1)}>↓</button>
              <button type="button" aria-label={`Quitar opción ${index + 1}`} onClick={() => remove(index)}>×</button>
            </div>
          </div>
        )
      })}
      {items.length < limit && <button type="button" className="editor-add" onClick={append}>{addLabel}</button>}
    </div>
  )
}

function Pieces({ value, onChange, max = 5, label = 'Piezas' }) {
  return <label className="editor-field editor-number">{label}
    <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
      {Array.from({ length: max }, (_, index) => index + 1).map((number) => <option key={number}>{number}</option>)}
    </select>
  </label>
}

function SetRows({ value = [], onChange, catalog, adaptive = false }) {
  return <OrderedRows items={value} onChange={onChange} limit={5} addLabel="Añadir set"
    add={() => ({ id: null, piezas: 1 })}
    render={(entry, update) => <div className="editor-inline">
      <Picker inline={!adaptive} label="Elegir set" items={catalog} value={entry.id}
        onChange={(id) => update({ ...entry, id })} />
      <Pieces value={entry.piezas} onChange={(piezas) => update({ ...entry, piezas })} />
    </div>} />
}

function EchoCombination({ value, update, catalog }) {
  return <div className="editor-fields">
    <div className="editor-inline">
      <Picker label="Elegir eco principal" items={catalog.echoes} value={value.ecoPrincipal}
        onChange={(ecoPrincipal) => update({ ...value, ecoPrincipal })} />
      {value.ecoPrincipal && <button type="button" onClick={() => update({ ...value, ecoPrincipal: undefined })}>Quitar eco</button>}
    </div>
    <SetRows value={value.sets} onChange={(sets) => update({ ...value, sets })} catalog={catalog.sets} />
  </div>
}

function EchoForm({ draft, update, catalog, costError }) {
  const costHeading = useRef(null)
  useEffect(() => {
    if (costError) costHeading.current?.focus()
  }, [costError])
  const { ecos, costs } = draft
  const updateEcho = (next) => update({ ecos: next })
  return <div className="editor-fields editor-section-blocks">
    <section className="editor-echo-group">
      <h3>Eco principal y sets</h3>
      <p className="editor-help">Elige un eco y hasta cinco piezas de set. Puedes repartir las piezas entre varios sets.</p>
      <EchoCombination value={ecos} update={updateEcho} catalog={catalog} />
    </section>
    <details className="editor-echo-group"><summary>Combinaciones alternativas ({ecos.alternativas?.length ?? 0})</summary>
      <OrderedRows items={ecos.alternativas ?? []} onChange={(alternativas) => updateEcho({ ...ecos, alternativas })}
        addLabel="Añadir combinación" add={() => ({ sets: [] })}
        render={(item, change) => <EchoCombination value={item} update={change} catalog={catalog} />} />
    </details>
    <section className="editor-echo-group">
      <h3 ref={costHeading} tabIndex={-1}>Estadísticas principales</h3>
      {costError && <p className="editor-inline-error" role="alert">{costError}</p>}
      <p className="editor-help">Añade la estadística recomendada para cada coste e indica cuántos ecos la deben llevar.</p>
      <div className="editor-cost-grid">{[4, secondaryCost4, 3, 1].map((key) => {
        const entry = costs[key]
        if (!entry) return null
        const second = key === secondaryCost4
        const cost = second ? 4 : key
        const change = (next) => update({ costs: { ...costs, [key]: next } })
        return <div className="editor-cost" data-cost={cost} key={key}>
          <h4>{second ? 'Segundo coste 4' : `Coste ${cost}`}</h4>
          <OrderedRows items={entry.rows} onChange={(rows) => change({ ...entry, rows })} addLabel="Añadir estadística"
            add={() => ({ name: '', quantity: 1 })}
            render={(stat, setStat) => <div className="editor-inline editor-stat-row">
              <Picker label="Elegir estadística principal" items={mainStats[cost]} value={stat.name}
                onChange={(name) => setStat({ ...stat, name })} />
              <Pieces label="Ecos" max={cost === 4 ? 2 : cost === 3 ? 2 : 5} value={stat.quantity}
                onChange={(quantity) => setStat({ ...stat, quantity })} />
            </div>} />
          {key === 4 && !costs[secondaryCost4] && <button type="button" className="editor-cost-action" onClick={() =>
            update({ costs: { ...costs, [secondaryCost4]: { rows: [{ name: '', quantity: 1 }], note: '' } } })
          }>Añadir segundo coste 4</button>}
          {second && <button type="button" className="editor-cost-action" onClick={() => {
            const next = { ...costs }
            delete next[secondaryCost4]
            update({ costs: next })
          }}>Quitar segundo coste 4</button>}
        </div>
      })}</div>
    </section>
    <section className="editor-echo-group"><h3>Subestadísticas</h3>
      <OrderedRows items={ecos.subestadisticas ?? []} onChange={(subestadisticas) => updateEcho({ ...ecos, subestadisticas })}
        addLabel="Añadir subestadística" limit={subStats.length} add={() => ({ nombre: '', valor: '' })}
        render={(stat, change) => <div className="editor-inline">
          <Picker label="Elegir subestadística" items={subStats} value={stat.nombre}
            onChange={(nombre) => change({ ...stat, nombre, iconKey: subStats.find(({ id }) => id === nombre).key })} />
          <label className="editor-field">Objetivo (opcional)<input placeholder="70%" value={stat.valor ?? ''}
            onChange={(event) => change({ ...stat, valor: event.target.value })} /></label>
        </div>} />
    </section>
    <label className="editor-field editor-echo-group">Nota de Ecos (opcional)
      <textarea rows={3} value={ecos.nota ?? ''} onChange={(event) => updateEcho({ ...ecos, nota: event.target.value })} />
    </label>
  </div>
}

function WeaponsForm({ value, onChange, catalog, character }) {
  const weapons = catalog.weapons.filter(({ type }) => !character?.WeaponType?.Id || type === character.WeaponType.Id)
  const flags = { bp: 'BP', f2p: 'F2P', permanente: 'Permanente' }
  return <section className="editor-weapon-block" aria-label="Orden de armas">
    <OrderedRows items={value} onChange={onChange} limit={maxWeapons} addLabel="Añadir arma" initiallyOpen={false}
    add={() => ({ id: null, refinamiento: 'R1' })}
    rowTitle={(weapon, index) => {
      const item = weapons.find(({ id }) => id === weapon.id)
      const label = index === 0 ? 'Arma principal' : `Alternativa ${index}`
      const markers = Object.entries(flags).filter(([field]) => weapon[field]).map(([, text]) => text)
      return <span className="editor-row-description editor-weapon-row" data-primary={index === 0}>
        <span className="editor-weapon-icon" aria-hidden="true"><Picture item={item} /></span>
        <span className="editor-weapon-name">
        <small>{label}</small>
        <strong>{item?.name ?? 'Elige un arma'}</strong>
        </span>
        <span className="editor-weapon-tags">
          <span>{weapon.refinamiento ?? 'R1'}</span>
          {markers.map((marker) => <span key={marker}>{marker}</span>)}
        </span>
      </span>
    }}
    render={(weapon, change, index) => <div className="editor-fields">
      <div className="editor-inline">
        <Picker label={index === 0 ? 'Elegir arma principal' : 'Elegir arma alternativa'} items={weapons} value={weapon.id}
          onChange={(id) => change({ ...weapon, id })} />
        <label className="editor-field">Refinamiento
          <select value={weapon.refinamiento ?? 'R1'} onChange={(event) => change({ ...weapon, refinamiento: event.target.value })}>
            {['R1', 'R2', 'R3', 'R4', 'R5'].map((rank) => <option key={rank}>{rank}</option>)}
          </select>
        </label>
      </div>
      <div className="editor-flags">
        {Object.entries(flags).map(([field, label]) =>
          <label key={field}><input type="checkbox" checked={Boolean(weapon[field])}
            onChange={(event) => change({ ...weapon, [field]: event.target.checked })} /> {label}</label>,
        )}
      </div>
    </div>} />
  </section>
}

function TeamSupports({ team, onChange, catalog }) {
  const [main, ...alternatives] = team.supports
  const canChangeMain = team.pivot !== 2

  const fields = (support, update, label, disabled = false) => {
    const excluded = new Set([
      ...team.pair.map(({ id }) => id),
      ...team.supports.filter((entry) => entry !== support).map(({ id }) => id),
    ])
    return <div className="editor-fields">
      <Picker label={label} items={catalog.people.filter(({ id }) => !excluded.has(id))}
        value={support.id} disabled={disabled} onChange={(id) => update({ id, sets: [] })} />
      <SetRows value={support.sets} catalog={catalog.sets} adaptive
        onChange={(sets) => update({ ...support, sets })} />
    </div>
  }

  return <fieldset className="editor-team-role editor-supports" data-role="support">
      <legend>Apoyo principal</legend>
      {main ? fields(main, (next) => onChange([next, ...alternatives]), 'Elegir apoyo principal', !canChangeMain) : (
        <Picker label="Elegir apoyo principal" items={catalog.people.filter(({ id }) => !team.pair.some((member) => member.id === id))}
          onChange={(id) => onChange([{ id, sets: [] }])} />
      )}
    {main?.id && <details className="editor-support-alternatives" onToggle={(event) => {
      const panel = event.currentTarget
      if (panel.open) revealEditorPanel(panel.firstElementChild, panel)
    }}>
      <summary>Apoyos alternativos <span>{alternatives.length}</span></summary>
      <OrderedRows items={alternatives} onChange={(next) => onChange([main, ...next])}
        addLabel="Añadir alternativa" add={() => ({ id: null, sets: [] })}
        render={(support, update) => fields(support, update, 'Elegir apoyo alternativo')} />
    </details>}
  </fieldset>
}

function TeamForm({ value, onChange, catalog, characterId }) {
  const roleGroup = useId()
  const names = new Map(catalog.people.map(({ id, name }) => [id, name]))
  return <OrderedRows items={value} onChange={onChange} addLabel="Añadir dúo"
    add={() => initialTeam(characterId)}
    rowTitle={(team, index) => {
      const title = teamTitle(team, names)
      const [main, sub] = team.pair
      return <span className="editor-row-description">
        <small>Equipo {index + 1}</small>
        <strong>{title || 'Completa el dúo'}</strong>
        <span>DPS principal {names.get(main?.id) ?? 'pendiente'} · Sub-DPS {names.get(sub?.id) ?? 'pendiente'}</span>
      </span>
    }}
    render={(team, change) => <div className="editor-fields">
      <label className="editor-field">Título del equipo
        <input value={team.title ?? teamTitle(team, names)} placeholder="Nombres del dúo"
          onChange={(event) => change({ ...team, title: event.target.value })} />
      </label>
      <fieldset className="editor-role-picker">
        <legend>Papel del personaje de la ficha</legend>
        <div className="editor-role-options">
          {[
            ['main', 'DPS principal'],
            ['sub', 'Sub-DPS'],
            ['support', 'Apoyo'],
          ].map(([role, label], pivot) => (
            <label key={role} data-role={role}>
              <input type="radio" name={roleGroup} checked={team.pivot === pivot}
                onChange={() => change(changeTeamRole(team, pivot))} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="editor-team-pair">{team.pair.map((member, position) => <fieldset className="editor-team-role" data-role={position === 0 ? 'main' : 'sub'} key={position}>
        <legend>{position === 0 ? 'DPS principal' : 'Sub-DPS'}</legend>
        <Picker label="Elegir integrante" items={catalog.people} value={member.id}
          disabled={position === team.pivot} onChange={(id) => {
            const pair = team.pair.map((item, slot) => position === slot ? { id, sets: [] } : item)
            change({ ...team, pair })
          }} />
        <SetRows value={member.sets} catalog={catalog.sets} adaptive
          onChange={(sets) => change({ ...team, pair: team.pair.map((item, slot) => position === slot ? { ...item, sets } : item) })} />
      </fieldset>)}
        <TeamSupports team={team} onChange={(supports) => change({ ...team, supports })} catalog={catalog} />
      </div>
    </div>} />
}

async function editorRequest(options, session, endpoint = session ? '/api/build-editor' : '/__build-editor/data') {
  const send = () => fetch(endpoint, {
    ...options,
    headers: {
      ...options?.headers,
      ...(session && { Authorization: `Bearer ${session.access_token}` }),
    },
  })
  let response = await send()
  if (response.status === 401 && session?.refresh_token) {
    const renewed = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: supabaseKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    })
    if (renewed.ok) {
      Object.assign(session, await renewed.json())
      response = await send()
    }
  }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error)
  return data
}

function CharacterList({ people, selected, disabled, onSelect }) {
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const match = normalize(query.trim())
  const results = people.filter(({ name }) => normalize(name).includes(match))
  return <aside className="editor-roster" data-expanded={expanded} aria-labelledby="editor-roster-title">
    <div className="editor-roster-heading">
      <h2 id="editor-roster-title">Personajes</h2>
      <button type="button" className="editor-roster-toggle" aria-expanded={expanded}
        aria-controls="editor-roster-results" onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Ocultar lista' : 'Elegir personaje'}
      </button>
    </div>
    <div className="editor-roster-content" id="editor-roster-results">
      <label className="editor-roster-search">
        <span>Buscar personaje</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <ul className="editor-roster-list">
        {results.map(({ id, name, icon }) => <li key={id}>
          <button type="button" aria-current={id === selected ? 'true' : undefined} disabled={disabled}
            onClick={() => {
              if (id !== selected && !onSelect(id)) return
              setExpanded(false)
              if (expanded) document.getElementById('editor-document-title')?.focus()
            }}>
            <span className="editor-roster-avatar" aria-hidden="true">
              {icon && <img src={icon} alt="" width="32" height="32" loading="lazy"
                onError={(event) => { event.currentTarget.hidden = true }} />}
            </span>
            {name}
          </button>
        </li>)}
      </ul>
      {!results.length && <p role="status">No hay personajes con ese nombre.</p>}
    </div>
  </aside>
}

function ThemeSelect({ value, onChange }) {
  return <label className="editor-theme">
    <span>Tema</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="system">Sistema</option>
      <option value="light">Claro</option>
      <option value="dark">Oscuro</option>
    </select>
  </label>
}

function AccountBadge({ session, onSignOut, disabled }) {
  const email = session?.user?.email
  if (!session) return <footer className="editor-account"><span>Editor local</span></footer>
  const fullName = session.user?.user_metadata?.full_name
  const name = (typeof fullName === 'string' && fullName.trim()) || email?.split('@')[0] || 'Cuenta del editor'
  const initials = name.split(/[\s._-]+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return <footer className="editor-account" aria-label="Cuenta activa">
    <span className="editor-account-avatar" aria-hidden="true">{initials}</span>
    <div className="editor-account-details">
      <strong>{name}</strong>
      {email && <span>{email}</span>}
      <button type="button" disabled={disabled} onClick={onSignOut}>Cerrar sesión</button>
    </div>
  </footer>
}

function Editor({ session, onSignOut, themeControl }) {
  const [catalog, setCatalog] = useState(null)
  const [data, setData] = useState(null)
  const [characterId, setCharacterId] = useState(null)
  const [tab, setTab] = useState('ecos')
  const [preview, setPreview] = useState('closed')
  const [draft, setDraft] = useState(null)
  const [fresh, setFresh] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const [costError, setCostError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [section, setSection] = useState('builds')
  const [homeDirty, setHomeDirty] = useState(false)
  const home = section === 'home'
  const bannerRequest = useCallback((options) => editorRequest(options, session, '/api/home-banners'), [session])
  useEffect(() => {
    Promise.all([loadCatalog(), editorRequest(undefined, session)]).then(([source, persisted]) => {
      setCatalog(source)
      setData(persisted)
    }).catch((error) => setLoadError(error.message || 'No se pudo abrir el editor o cargar Encore.'))
  }, [session])
  useEffect(() => {
    if (!dirty && !homeDirty) return undefined
    const stop = (event) => event.preventDefault()
    window.addEventListener('beforeunload', stop)
    return () => window.removeEventListener('beforeunload', stop)
  }, [dirty, homeDirty])

  const open = (id, empty = false) => {
    if (dirty && !window.confirm('¿Descartar los cambios sin guardar?')) return false
    setCharacterId(id)
    setPreview('closed')
    if (empty || !characterId) setTab('ecos')
    setFresh(empty)
    setDraft(draftFrom(data.builds[id] ?? {}, id, { fresh: empty }))
    setDirty(empty)
    setStatus('')
    setCostError('')
    return true
  }
  const update = (change) => {
    setDraft((current) => ({ ...current, ...change }))
    setDirty(true)
    setStatus('')
    setCostError('')
  }
  const character = catalog?.characters.find(({ Id }) => Id === characterId)
  const position = catalog?.people.findIndex(({ id }) => id === characterId)
  const previous = position > 0 ? catalog.people[position - 1] : null
  const next = position >= 0 ? catalog.people[position + 1] : null
  const publishedOn = data?.builds[characterId]?.fechaActualizacion
  const build = draft && toBuild(draft, catalog.people)
  function showPreview(mode) {
    setPreview(mode)
    requestAnimationFrame(() => document.getElementById(mode === 'closed' ? 'editor-preview-trigger' : 'editor-preview-title')?.focus())
  }
  function returnToBuilds() {
    if (dirty && !window.confirm('¿Descartar los cambios sin guardar?')) return
    setCharacterId(null)
    setDraft(null)
    setDirty(false)
    setPreview('closed')
    setStatus('')
    setCostError('')
  }
  const save = async () => {
    const invalidCosts = Object.values(draft.costs).some(({ rows }) => rows.some(({ name }) => !name))
    const secondCost = draft.costs[secondaryCost4]
    const incompleteCost4 = secondCost && (!draft.costs[4].rows.length || !secondCost.rows.length)
    const error = incompleteCost4 ? 'Añade una estadística en cada bloque de coste 4.'
      : invalidCosts ? 'Selecciona todas las estadísticas principales añadidas.' : validateBuild(build, characterId)
    if (error) {
      if (invalidCosts || incompleteCost4) {
        setTab('ecos')
        setPreview('closed')
        setCostError(error)
      }
      setStatus(error)
      return
    }
    setSaving(true)
    setStatus('')
    try {
      const persisted = await editorRequest({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId, build, fresh, revision: data.revisions[characterId] ?? null }),
      }, session)
      setData(persisted)
      setDirty(false)
      setFresh(false)
      setStatus(session ? 'Ficha publicada.' : 'Ficha guardada.')
    } catch (error) {
      setStatus(error.message || 'No se pudo guardar la ficha.')
    } finally {
      setSaving(false)
    }
  }
  return <main className="build-editor editor-dashboard">
    <header className="editor-header">
      <h1>Tacet Builds <span>Editor</span></h1>
      <div className="editor-header-actions">
        {themeControl}
        <a href="/">Ver sitio</a>
      </div>
    </header>
    {loadError && <p role="alert">{loadError}</p>}
    {!catalog && !loadError && <p role="status">Cargando catálogo de Encore…</p>}
    <div className="editor-panel">
      <div className="editor-sidebar">
        <nav aria-label="Secciones del editor" className="editor-primary-nav">
          <button type="button" aria-current={!home ? 'page' : undefined} disabled={saving} onClick={() => {
            if (home) setSection('builds')
            else returnToBuilds()
          }}>Builds</button>
          {session && <button type="button" aria-current={home ? 'page' : undefined} disabled={saving}
            onClick={() => setSection('home')}>Inicio</button>}
        </nav>
        {catalog && <div className="editor-sidebar-roster" hidden={home}>
          <CharacterList people={catalog.people} selected={characterId} onSelect={open} disabled={saving} />
        </div>}
        <AccountBadge session={session} disabled={saving} onSignOut={() => {
          if (!(dirty || homeDirty) || window.confirm('¿Descartar los cambios sin guardar?')) onSignOut()
        }} />
      </div>
      {session && catalog && <HomeBannerEditor active={home} people={catalog.people} characters={catalog.characters}
        request={bannerRequest} dirty={homeDirty} setDirty={setHomeDirty} />}
      {catalog && (
      <div className="editor-main" hidden={home}>
        <div className="editor-toolbar">
          <div className="editor-document">
            <h2 id="editor-document-title" tabIndex={-1}>{character?.Name ?? 'Builds'}</h2>
            {publishedOn && <p>{session ? 'Última publicación' : 'Última actualización'}{' '}
              <time dateTime={publishedOn}>{publishedOn.split('-').reverse().join('/')}</time>
            </p>}
          </div>
          {draft && <div className="editor-toolbar-actions">
            <p id="editor-save-status" className="editor-status" data-error={Boolean(status && dirty)} role="status">
              {status || (saving ? (session ? 'Publicando…' : 'Guardando…') : dirty
                ? (session ? 'Cambios sin publicar' : 'Cambios sin guardar') : 'Al día')}
            </p>
            <button id="editor-preview-trigger" type="button" aria-expanded={preview !== 'closed'}
              aria-controls={preview !== 'closed' ? 'editor-preview' : undefined}
              onClick={() => showPreview(preview === 'closed' ? 'open' : 'closed')}>
              {preview === 'closed' ? 'Ver vista previa' : 'Volver a editar'}
            </button>
            <button type="button" className="editor-primary" disabled={!dirty || saving} onClick={save}>
              {session ? 'Publicar ficha' : 'Guardar ficha'}
            </button>
          </div>}
        </div>
        {!draft && <p className="editor-empty">Elige un personaje para abrir su ficha.</p>}
        {draft && <>
          <div className="editor-workspace" data-section={tab} data-preview={preview}>
            <section className="editor-editing" aria-label="Formulario de la ficha">
              <div className="editor-section-heading">
                <h2 id="editor-edit-title" tabIndex={-1}>Editar ficha</h2>
              </div>
              <div className="editor-sheet-actions">
                <label className="editor-preparation">
                  <input type="checkbox" checked={draft.enPreparacion} disabled={saving}
                    onChange={(event) => update({ enPreparacion: event.target.checked })} /> Ficha en preparación
                </label>
                <button type="button" disabled={saving} onClick={() => {
                  if (dirty || window.confirm('¿Empezar esta ficha desde cero?')) open(characterId, true)
                }}>Empezar desde cero</button>
              </div>
              <div className="editor-sequential" role="group" aria-label="Navegación de personajes">
                <button type="button" disabled={saving || !previous} onClick={() => open(previous.id)}>Personaje anterior</button>
                <button type="button" disabled={saving || !next} onClick={() => open(next.id)}>Personaje siguiente</button>
              </div>
              <nav className="editor-tabs" aria-label="Secciones de la ficha">
                {tabs.map(([id, label]) => (
                  <button type="button" key={id} data-section={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
                    {label}
                    {id !== 'ecos' && <span className="editor-tab-count">{draft[id].length}</span>}
                  </button>
                ))}
              </nav>
              <fieldset className="editor-form" aria-label={tabs.find(([id]) => id === tab)[1]}
                aria-describedby={status && dirty ? 'editor-save-status' : undefined}
                disabled={saving} key={`${characterId}-${tab}`}>
              {tab === 'ecos' && <EchoForm draft={draft} update={update} catalog={catalog} costError={costError} />}
              {tab === 'armas' && <WeaponsForm value={draft.armas} onChange={(armas) => update({ armas })} catalog={catalog} character={character} />}
              {tab === 'equipos' && <TeamForm value={draft.equipos} onChange={(equipos) => update({ equipos })} catalog={catalog} characterId={characterId} />}
              </fieldset>
            </section>
            {preview !== 'closed' && <aside id="editor-preview" className="editor-preview" aria-labelledby="editor-preview-title">
              <div className="editor-section-heading">
                <h2 id="editor-preview-title" tabIndex={-1}>Vista previa</h2>
                <div className="editor-preview-actions">
                  <button type="button" className="editor-pin-preview" onClick={() => showPreview(preview === 'pinned' ? 'open' : 'pinned')}>
                    {preview === 'pinned' ? 'Ver a todo el ancho' : 'Fijar al lado'}
                  </button>
                </div>
              </div>
              <BuildSections key={characterId} tab={tab} build={previewBuild(build)} characters={catalog.characters}
                characterId={characterId} personalWeaponId={data.builds._armaPersonal?.[characterId]} />
            </aside>}
          </div>
        </>}
      </div>)}
    </div>
  </main>
}

function PrivateEditor({ themeControl }) {
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  if (session) return <Editor session={session} themeControl={themeControl} onSignOut={() => {
    fetch(`${supabaseUrl}/auth/v1/logout?scope=local`, {
      method: 'POST',
      headers: { apikey: supabaseKey, Authorization: `Bearer ${session.access_token}` },
    }).catch(() => {})
    setSession(null)
  }} />
  const configured = Boolean(supabaseUrl && supabaseKey)

  async function signIn(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setPending(true)
    try {
      const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      })
      if (!response.ok) throw new Error('No se pudo iniciar sesión. Revisa tus credenciales.')
      setSession(await response.json())
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  return <main className="build-editor editor-access">
    <header className="editor-header">
      <h1>Tacet Builds <span>Editor</span></h1>
      <div className="editor-header-actions">{themeControl}<a href="/">Ver sitio</a></div>
    </header>
    {configured ? <form className="editor-form editor-sign-in" onSubmit={signIn}>
      <h2>Iniciar sesión</h2>
      <label>Correo <input name="email" type="email" autoComplete="username" required /></label>
      <label>Contraseña <input name="password" type="password" autoComplete="current-password" required /></label>
      <button type="submit" className="editor-primary" disabled={pending}>{pending ? 'Entrando…' : 'Iniciar sesión'}</button>
      {error && <p role="alert">{error}</p>}
    </form> : <p role="status">El editor en vivo aún no está configurado.</p>}
  </main>
}

function EditorApp() {
  const [choice, setChoice] = useState(() => document.documentElement.dataset.editorThemeChoice ?? 'system')
  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const root = document.documentElement
    const apply = () => {
      root.dataset.editorThemeChoice = choice
      root.dataset.editorTheme = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice
      root.style.colorScheme = root.dataset.editorTheme
    }
    apply()
    if (choice !== 'system') return undefined
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [choice])

  const themeControl = <ThemeSelect value={choice} onChange={(value) => {
    setChoice(value)
    try {
      localStorage.setItem('tacet-builds:editor-theme', value)
    } catch {
      // El tema sigue disponible durante la sesión.
    }
  }} />
  return import.meta.env.DEV ? <Editor themeControl={themeControl} /> : <PrivateEditor themeControl={themeControl} />
}

createRoot(document.getElementById('editor-root')).render(<EditorApp />)
