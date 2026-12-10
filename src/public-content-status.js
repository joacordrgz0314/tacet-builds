export function getLaunchStatus(banners, readError, characterStatus, hasLaunches) {
  if (banners?.length === 0) return 'hidden'
  if (hasLaunches) return 'ready'
  if (readError || characterStatus === 'error') return 'error'
  if (banners === undefined || characterStatus === 'loading') return 'loading'
  return 'empty'
}

export function getCatalogResultStatus(total, visible) {
  if (total === 0) return 'empty'
  return visible === 0 ? 'no-matches' : 'ready'
}

export function getConfiguredTeamSets({ sets, setId }) {
  return sets ?? (setId ? [{ id: setId }] : [])
}

export function getTeamSetStatus(members, echoData) {
  const configuredSets = members.flatMap(getConfiguredTeamSets)
  if (configuredSets.length === 0) return 'unconfigured'
  if (echoData.status === 'loading') return 'loading'
  const sets = echoData.data?.sets
  return configuredSets.every(({ id }) => sets?.get(id)?.Icon) ? 'ready' : 'unavailable'
}
