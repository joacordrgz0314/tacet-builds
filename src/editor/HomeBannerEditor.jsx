import { useEffect, useRef, useState } from 'react'
import { loadElementIcons } from '../api.js'
import { Launches } from '../components/HomePage.jsx'
import { bannerUrl } from '../home-banners.js'
import Picker from './Picker.jsx'

const maximum = 3
const imageLimit = 512000
const fullImage = { x: 50, y: 50, zoom: 100 }

async function prepareImage(file) {
  if (!file.type.startsWith('image/') || file.size > 16 * 1024 * 1024) {
    throw new Error('Elige una imagen de hasta 16 MB.')
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('No se pudo abrir la imagen. Prueba con un JPG, PNG o WebP.')
  })
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.84, 0.7, 0.54, 0.4]) {
      const url = canvas.toDataURL('image/webp', quality)
      if (!url.startsWith('data:image/webp;base64,')) break
      const bytes = url.slice(url.indexOf(',') + 1)
      if (Math.floor(bytes.length * 3 / 4) <= imageLimit) return { url, bytes }
    }
    throw new Error('No se pudo preparar un WebP de hasta 500 KB. Prueba con una imagen más pequeña.')
  } finally {
    bitmap.close()
  }
}

function BannerRange({ label, value, min = 0, max = 100, disabled, onChange }) {
  return <label className="editor-banner-slider">
    <span>{label}</span>
    <span className="editor-banner-value" aria-hidden="true">{value} %</span>
    <input type="range" min={min} max={max} value={value} disabled={disabled}
      onChange={(event) => onChange(Number(event.target.value))} />
  </label>
}

export default function HomeBannerEditor({ active, people, characters, degraded, publicationEnabled, request, dirty, setDirty, setPublishing }) {
  const [banners, setBanners] = useState([])
  const [revision, setRevision] = useState(null)
  const [ready, setReady] = useState(false)
  const [selected, setSelected] = useState(null)
  const [newCharacter, setNewCharacter] = useState('')
  const [operation, setOperation] = useState(null)
  const operationRef = useRef(null)
  const bannerList = useRef(null)
  const pending = operation !== null
  const [readAttempt, setReadAttempt] = useState(0)
  const [problem, setProblem] = useState('')
  const [notice, setNotice] = useState('')
  const [publicationFailed, setPublicationFailed] = useState(false)
  const [publishedSnapshot, setPublishedSnapshot] = useState(null)
  const [axes, setAxes] = useState({ horizontal: false, vertical: false })
  const [elementIcons, setElementIcons] = useState({})

  function applySnapshot(snapshot) {
    setBanners(snapshot.banners ?? [])
    setRevision(snapshot.revision)
  }

  useEffect(() => {
    if (!active || ready) return undefined
    let current = true
    setProblem('')
    request().then((snapshot) => {
      if (!current) return
      applySnapshot(snapshot)
      setSelected(snapshot.banners?.[0]?.characterId ?? null)
      setReady(true)
    }).catch((error) => { if (current) setProblem(error.message || 'No se pudieron cargar los banners.') })
    return () => { current = false }
  }, [active, ready, request, readAttempt])

  function change(next) {
    setBanners(next)
    setNotice('')
    setProblem('')
    setDirty(true)
  }

  function focusBanner(index, action) {
    requestAnimationFrame(() => {
      if (action?.isConnected && !action.disabled) {
        action.focus()
        return
      }
      const list = bannerList.current
      const control = list?.querySelectorAll('.editor-banner-choice')[index]
        ?? list?.querySelector('.editor-banner-add .editor-picker-toggle')
      control?.focus()
    })
  }

  const add = () => {
    const characterId = Number(newCharacter)
    if (!characterId || banners.length >= maximum || banners.some((banner) => banner.characterId === characterId)) return
    change([...banners, { characterId, ...fullImage, flipped: false }])
    setSelected(characterId)
    setNewCharacter('')
    focusBanner(banners.length)
  }

  function remove(index) {
    const next = banners.filter((_, position) => position !== index)
    change(next)
    focusBanner(Math.min(index, next.length - 1))
  }

  function update(characterId, fields) {
    change(banners.map((banner) => banner.characterId === characterId ? { ...banner, ...fields } : banner))
  }

  async function upload(event, characterId) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || operationRef.current) return
    operationRef.current = 'upload'
    setOperation('upload')
    setProblem('')
    try {
      const image = await prepareImage(file)
      update(characterId, { image, ...fullImage })
    } catch (error) {
      setProblem(error.message)
    } finally {
      operationRef.current = null
      setOperation(null)
    }
  }

  function move(index, delta, action) {
    const next = [...banners]
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    change(next)
    focusBanner(index + delta, action)
  }

  async function publish() {
    if (!canPublish || operationRef.current) return
    operationRef.current = 'publish'
    setOperation('publish')
    setPublishing(true)
    setProblem('')
    try {
      const content = banners.map(({ characterId, x, y, zoom, flipped, image, credit, source }) => ({
        characterId, x, y, zoom, flipped, image: image?.bytes, credit, source: source?.trim(),
      }))
      const snapshot = await request({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision, banners: content }),
      })
      applySnapshot(snapshot)
      setDirty(false)
      setPublicationFailed(false)
      setNotice('Inicio publicado.')
    } catch (error) {
      setPublicationFailed(true)
      setProblem(error.message || 'No se pudieron publicar los banners.')
    } finally {
      operationRef.current = null
      setOperation(null)
      setPublishing(false)
    }
  }

  async function checkPublication() {
    if (operationRef.current) return
    operationRef.current = 'check'
    setOperation('check')
    setPublishing(true)
    setProblem('')
    setNotice('')
    try {
      const snapshot = await request()
      const changed = snapshot.revision !== revision
      setPublishedSnapshot(changed ? snapshot : null)
      setPublicationFailed(changed)
      setNotice(changed
        ? 'La revisión publicada cambió. Tu borrador sigue abierto.'
        : 'La revisión publicada sigue igual. Puedes reintentar con tu borrador.')
    } catch (error) {
      setProblem(error.message || 'No se pudo comprobar la publicación de Inicio.')
    } finally {
      operationRef.current = null
      setOperation(null)
      setPublishing(false)
    }
  }

  function loadPublished() {
    if (operationRef.current || !publishedSnapshot ||
      !window.confirm('¿Cargar la versión publicada y descartar el borrador de Inicio?')) return
    applySnapshot(publishedSnapshot)
    setSelected(publishedSnapshot.banners?.[0]?.characterId ?? null)
    setDirty(false)
    setPublicationFailed(false)
    setPublishedSnapshot(null)
    setProblem('')
    setNotice('Versión publicada cargada.')
  }

  const selectedBanner = banners.find(({ characterId }) => characterId === selected) ?? banners[0]
  const previewCharacter = characters.find(({ Id }) => Id === selectedBanner?.characterId)
  const previewUrl = selectedBanner?.image?.url || (selectedBanner?.path && bannerUrl(selectedBanner.path))
  const hasPreview = Boolean(previewUrl)
  const elementIcon = elementIcons[previewCharacter?.Element?.Id]
  useEffect(() => {
    if (!active || !hasPreview || !previewCharacter || elementIcon) return undefined
    let current = true
    loadElementIcons([previewCharacter], (id, icon) => {
      if (current) setElementIcons((icons) => ({ ...icons, [id]: icon }))
    })
    return () => { current = false }
  }, [active, previewCharacter, hasPreview, elementIcon])

  const canPublish = publicationEnabled && !degraded && dirty && !publicationFailed && banners.every(({ path, image }) => path || image)
  return <section className="editor-main editor-home-banners" hidden={!active} aria-labelledby="editor-home-title">
    {degraded && active && <p className="editor-help" role="status">La publicación está en pausa hasta recuperar Personajes.</p>}
    <div className="editor-toolbar">
      <div className="editor-document">
        <h2 id="editor-home-title">Inicio</h2>
        {ready && <div className="editor-document-meta">
          <p className="editor-status" role="status"
            data-state={operation ? 'busy' : problem ? 'error' : dirty ? 'draft' : notice ? 'success' : 'clean'}
            data-error={Boolean(problem)}>{operation === 'publish' ? 'Publicando Inicio…'
              : operation === 'check' ? 'Comprobando la publicación…'
              : operation === 'upload' ? 'Preparando imagen…' : notice || (dirty ? 'Cambios sin publicar' : 'Al día')}</p>
        </div>}
      </div>
      {ready && <div className="editor-toolbar-actions">
        <button type="button" className="editor-primary" disabled={!canPublish || pending} onClick={publish}>Publicar cambios</button>
      </div>}
    </div>
    {problem && <p className="editor-inline-error" role="alert">{problem}</p>}
    {publicationFailed && <div className="editor-toolbar-actions">
      <button type="button" className="editor-banner-control" disabled={pending} onClick={checkPublication}>
        Comprobar publicación
      </button>
      {publishedSnapshot && <button type="button" className="editor-banner-control" disabled={pending} onClick={loadPublished}>
        Cargar versión publicada
      </button>}
    </div>}
    {!ready && problem && <button type="button" className="editor-banner-control" onClick={() => {
      setProblem('')
      setReadAttempt((attempt) => attempt + 1)
    }}>Reintentar</button>}
    {!ready && !problem && <p role="status">Cargando banners…</p>}
    {ready && <>
      <div className="editor-banner-list" ref={bannerList}>
        <h3>Banners <span>{banners.length} de {maximum}</span></h3>
        {banners.map((banner, index) => {
          const { characterId } = banner
          const person = people.find(({ id }) => id === characterId)
          const label = person?.name ?? `Personaje ${characterId}`
          return <div className="editor-banner-row" key={characterId}>
            <button type="button" className="editor-banner-choice editor-banner-control"
              aria-pressed={selectedBanner?.characterId === characterId} onClick={() => setSelected(characterId)}>
              <span className="editor-banner-order" aria-hidden="true">{index + 1}</span>
              {person?.icon && <img src={person.icon} alt="" width="32" height="32" loading="lazy"
                onError={(event) => { event.currentTarget.hidden = true }} />}
              <span className="editor-banner-name">
                {label}
                {!banner.path && !banner.image && <small>Falta imagen</small>}
              </span>
            </button>
            <div className="editor-banner-row-actions">
              <button type="button" className="editor-banner-control" aria-label={`Subir ${label}`} disabled={pending || index === 0}
                onClick={(event) => move(index, -1, event.currentTarget)}>↑</button>
              <button type="button" className="editor-banner-control" aria-label={`Bajar ${label}`} disabled={pending || index === banners.length - 1}
                onClick={(event) => move(index, 1, event.currentTarget)}>↓</button>
              <button type="button" className="editor-banner-control editor-danger" aria-label={`Retirar ${label}`} disabled={pending}
                onClick={() => remove(index)}>Retirar</button>
            </div>
          </div>
        })}
        {banners.length < maximum ? <div className="editor-banner-add">
          <div className="editor-banner-character">
            <span>Personaje</span>
            <Picker label="Elegir personaje" items={people.filter(({ id }) => !banners.some(({ characterId }) => characterId === id))}
              value={newCharacter} onChange={setNewCharacter} disabled={degraded || pending} />
          </div>
          <button type="button" className="editor-banner-control" disabled={degraded || !newCharacter || pending} onClick={add}>Añadir banner</button>
        </div> : <p>Para añadir otro personaje, retira uno de los tres banners.</p>}
      </div>
      {selectedBanner && <div className="editor-banner-preview">
        <h3>Vista previa{previewCharacter && ` de ${previewCharacter.Name}`}</h3>
        <label className="editor-banner-file">{previewUrl ? 'Reemplazar imagen' : 'Subir imagen'}
          <input type="file" accept="image/*" disabled={pending} onChange={(event) => upload(event, selectedBanner.characterId)} />
        </label>
        {previewUrl && previewCharacter ? <>
          <fieldset className="editor-banner-position">
            <legend>Encuadre</legend>
            {selectedBanner.zoom != null && <div className="editor-banner-sliders">
              <BannerRange label="Zoom" min={100} max={300} value={selectedBanner.zoom} disabled={pending}
                onChange={(zoom) => update(selectedBanner.characterId, { zoom })} />
              <BannerRange label="Posición horizontal" value={selectedBanner.x} disabled={pending || !axes.horizontal}
                onChange={(x) => update(selectedBanner.characterId, { x })} />
              <BannerRange label="Posición vertical" value={selectedBanner.y} disabled={pending || !axes.vertical}
                onChange={(y) => update(selectedBanner.characterId, { y })} />
            </div>}
            <div className="editor-banner-frame-actions">
              <label><input type="checkbox" checked={selectedBanner.flipped} disabled={pending}
                onChange={(event) => update(selectedBanner.characterId, { flipped: event.target.checked })} /> Voltear horizontalmente</label>
              <button type="button" className="editor-banner-control" disabled={pending} onClick={() => update(selectedBanner.characterId, fullImage)}>
                {selectedBanner.zoom == null ? 'Usar imagen completa' : 'Restablecer encuadre'}
              </button>
            </div>
          </fieldset>
          <div className="app home-page site-public">
            <Launches key={selectedBanner.characterId} characters={[previewCharacter]} preview onAxesChange={setAxes} elementIcons={elementIcons}
              wallpapers={{ [selectedBanner.characterId]: { ...selectedBanner, url: previewUrl } }} />
          </div>
        </> : <p>Elige una imagen para previsualizar el banner.</p>}
        <fieldset className="editor-banner-attribution">
          <legend>Atribución</legend>
          <div>
            <label>Crédito (opcional)<input type="text" maxLength={120} value={selectedBanner.credit ?? ''} disabled={pending}
              onChange={(event) => update(selectedBanner.characterId, { credit: event.target.value })} /></label>
            <label>Origen (opcional)<input type="url" maxLength={500} value={selectedBanner.source ?? ''} disabled={pending}
              onChange={(event) => update(selectedBanner.characterId, { source: event.target.value })} /></label>
          </div>
        </fieldset>
      </div>}
    </>}
  </section>
}
