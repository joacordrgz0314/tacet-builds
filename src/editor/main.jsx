import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import BuildSections from '../components/BuildSections.jsx'
import HomeBannerEditor from './HomeBannerEditor.jsx'
import Picker, { normalize, Picture, revealEditorPanel } from './Picker.jsx'
import { supabaseKey, supabaseUrl } from '../build-catalog.js'
import { catalogFromSnapshot, createCatalogResource, loadEchoChoices, loadWeaponChoices, mainStats, subStats } from './catalog.js'
import { useEditorCharacters } from './use-editor-characters.js'
import { costSlots, mainStatRules, secondaryCost4, slotCost, validateDraftMainStats } from './main-stats.js'
import { changeTeamRole, draftFrom, maxWeapons, previewBuild, teamTitle, toBuild, validateBuild } from './model.js'
import '../styles.css'
import './editor.css'

const tabs = [['ecos', 'Ecos', '◈'], ['armas', 'Armas', '⚔︎'], ['equipos', 'Equipos', '▦']]
const initialTeam = (id) => ({ pivot: 0, pair: [{ id, sets: [] }, { id: null, sets: [] }], supports: [] })
const emptyWeaponPreview = new Map()
const emptyEchoPreview = { sets: new Map(), echoes: new Map() }

function CatalogStatus({ state, label, retry }) {
  if (state.status === 'ready') return null
  return <div className="editor-help editor-sequential">
    <span role="status">{state.status === 'error'
      ? `Encore no pudo completar el catálogo de ${label}.`
      : `Cargando catálogo de ${label}…`}</span>
    {state.status === 'error' && <> <button type="button" onClick={retry}>Reintentar</button></>}
  </div>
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
              <button type="button" className="editor-danger" aria-label={`Quitar opción ${index + 1}`} onClick={() => remove(index)}>×</button>
            </div>
          </div>
        )
      })}
      {add && items.length < limit && <button type="button" className="editor-add" onClick={append}>{addLabel}</button>}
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
        disabled={!catalog.length} savedLabel={entry.id ? `Set #${entry.id}` : undefined}
        onChange={(id) => update({ ...entry, id })} />
      <Pieces value={entry.piezas} onChange={(piezas) => update({ ...entry, piezas })} />
    </div>} />
}

function EchoCombination({ value, update, catalog }) {
  return <div className="editor-fields editor-echo-combination">
    <div className="editor-echo-principal">
      <Picker label="Elegir eco principal" items={catalog.echoes} value={value.ecoPrincipal}
        disabled={!catalog.echoes.length} savedLabel={value.ecoPrincipal ? `Eco #${value.ecoPrincipal}` : undefined}
        onChange={(ecoPrincipal) => update({ ...value, ecoPrincipal })} />
      {value.ecoPrincipal && <button type="button" className="editor-danger" onClick={() => update({ ...value, ecoPrincipal: undefined })}>Quitar eco</button>}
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
  return <div className="editor-echo-layout">
    <section className="editor-echo-group editor-echo-main">
      <h3>Eco principal y sets</h3>
      <p className="editor-help">Elige un eco y hasta cinco piezas de set. Puedes repartir las piezas entre varios sets.</p>
      <EchoCombination value={ecos} update={updateEcho} catalog={catalog} />
    </section>
    <details className="editor-echo-group editor-echo-alternatives">
      <summary>
        <span>Combinaciones alternativas</span>
        <span className="editor-echo-count">{ecos.alternativas?.length ?? 0}</span>
      </summary>
      <OrderedRows items={ecos.alternativas ?? []} onChange={(alternativas) => updateEcho({ ...ecos, alternativas })}
        addLabel="Añadir combinación" add={() => ({ sets: [] })}
        render={(item, change) => <EchoCombination value={item} update={change} catalog={catalog} />} />
    </details>
    <section className="editor-echo-group editor-echo-primary-stats">
      <h3 ref={costHeading} tabIndex={-1}>Estadísticas principales</h3>
      {costError && <p className="editor-inline-error" role="alert">{costError}</p>}
      <p className="editor-help">Añade la estadística recomendada para cada coste e indica cuántos ecos la deben llevar.</p>
      <div className="editor-cost-grid">{costSlots.map((key) => {
        const entry = costs[key]
        if (!entry) return null
        const second = key === secondaryCost4
        const cost = slotCost(key)
        const change = (next) => update({ costs: { ...costs, [key]: next } })
        return <div className="editor-cost" data-cost={cost} key={key}>
          <h4>{second ? 'Segundo coste 4' : `Coste ${cost}`}</h4>
          <OrderedRows items={entry.rows} onChange={(rows) => change({ ...entry, rows })} addLabel="Añadir estadística"
            add={() => ({ name: '', quantity: 1 })}
            render={(stat, setStat) => <div className="editor-inline editor-stat-row">
              <Picker label="Elegir estadística principal"
                items={stat.name && !mainStats[cost].some(({ id }) => id === stat.name)
                  ? [...mainStats[cost], { id: stat.name, name: stat.name }] : mainStats[cost]}
                value={stat.name}
                onChange={(name) => setStat({ ...stat, name })} />
              <Pieces label="Ecos" max={mainStatRules[cost].max} value={stat.quantity}
                onChange={(quantity) => setStat({ ...stat, quantity })} />
            </div>} />
          {key === 4 && !costs[secondaryCost4] && <button type="button" className="editor-cost-action" onClick={() =>
            update({ costs: { ...costs, [secondaryCost4]: { rows: [{ name: '', quantity: 1 }], note: '' } } })
          }>Añadir segundo coste 4</button>}
          {second && <button type="button" className="editor-cost-action editor-danger" onClick={() => {
            const next = { ...costs }
            delete next[secondaryCost4]
            update({ costs: next })
          }}>Quitar segundo coste 4</button>}
        </div>
      })}</div>
    </section>
    <section className="editor-echo-group editor-echo-substats"><h3>Subestadísticas</h3>
      <OrderedRows items={ecos.subestadisticas ?? []} onChange={(subestadisticas) => updateEcho({ ...ecos, subestadisticas })}
        addLabel="Añadir subestadística" limit={subStats.length} add={() => ({ nombre: '', valor: '' })}
        render={(stat, change) => <div className="editor-inline">
          <Picker label="Elegir subestadística" items={subStats} value={stat.nombre}
            onChange={(nombre) => change({ ...stat, nombre, iconKey: subStats.find(({ id }) => id === nombre).key })} />
          <label className="editor-field">Objetivo (opcional)<input placeholder="70%" value={stat.valor ?? ''}
            onChange={(event) => change({ ...stat, valor: event.target.value })} /></label>
        </div>} />
    </section>
    <label className="editor-field editor-echo-group editor-echo-note">Nota de Ecos (opcional)
      <textarea rows={2} value={ecos.nota ?? ''} onChange={(event) => updateEcho({ ...ecos, nota: event.target.value })} />
    </label>
  </div>
}

function WeaponsForm({ value, onChange, catalog, character }) {
  const expected = character?.referenceWeaponType
  const weapons = catalog.weapons.filter(({ type }) => expected == null || type == null || type === expected)
  const flags = { bp: 'BP', f2p: 'F2P', permanente: 'Permanente' }
  return <section className="editor-weapon-block" aria-label="Orden de armas">
    <OrderedRows items={value} onChange={onChange} limit={maxWeapons} addLabel="Añadir arma" initiallyOpen={false}
    add={catalog.degraded ? undefined : () => ({ id: null, refinamiento: 'R1' })}
    rowTitle={(weapon, index) => {
      const item = catalog.weapons.find(({ id }) => id === weapon.id)
      const label = index === 0 ? 'Arma principal' : `Alternativa ${index}`
      return <span className="editor-weapon-row" data-primary={index === 0}>
        <span className="editor-weapon-icon" aria-hidden="true"><Picture item={item} /></span>
        <span className="editor-weapon-name">
          <small>{label}</small>
          <strong>{item?.name ?? (weapon.id ? `Arma #${weapon.id}` : 'Elige un arma')}</strong>
          {item?.rarity > 0 && <span className={`build-stars rarity-${item.rarity}`} role="img"
            aria-label={`${item.rarity} estrellas`}>{'★'.repeat(item.rarity)}</span>}
        </span>
        <span className="editor-weapon-tags">
          <span className="editor-weapon-rank">{weapon.refinamiento ?? 'R1'}</span>
          {Object.entries(flags).filter(([field]) => weapon[field]).map(([field, marker]) =>
            <span key={field} data-flag={field}>{marker}</span>,
          )}
        </span>
      </span>
    }}
    render={(weapon, change, index) => <div className="editor-fields editor-weapon-fields">
      <div className="editor-weapon-controls">
        <Picker label={index === 0 ? 'Elegir arma principal' : 'Elegir arma alternativa'} items={weapons} value={weapon.id}
          disabled={catalog.degraded || !weapons.length} savedLabel={weapon.id ? `Arma #${weapon.id}` : undefined}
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
        value={support.id} disabled={disabled || catalog.degraded}
        savedLabel={support.id ? `Personaje #${support.id}` : undefined} onChange={(id) => update({ id, sets: [] })} />
      <SetRows value={support.sets} catalog={catalog.sets} adaptive
        onChange={(sets) => update({ ...support, sets })} />
    </div>
  }

  return <>
    <fieldset className="editor-team-role" data-role="support">
      <legend>Apoyo principal</legend>
      {main ? fields(main, (next) => onChange([next, ...alternatives]), 'Elegir apoyo principal', !canChangeMain) : (
        <Picker label="Elegir apoyo principal" items={catalog.people.filter(({ id }) => !team.pair.some((member) => member.id === id))}
          disabled={catalog.degraded} onChange={(id) => onChange([{ id, sets: [] }])} />
      )}
    </fieldset>
    {main?.id && <details className="editor-support-alternatives" data-role="support"
      style={{ '--editor-support-count': Math.max(1, alternatives.length) }} onToggle={(event) => {
      const panel = event.currentTarget
      if (panel.open) revealEditorPanel(panel.firstElementChild, panel)
    }}>
      <summary><span>Apoyos alternativos</span><span className="editor-team-count">{alternatives.length}</span></summary>
      <OrderedRows items={alternatives} onChange={(next) => onChange([main, ...next])}
        addLabel="Añadir alternativa" add={catalog.degraded ? undefined : () => ({ id: null, sets: [] })}
        render={(support, update) => fields(support, update, 'Elegir apoyo alternativo')} />
    </details>}
  </>
}

function TeamForm({ value, onChange, catalog, characterId }) {
  const roleGroup = useId()
  const names = new Map(catalog.people.map(({ id, name }) => [id, name]))
  const people = new Map(catalog.people.map((person) => [person.id, person]))
  return <OrderedRows items={value} onChange={onChange} addLabel="Añadir dúo"
    add={catalog.degraded ? undefined : () => initialTeam(characterId)}
    rowTitle={(team, index) => {
      const title = teamTitle(team, names)
      const [main, sub] = team.pair
      const [support, ...alternatives] = team.supports
      return <span className="editor-team-summary">
        <span className="editor-team-identity">
          <small>Equipo {index + 1}</small>
          <strong>{title || 'Completa el dúo'}</strong>
        </span>
        <span className="editor-team-members">
          {[
            ['main', 'DPS principal', main],
            ['sub', 'Sub-DPS', sub],
            ['support', 'Apoyo', support],
          ].map(([role, label, member]) => (
            <span key={role} className="editor-team-member" data-role={role}>
              <span className="editor-team-portrait" aria-hidden="true"><Picture item={people.get(member?.id)} /></span>
              <span className="editor-team-member-details">
                <small>{label}{role === 'support' && alternatives.length > 0 && ` +${alternatives.length}`}</small>
                  <span>{names.get(member?.id) ?? (member?.id ? `Personaje #${member.id}` : 'Pendiente')}</span>
              </span>
            </span>
          ))}
        </span>
      </span>
    }}
    render={(team, change) => <div className="editor-fields editor-team-fields">
      <div className="editor-team-settings">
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
      </div>
      <div className="editor-team-pair">{team.pair.map((member, position) => <fieldset className="editor-team-role" data-role={position === 0 ? 'main' : 'sub'} key={position}>
        <legend>{position === 0 ? 'DPS principal' : 'Sub-DPS'}</legend>
        <Picker visiblePortraits label="Elegir integrante" items={catalog.people} value={member.id}
          savedLabel={member.id ? `Personaje #${member.id}` : undefined}
          disabled={catalog.degraded || position === team.pivot} onChange={(id) => {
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
  const [requestedPortraits, setRequestedPortraits] = useState(() => new Set())
  const list = useRef(null)
  const canObserve = typeof IntersectionObserver !== 'undefined'
  const match = normalize(query.trim())
  const results = people.filter(({ name }) => normalize(name).includes(match))

  const requestPortraits = useCallback((urls) => {
    setRequestedPortraits((current) => {
      const missing = urls.filter((url) => !current.has(url))
      return missing.length ? new Set([...current, ...missing]) : current
    })
  }, [])

  useLayoutEffect(() => {
    if (!canObserve) return undefined
    const root = list.current
    // Distingue tocar el borde del listado de tener un área visible.
    const observer = new IntersectionObserver((entries) => {
      const urls = []
      for (const { isIntersecting, intersectionRect, target } of entries) {
        if (!isIntersecting || intersectionRect.height === 0 || !root.contains(target)) continue
        observer.unobserve(target)
        urls.push(target.dataset.portrait)
      }
      if (urls.length) requestPortraits(urls)
    }, { root, threshold: Number.EPSILON })
    root.querySelectorAll('img[data-portrait]:not([src])').forEach((image) => observer.observe(image))
    return () => observer.disconnect()
  }, [canObserve, expanded, match, people, requestPortraits])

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
        <span className="editor-search-field">
          <span className="editor-search-icon" aria-hidden="true" />
          <input type="search" placeholder="Nombre del personaje" value={query} onChange={(event) => setQuery(event.target.value)} />
        </span>
      </label>
      <ul className="editor-roster-list" ref={list}>
        {results.map(({ id, name, icon }) => <li key={id}>
          <button type="button" aria-current={id === selected ? 'true' : undefined} disabled={disabled}
            onFocus={canObserve && icon ? () => requestPortraits([icon]) : undefined}
            onClick={() => {
              if (!onSelect(id)) return
              setExpanded(false)
              if (expanded) document.getElementById('editor-document-title')?.focus()
            }}>
            <span className="editor-roster-avatar" aria-hidden="true">
              {icon && <img data-portrait={icon}
                src={!canObserve || requestedPortraits.has(icon) ? icon : undefined}
                alt="" width="32" height="32" loading={canObserve ? undefined : 'lazy'}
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
  const [data, setData] = useState(null)
  const [publicationEnabled, setPublicationEnabled] = useState(import.meta.env.DEV)
  const authorized = Boolean(data)
  const { snapshot, degraded, checking, issue, refresh } = useEditorCharacters(authorized)
  const peopleCatalog = useMemo(() => snapshot ? catalogFromSnapshot(snapshot) : null, [snapshot])
  const [armory] = useState(() => createCatalogResource(loadWeaponChoices))
  const [sonata] = useState(() => createCatalogResource(loadEchoChoices))
  const weaponsState = useSyncExternalStore(armory.subscribe, armory.getSnapshot)
  const echoesState = useSyncExternalStore(sonata.subscribe, sonata.getSnapshot)
  const catalog = useMemo(() => ({
    people: peopleCatalog?.people ?? [],
    characters: peopleCatalog?.characters ?? [],
    degraded,
    weapons: weaponsState.data?.weapons ?? [],
    echoes: echoesState.data?.echoes ?? [],
    sets: echoesState.data?.sets ?? [],
  }), [peopleCatalog, degraded, weaponsState.data, echoesState.data])
  const roster = useMemo(() => {
    if (!data) return []
    const known = new Set(catalog.people.map(({ id }) => id))
    const existing = Object.keys(data.builds).filter((id) => /^[1-9]\d*$/.test(id)).map(Number)
    const available = degraded ? catalog.people.filter(({ id }) => Object.hasOwn(data.builds, id)) : catalog.people
    return [...available, ...existing.filter((id) => !known.has(id)).map((id) => ({ id, name: `Personaje #${id}` }))]
  }, [catalog.people, data, degraded])
  const [characterId, setCharacterId] = useState(null)
  const [tab, setTab] = useState('ecos')
  const [preview, setPreview] = useState('closed')
  const [draft, setDraft] = useState(null)
  const [fresh, setFresh] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const [referenceWarnings, setReferenceWarnings] = useState([])
  const [costError, setCostError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [section, setSection] = useState('builds')
  const [homeDirty, setHomeDirty] = useState(false)
  const [homePublishing, setHomePublishing] = useState(false)
  const panel = useRef(null)
  const sectionScroll = useRef({ builds: 0, home: 0 })
  const home = section === 'home'
  const needsWeapons = Boolean(draft && !home && tab === 'armas')
  const bannerRequest = useCallback((options) => editorRequest(options, session, '/api/home-banners'), [session])
  useEffect(() => {
    let active = true
    editorRequest(undefined, session).then((persisted) => {
      if (![persisted?.builds, persisted?.revisions].every((record) =>
        record && typeof record === 'object' && !Array.isArray(record))) {
        throw new Error('No se pudieron verificar las fichas y sus revisiones.')
      }
      if (active) {
        setData(persisted)
        setPublicationEnabled(import.meta.env.DEV || persisted.canPublish === true)
      }
    }).catch((error) => {
      if (active) setLoadError(error.message || 'No se pudo abrir el editor.')
    })
    return () => { active = false }
  }, [session])
  useEffect(() => { if (authorized) sonata.load() }, [authorized, sonata])
  useEffect(() => {
    if (needsWeapons) armory.load()
  }, [armory, needsWeapons])
  useEffect(() => {
    if (!dirty && !homeDirty) return undefined
    const stop = (event) => event.preventDefault()
    window.addEventListener('beforeunload', stop)
    return () => window.removeEventListener('beforeunload', stop)
  }, [dirty, homeDirty])
  useLayoutEffect(() => {
    const layout = panel.current
    const area = layout?.querySelector('.editor-main:not([hidden])')
    if (!area) return undefined
    const toolbar = area.querySelector('.editor-toolbar')
    const measure = () => {
      layout.style.setProperty('--editor-scrollbar-width', `${area.offsetWidth - area.clientWidth}px`)
      area.style.setProperty('--editor-toolbar-height', `${toolbar?.offsetHeight ?? 0}px`)
    }
    measure()
    area.scrollTop = sectionScroll.current[section]
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(area)
    if (toolbar) observer.observe(toolbar)
    return () => observer.disconnect()
  }, [authorized, section])

  function switchSection(nextSection) {
    if (nextSection === section) return
    const area = panel.current?.querySelector('.editor-main:not([hidden])')
    sectionScroll.current[section] = area?.scrollTop ?? 0
    setSection(nextSection)
  }
  function resetBuildScroll() {
    sectionScroll.current.builds = 0
    const area = panel.current?.querySelector('.editor-build-main')
    if (area) area.scrollTop = 0
  }

  function revealBuildFocus({ currentTarget, target }) {
    if (!window.matchMedia('(max-width: 920px)').matches || target.closest('dialog[open]')) return
    const toolbar = currentTarget.querySelector('.editor-build-toolbar')
    if (!toolbar || toolbar.contains(target)) return
    const { top, bottom } = toolbar.getBoundingClientRect()
    if (top > 0 || bottom <= 0) return
    const covered = bottom - target.getBoundingClientRect().top
    if (covered > 0) window.scrollBy({ top: -Math.ceil(covered), behavior: 'instant' })
  }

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
    setReferenceWarnings([])
    if (!home) resetBuildScroll()
    return true
  }
  function selectCharacter(id) {
    if (id !== characterId && !open(id)) return false
    switchSection('builds')
    if (home && id !== characterId) resetBuildScroll()
    return true
  }
  function selectTab(id) {
    if (tab === id) return
    setTab(id)
    resetBuildScroll()
  }
  const update = (change) => {
    setDraft((current) => ({ ...current, ...change }))
    setDirty(true)
    setStatus('')
    setCostError('')
    setReferenceWarnings([])
  }
  const character = catalog?.characters.find(({ Id }) => Id === characterId)
  const position = roster.findIndex(({ id }) => id === characterId)
  const person = position >= 0 ? roster[position] : null
  const previous = position > 0 ? roster[position - 1] : null
  const next = position >= 0 ? roster[position + 1] : null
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
    resetBuildScroll()
  }
  const save = async () => {
    if (!publicationEnabled || degraded) return
    const invalidCosts = validateDraftMainStats(draft.costs)
    const error = invalidCosts || validateBuild(build, characterId)
    if (error) {
      if (invalidCosts) {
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
      const { ecos, armas, equipos, enPreparacion } = build
      const persisted = await editorRequest({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characterId, build: { ecos, armas, equipos, enPreparacion }, fresh,
          revision: data.revisions[characterId] ?? null,
        }),
      }, session)
      setData(persisted)
      setDirty(false)
      setFresh(false)
      setReferenceWarnings(persisted.warnings ?? [])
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
    <div className="editor-panel" ref={panel}>
      <div className="editor-sidebar" data-section={section}>
        <nav aria-label="Secciones del editor" className="editor-primary-nav">
          <button type="button" aria-current={!home ? 'page' : undefined} disabled={saving} onClick={() => {
            if (home) switchSection('builds')
            else returnToBuilds()
          }}><span className="editor-nav-icon" aria-hidden="true">▤</span>Builds</button>
          {session && <button type="button" aria-current={home ? 'page' : undefined} disabled={saving}
            onClick={() => switchSection('home')}><span className="editor-nav-icon" aria-hidden="true">⌂</span>Inicio</button>}
          {authorized && !publicationEnabled && <p className="editor-help" role="status">
            La publicación está deshabilitada en Preview. Puedes editar borradores y abrir su vista previa.
          </p>}
        </nav>
        {authorized && <div className="editor-sidebar-roster">
          <CharacterList people={roster} selected={characterId} onSelect={selectCharacter} disabled={saving} />
        </div>}
        <AccountBadge session={session} disabled={saving || homePublishing} onSignOut={() => {
          if (!(dirty || homeDirty) || window.confirm('¿Descartar los cambios sin guardar?')) onSignOut()
        }} />
      </div>
      {loadError && <p className="editor-main" role="alert">{loadError}</p>}
      {!authorized && !loadError && <p className="editor-main" role="status">Verificando acceso a las fichas…</p>}
      {session && authorized && <HomeBannerEditor active={home} people={catalog.people} characters={catalog.characters} degraded={degraded}
        publicationEnabled={publicationEnabled} request={bannerRequest} dirty={homeDirty} setDirty={setHomeDirty} setPublishing={setHomePublishing} />}
      {authorized && (
      <div className="editor-main editor-build-main" hidden={home} onFocus={revealBuildFocus}>
        <div className="editor-toolbar editor-build-toolbar">
          <div className="editor-document editor-character-document">
            {person?.icon && <span className="editor-document-portrait" aria-hidden="true"><Picture key={person.id} item={person} /></span>}
            <div className="editor-document-details">
              <h2 id="editor-document-title" tabIndex={-1}>
                {character?.Name ?? person?.name ?? (characterId ? `Personaje #${characterId}` : 'Builds')}
              </h2>
              <div className="editor-document-meta">
                {publishedOn && <p>{session ? 'Última publicación' : 'Última actualización'}{' '}
                  <time dateTime={publishedOn}>{publishedOn.split('-').reverse().join('/')}</time>
                </p>}
                {homePublishing && <p className="editor-status" data-state="busy" role="status">Publicando Inicio…</p>}
                {draft && <p id="editor-save-status" className="editor-status"
                  data-state={saving ? 'busy' : status ? (dirty ? 'error' : 'success') : (dirty ? 'draft' : 'clean')}
                  data-error={Boolean(status && dirty)} role="status">
                  {status || (saving ? (session ? 'Publicando…' : 'Guardando…') : dirty
                    ? (session ? 'Cambios sin publicar' : 'Cambios sin guardar') : 'Al día')}
                </p>}
              </div>
            </div>
          </div>
          {draft && <div className="editor-toolbar-actions">
            <button id="editor-preview-trigger" type="button" aria-expanded={preview !== 'closed'}
              aria-controls={preview !== 'closed' ? 'editor-preview' : undefined}
              onClick={() => showPreview(preview === 'closed' ? 'open' : 'closed')}>
              {preview === 'closed' ? 'Ver vista previa' : 'Volver a editar'}
            </button>
            <button type="button" className="editor-primary" disabled={!publicationEnabled || !dirty || saving || degraded} onClick={save}>
              {session ? 'Publicar ficha' : 'Guardar ficha'}
            </button>
          </div>}
        </div>
        {degraded && <div className="editor-help editor-sequential">
          <span role="status">{checking ? 'Consultando Personajes en Encore…' : issue === 'invalid'
            ? 'Encore devolvió datos incompletos o inválidos.' : 'Personajes de Encore no está disponible.'}
          {' '}{snapshot ? 'Se muestran datos desactualizados.' : 'Se muestran las fichas guardadas por ID.'}
          {' '}La publicación está en pausa.</span>
          <button type="button" disabled={checking || saving} onClick={refresh}>Reintentar</button>
        </div>}
        {!draft && <p className="editor-empty">Elige un personaje para abrir su ficha.</p>}
        {draft && <>
          <CatalogStatus state={tab === 'armas' ? weaponsState : echoesState}
            label={tab === 'armas' ? 'armas' : tab === 'ecos' ? 'ecos y sets' : 'sets'}
            retry={() => (tab === 'armas' ? armory : sonata).load(true)} />
          <div className="editor-workspace" data-section={tab} data-preview={preview}>
            <section className="editor-editing" aria-label="Formulario de la ficha">
              <div className="editor-sheet-heading">
                <h2 id="editor-edit-title" tabIndex={-1}>Editar ficha</h2>
                <div className="editor-sequential" role="group" aria-label="Navegación de personajes">
                  <button type="button" disabled={saving || !previous} onClick={() => open(previous.id)}>Personaje anterior</button>
                  <button type="button" disabled={saving || !next} onClick={() => open(next.id)}>Personaje siguiente</button>
                </div>
              </div>
              {referenceWarnings.length > 0 && <p className="editor-help" role="status">{referenceWarnings.join(' ')}</p>}
              <div className="editor-sheet-actions">
                <label className="editor-preparation">
                  <input type="checkbox" checked={draft.enPreparacion} disabled={saving}
                    onChange={(event) => update({ enPreparacion: event.target.checked })} /> Ficha en preparación
                </label>
                <button type="button" className="editor-danger" disabled={saving || degraded} onClick={() => {
                  if (dirty || window.confirm('¿Empezar esta ficha desde cero?')) open(characterId, true)
                }}>Empezar desde cero</button>
              </div>
              <nav className="editor-tabs" aria-label="Secciones de la ficha">
                {tabs.map(([id, label, icon]) => (
                  <button type="button" key={id} data-section={id} aria-pressed={tab === id} onClick={() => selectTab(id)}>
                    <span className="editor-tab-icon" aria-hidden="true">{icon}</span>
                    {label}
                    {id !== 'ecos' && <span className="editor-tab-count">{draft[id].length}</span>}
                  </button>
                ))}
              </nav>
              <fieldset className={`editor-form${tab === 'ecos' ? ' editor-echo-form' : ''}${tab === 'equipos' ? ' editor-team-form' : ''}`}
                aria-label={tabs.find(([id]) => id === tab)[1]}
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
                editorCatalogs={{
                  weapons: weaponsState.data?.preview ?? emptyWeaponPreview,
                  echoes: {
                    status: echoesState.status === 'idle' ? 'loading' : echoesState.status,
                    data: echoesState.data?.preview ?? emptyEchoPreview,
                  },
                }}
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
  return import.meta.env.DEV && !__TACET_EDITOR_DEMO__
    ? <Editor themeControl={themeControl} /> : <PrivateEditor themeControl={themeControl} />
}

createRoot(document.getElementById('editor-root')).render(<EditorApp />)
