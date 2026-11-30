import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export default function FramedBanner({ wallpaper, onAxesChange }) {
  const image = useRef(null)
  const [frame, setFrame] = useState(null)
  const [size, setSize] = useState(null)
  useLayoutEffect(() => {
    const element = image.current
    const container = element.parentElement
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = container
      setFrame((current) => current?.width === width && current.height === height ? current : { width, height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const fit = frame && size ? Math.min(frame.width / size.width, frame.height / size.height) : 0
  const scale = fit * wallpaper.zoom / 100
  const width = size ? size.width * scale : 0
  const height = size ? size.height * scale : 0
  const dx = frame ? frame.width - width : 0
  const dy = frame ? frame.height - height : 0
  const horizontal = Boolean(scale && Math.abs(dx) > 1)
  const vertical = Boolean(scale && Math.abs(dy) > 1)
  useEffect(() => {
    onAxesChange?.({ horizontal, vertical })
  }, [horizontal, vertical, onAxesChange])

  return <img
    ref={image}
    className="home-hero-wallpaper home-hero-wallpaper-framed"
    src={wallpaper.url}
    alt=""
    decoding="async"
    onLoad={(event) => {
      const { naturalWidth, naturalHeight } = event.currentTarget
      if (naturalWidth && naturalHeight) setSize({ width: naturalWidth, height: naturalHeight })
    }}
    onError={(event) => {
      event.currentTarget.hidden = true
      setSize(null)
    }}
    style={{
      ...(scale && { width, height, left: dx * wallpaper.x / 100, top: dy * wallpaper.y / 100 }),
      transform: wallpaper.flipped ? 'scaleX(-1)' : undefined,
    }}
  />
}
