const percent = [
  ['ATQ %', 'atq'], ['PS %', 'ps'], ['DEF %', 'def'],
]
const critical = [['Prob. CRIT', 'critProb'], ['Daño CRIT', 'critDmg']]
const energy = ['Regen. de energía', 'energia']
const elemental = ['Glacio', 'Fusión', 'Electro', 'Aero', 'Espectro', 'Destrucción']
  .map((name, index) => [`Daño ${name} %`, `bono${index + 1}`])

export const secondaryCost4 = 'second4'
export const costSlots = [4, secondaryCost4, 3, 1]
export const slotCost = (slot) => slot === secondaryCost4 ? 4 : slot
export const mainStatRules = {
  4: { options: [...percent, ...critical, ['Bonificación de curación', 'cura']], max: 2 },
  3: { options: [...percent, energy, ...elemental], max: 2 },
  1: { options: percent, max: 5 },
}
export const subStatEntries = [...critical, energy, ...percent]

const statKey = (name) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
const knownStats = Object.values(mainStatRules).flatMap(({ options }) =>
  options.map(([name]) => statKey(name)))

export function parseMainStatLine(line) {
  const match = line.match(/^Coste\s+(\d+)\s*:\s*(.*)$/i)
  if (!match) return null
  const text = match[2].trim()
  const note = text.match(/\(([^)]*)\)\s*$/)?.[1] ?? ''
  const rows = text.replace(/\s*\([^)]*\)\s*$/, '').split(/\s*\+\s*/).map((value) => {
    const quantity = value.match(/^(-?\d+(?:[.,]\d+)?)\s*[×x]\s*(.*)$/i)
    return { name: (quantity?.[2] ?? value).trim(), quantity: Number(quantity?.[1] ?? 1) }
  })
  return { cost: Number(match[1]), rows, note }
}

function validateStatBlocks(blocks) {
  for (const { cost, rows } of blocks) {
    const rule = mainStatRules[cost]
    if (!rule) return 'Las estadísticas principales deben indicar un coste de 1, 3 o 4.'
    const options = rule.options.map(([name]) => statKey(name))
    for (const { name, quantity } of rows) {
      if (!name.trim()) return 'Selecciona todas las estadísticas principales añadidas.'
      const key = statKey(name)
      // El coste 3 admite texto libre, además de las estadísticas conocidas de ese coste.
      if (!options.includes(key) && (cost !== 3 || knownStats.includes(key))) {
        return `«${name}» no es una estadística principal de coste ${cost}.`
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > rule.max) {
        return `Indica entre 1 y ${rule.max} ecos por estadística de coste ${cost}.`
      }
    }
  }
  return ''
}

export function validateDraftMainStats(costs) {
  if (costs[secondaryCost4] && (!costs[4].rows.length || !costs[secondaryCost4].rows.length)) {
    return 'Añade una estadística en cada bloque de coste 4.'
  }
  return validateStatBlocks(costSlots.flatMap((slot) =>
    costs[slot] ? [{ cost: slotCost(slot), rows: costs[slot].rows }] : []))
}

export function validateMainStatLines(lines = []) {
  if (!Array.isArray(lines) || lines.some((line) => typeof line !== 'string')) {
    return 'Las estadísticas de Ecos deben enviarse como una lista de textos.'
  }
  const blocks = lines.map(parseMainStatLine).filter(Boolean)
  if (blocks.filter(({ cost }) => cost === 4).length > 2) {
    return 'La ficha admite hasta dos bloques de coste 4.'
  }
  return validateStatBlocks(blocks)
}
