import { useCallback, useEffect, useRef, useState } from 'react'
import { readEditorCharacters } from '../api.js'
import {
  cacheCharacters, characterFreshness, characterSnapshot, chooseCharacterSnapshot,
  CHARACTER_BACKUP_MS, CHARACTER_FRESH_MS, getCachedCharacters, InvalidCharacterCatalog,
} from './character-cache.js'

const FIRST_RETRY_MS = 30_000
const MAX_RETRY_MS = 15 * 60_000

export function useEditorCharacters(enabled) {
  const [snapshot, setSnapshot] = useState(null)
  const [freshness, setFreshness] = useState('missing')
  const [checking, setChecking] = useState(true)
  const [issue, setIssue] = useState('')
  const retry = useRef(null)
  const refresh = useCallback(() => retry.current?.(), [])

  useEffect(() => {
    if (!enabled) return undefined
    let stopped = false
    let current
    let pending
    let nextCheck
    let ageTimer
    let failures = 0
    let controller

    function adopt(value) {
      current = value
      setSnapshot(value)
      clearTimeout(ageTimer)
      const age = characterFreshness(value)
      setFreshness(age)
      if (age !== 'missing') {
        const limit = age === 'fresh' ? CHARACTER_FRESH_MS : CHARACTER_BACKUP_MS
        const delay = Math.min(2 ** 31 - 1, value.validatedAt + limit - Date.now())
        ageTimer = setTimeout(() => adopt(current), Math.max(0, delay))
      }
    }

    function schedule(delay) {
      clearTimeout(nextCheck)
      nextCheck = setTimeout(check, delay)
    }

    function check() {
      if (stopped || pending) return pending
      clearTimeout(nextCheck)
      controller = new AbortController()
      const deadline = setTimeout(() => controller.abort(), 4500)
      const started = Date.now()
      setChecking(true)
      pending = readEditorCharacters(controller.signal)
        .then(async (rows) => {
          const next = characterSnapshot(rows, { requestedAt: started, validatedAt: Date.now() })
          const candidate = chooseCharacterSnapshot(current, next)
          try {
            return await cacheCharacters(candidate)
          } catch (error) {
            if (error instanceof InvalidCharacterCatalog) throw error
            return candidate
          }
        })
        .then((value) => {
          if (stopped) return
          adopt(value)
          failures = 0
          setIssue('')
          schedule(Math.max(1000, value.validatedAt + CHARACTER_FRESH_MS - Date.now()))
        })
        .catch((error) => {
          if (stopped) return
          setIssue(error instanceof InvalidCharacterCatalog || error instanceof SyntaxError ? 'invalid' : 'unavailable')
          schedule(Math.min(MAX_RETRY_MS, FIRST_RETRY_MS * 2 ** failures++))
        })
        .finally(() => {
          clearTimeout(deadline)
          pending = null
          if (!stopped) setChecking(false)
        })
      return pending
    }

    getCachedCharacters().catch(() => null).then((value) => {
      if (stopped) return
      adopt(value)
      retry.current = check
      if (characterFreshness(value) === 'fresh') {
        setChecking(false)
        schedule(Math.max(0, value.validatedAt + CHARACTER_FRESH_MS - Date.now()))
      } else {
        check()
      }
    })

    return () => {
      stopped = true
      retry.current = null
      controller?.abort()
      clearTimeout(nextCheck)
      clearTimeout(ageTimer)
    }
  }, [enabled])

  return { snapshot: freshness === 'missing' ? null : snapshot, degraded: freshness !== 'fresh', checking, issue, refresh }
}
