import { useLayoutEffect, useRef, useState } from 'react'

export const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function Picture({ item, deferred = false }) {
  return item?.icon && <img src={deferred ? undefined : item.icon} data-portrait={deferred ? item.icon : undefined}
    alt="" loading={deferred ? undefined : 'lazy'} onError={(event) => { event.currentTarget.hidden = true }} />
}

function editorScrollArea(element) {
  const area = element?.closest('.editor-main')
  return area && getComputedStyle(area).overflowY === 'auto' ? area : null
}

function editorVisibleBounds(area) {
  const viewport = window.visualViewport
  const top = viewport?.offsetTop ?? 0
  const bottom = top + (viewport?.height ?? window.innerHeight)
  const left = viewport?.offsetLeft ?? 0
  const right = left + (viewport?.width ?? document.documentElement.clientWidth)
  const toolbar = area?.querySelector('.editor-toolbar')
  const bounds = area?.getBoundingClientRect()
  const toolbarBottom = toolbar && getComputedStyle(toolbar).position === 'sticky'
    ? toolbar.getBoundingClientRect().bottom
    : top
  return {
    top: Math.max(top, bounds?.top ?? top, toolbarBottom),
    bottom: Math.min(bottom, bounds?.bottom ?? bottom),
    left: Math.max(left, bounds?.left ?? left),
    right: Math.min(right, bounds ? bounds.left + area.clientWidth : right),
  }
}

export default function Picker({ label, items, value, onChange, disabled, inline, savedLabel, visiblePortraits }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [placement, setPlacement] = useState(null)
  const toggle = useRef(null)
  const input = useRef(null)
  const menu = useRef(null)
  const results = useRef(null)
  const [requestedPortraits, setRequestedPortraits] = useState(() => new Set())
  const observePortraits = visiblePortraits && typeof IntersectionObserver !== 'undefined'

  useLayoutEffect(() => {
    if (!open) return undefined
    input.current.focus({ preventScroll: true })
    if (inline) {
      revealEditorPanel(toggle.current, menu.current)
      return undefined
    }

    const viewport = window.visualViewport
    const area = editorScrollArea(toggle.current)
    function positionMenu() {
      const bounds = toggle.current.getBoundingClientRect()
      const visible = editorVisibleBounds(area ?? toggle.current.closest('.editor-main'))
      if (bounds.bottom <= visible.top || bounds.top >= visible.bottom) {
        setOpen(false)
        return
      }
      const above = bounds.top - visible.top - 12
      const below = visible.bottom - bounds.bottom - 12
      const chrome = menu.current.offsetHeight - results.current.offsetHeight
      const rootSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
      const preferred = chrome + Math.min(results.current.scrollHeight, window.innerHeight * 0.4, rootSize * 18)
      const up = below < preferred && above > below
      const height = Math.max(0, Math.floor((up ? above : below) - chrome))
      const width = Math.max(0, Math.min(448, Math.max(288, bounds.width), visible.right - visible.left - 12))
      const offset = Math.min(Math.max(bounds.left, visible.left + 6), visible.right - 6 - width) - bounds.left
      setPlacement((previous) => previous?.up === up && previous.height === height &&
        previous.width === width && previous.offset === offset ? previous : { up, height, width, offset })
    }

    positionMenu()
    window.addEventListener('resize', positionMenu)
    window.addEventListener('scroll', positionMenu, { passive: true })
    area?.addEventListener('scroll', positionMenu, { passive: true })
    viewport?.addEventListener('resize', positionMenu)
    viewport?.addEventListener('scroll', positionMenu)
    return () => {
      window.removeEventListener('resize', positionMenu)
      window.removeEventListener('scroll', positionMenu)
      area?.removeEventListener('scroll', positionMenu)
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
  const selectedName = selected?.name ?? savedLabel ?? label
  useLayoutEffect(() => {
    if (!open || !observePortraits) return undefined
    const root = results.current
    const observer = new IntersectionObserver((entries) => {
      const urls = []
      for (const { target, intersectionRect, isIntersecting } of entries) {
        if (!isIntersecting || !intersectionRect.height || !intersectionRect.width || !root.contains(target)) continue
        observer.unobserve(target)
        urls.push(target.dataset.portrait)
      }
      if (urls.length) setRequestedPortraits((current) => new Set([...current, ...urls]))
    }, { root, threshold: Number.EPSILON })
    root.querySelectorAll('img[data-portrait]').forEach((image) => observer.observe(image))
    return () => observer.disconnect()
  }, [open, observePortraits, search, items])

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
    <div className={inline ? 'editor-picker is-inline' : 'editor-picker'} onKeyDown={(event) => {
      if (!open) return
      if (event.key === 'Escape') {
        closePicker()
        return
      }
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
      const options = [...results.current.querySelectorAll('button')]
      if (!options.length) return
      event.preventDefault()
      const current = options.indexOf(event.target)
      const next = event.key === 'ArrowDown' ? (current + 1) % options.length : (current <= 0 ? options.length - 1 : current - 1)
      options[next].focus()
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
        style={!inline && placement ? {
          '--picker-results-height': `${placement.height}px`,
          '--picker-menu-width': `${placement.width}px`,
          '--picker-menu-offset': `${placement.offset}px`,
        } : undefined}>
        <input ref={input} aria-label={`Buscar: ${label}`} placeholder="Buscar por nombre" value={search}
          onChange={(event) => setSearch(event.target.value)} />
        <div ref={results} className="editor-picker-results">
          {matches.map((item) => <button type="button" key={item.id} aria-pressed={item.id === value}
            onClick={() => { onChange(item.id); closePicker() }}>
            <Picture item={item} deferred={observePortraits && !requestedPortraits.has(item.icon)} />
            <span className="editor-picker-name" title={item.name}>{item.name}</span>
            {item.rarity > 0 && <span className={`editor-picker-stars build-stars rarity-${item.rarity}`} role="img"
              aria-label={`${item.rarity} ${item.rarity === 1 ? 'estrella' : 'estrellas'}`}>{'★'.repeat(item.rarity)}</span>}
          </button>)}
          {matches.length === 0 && <p>Sin resultados</p>}
        </div>
      </div>}
    </div>
  )
}

export function revealEditorPanel(heading, panel) {
  requestAnimationFrame(() => {
    if (!heading.isConnected || !panel.getClientRects().length) return

    const area = editorScrollArea(heading)
    const visible = editorVisibleBounds(heading.closest('.editor-main'))
    const headingBounds = heading.getBoundingClientRect()
    const panelBounds = panel.getBoundingClientRect()
    const top = visible.top + 12
    const bottom = visible.bottom - 12
    const previewBottom = Math.min(panelBounds.bottom, headingBounds.bottom + 180)
    const availableScroll = headingBounds.top - top
    const delta = Math.min(Math.max(0, previewBottom - bottom), availableScroll)

    if (Math.abs(delta) >= 1) (area ?? window).scrollBy({ top: delta, behavior: 'instant' })
  })
}
