import { useEffect, useRef, useState } from 'react'
import { isBuildInPreparation } from '../constants.js'
import { useBuildCatalog } from '../build-catalog.js'
import { assetUrl, recoverCardArt, rememberCardArt, resolveCardArt, weaponIconUrl } from '../api.js'

function hideOnError(e) {
  e.currentTarget.style.visibility = 'hidden'
}

export default function CharacterCard({ character, elementIcon, lazy }) {
  const builds = useBuildCatalog()
  const { Id, Name, QualityId, Element, WeaponType, RoleHeadIcon } = character
  const [src, setSrc] = useState(null)
  const [nearby, setNearby] = useState(false)
  const cardRef = useRef(null)
  const showHead = src === ''
  const imageSrc = showHead ? assetUrl(RoleHeadIcon) : src
  const weaponIcon = weaponIconUrl(character)
  const status = isBuildInPreparation(builds[Id], Id) ? 'Ficha en preparación' : ''
  const statusId = status ? `char-card-status-${Id}` : undefined

  useEffect(() => {
    if (!lazy || nearby) return
    if (typeof IntersectionObserver === 'undefined') {
      setNearby(true)
      return
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      setNearby(true)
    }, { rootMargin: '200px 0px' })
    observer.observe(cardRef.current)
    return () => observer.disconnect()
  }, [lazy, nearby])

  useEffect(() => {
    if (lazy && !nearby) return undefined
    let active = true
    resolveCardArt(Id).then((url) => {
      if (active) setSrc(url)
    })
    return () => { active = false }
  }, [Id, lazy, nearby])

  return (
    <a className="char-card-link" href={`#/personaje/${Id}`} aria-label={Name} aria-describedby={statusId}>
    <article ref={cardRef} className={`char-card rarity-${QualityId} elem-${Element?.Id}`}>
      {imageSrc && (
        <img
          key={showHead ? 'head' : 'art'}
          className={showHead ? 'char-card-art is-head' : 'char-card-art'}
          src={imageSrc}
          alt=""
          referrerPolicy="no-referrer"
          fetchpriority={lazy ? 'auto' : 'high'}
          decoding="async"
          onLoad={showHead ? undefined : () => rememberCardArt(Id, src)}
          onError={showHead ? hideOnError : () => {
            setSrc(null)
            recoverCardArt(Id, src).then(setSrc)
          }}
        />
      )}
      <div className="char-card-badges">
        {elementIcon && (
          <img src={elementIcon} alt={Element?.Name ?? ''} title={Element?.Name} onError={hideOnError} />
        )}
        {weaponIcon && (
          <img src={weaponIcon} alt={WeaponType?.Name ?? ''} title={WeaponType?.Name} onError={hideOnError} />
        )}
      </div>
      <h2 className="char-card-name">
        {Name}
        {status && <small id={statusId} className="char-card-status">{status}</small>}
      </h2>
    </article>
    </a>
  )
}
