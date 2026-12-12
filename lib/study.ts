// Calculs de l'étude de rentabilité d'un point de collecte, partagés par l'écran de simulation et le rapport PDF.

export type Scenario = 'Réaliste' | 'Pessimiste' | 'Optimiste'

export type StudyInput = {
  scenario: Scenario
  households: number
  adoption: number
  fee: number
  recovery: number
  otherRevenue: number
  opex: number
  capex: number
}

/** Point étudié par la simulation : un site « En étude » du réseau (voir Points de collecte). */
export const studySite = { id: 'GOM-012', commune: 'La Gombe', area: 'Gare centrale', operator: 'ECOCOLLECT SARL', start: 'Mars 2027' }

export const scenarioNames: Scenario[] = ['Pessimiste', 'Réaliste', 'Optimiste']

export const scenarioPresets: Record<Scenario, { adoption: number; recovery: number; valuation: number; opex: number }> = {
  Pessimiste: { adoption: 40, recovery: 60, valuation: 300, opex: 3500 },
  Réaliste: { adoption: 60, recovery: 80, valuation: 800, opex: 3000 },
  Optimiste: { adoption: 80, recovery: 95, valuation: 1200, opex: 3200 },
}

export const defaultStudy: StudyInput = { scenario: 'Réaliste', households: 1500, adoption: 60, fee: 5, recovery: 80, otherRevenue: 800, opex: 3000, capex: 45000 }

export function computeStudy(input: StudyInput) {
  const { scenario, households, adoption, fee, recovery, otherRevenue, opex, capex } = input
  const projected = Math.round(households * adoption / 100)
  const collected = Math.round(projected * fee * recovery / 100)
  const totalIncome = collected + otherRevenue
  const balance = totalIncome - opex
  const coverage = opex > 0 ? (totalIncome / opex) * 100 : 0
  const breakEven = Math.max(0, Math.ceil((opex - otherRevenue) / (fee * recovery / 100 || 1)))
  const payback = balance > 0 ? capex / (balance * 12) : null
  const equilibriumFee = projected ? Math.max(0, (opex - otherRevenue) / (projected * recovery / 100)) : 0
  const scenarioSummaries = scenarioNames.map((name) => {
    const isActive = name === scenario
    const preset = scenarioPresets[name]
    const scenarioAdoption = isActive ? adoption : preset.adoption
    const scenarioRecovery = isActive ? recovery : preset.recovery
    const scenarioValuation = isActive ? otherRevenue : preset.valuation
    const scenarioOpex = isActive ? opex : preset.opex
    const subscribers = Math.round(households * scenarioAdoption / 100)
    const revenue = Math.round(subscribers * fee * scenarioRecovery / 100) + scenarioValuation
    return { name, adoption: scenarioAdoption, recovery: scenarioRecovery, valuation: scenarioValuation, subscribers, revenue, opex: scenarioOpex, balance: revenue - scenarioOpex }
  })
  return { projected, collected, totalIncome, balance, coverage, breakEven, payback, equilibriumFee, scenarioSummaries }
}

export type StudyResult = ReturnType<typeof computeStudy>

/** Applique un taux de change aux montants d'une étude calculée en USD (les ratios, abonnés et délais sont inchangés). */
export function convertStudy(result: StudyResult, factor: number): StudyResult {
  if (factor === 1) return result
  return {
    ...result,
    collected: result.collected * factor,
    totalIncome: result.totalIncome * factor,
    balance: result.balance * factor,
    equilibriumFee: result.equilibriumFee * factor,
    scenarioSummaries: result.scenarioSummaries.map((s) => ({ ...s, valuation: s.valuation * factor, revenue: s.revenue * factor, opex: s.opex * factor, balance: s.balance * factor })),
  }
}

/** Montants saisis d'une étude, exprimés dans la devise d'affichage. */
export const convertStudyInput = (input: StudyInput, factor: number): StudyInput => ({
  ...input, fee: input.fee * factor, otherRevenue: input.otherRevenue * factor, opex: input.opex * factor, capex: input.capex * factor,
})

/** Résultats de référence (hypothèses par défaut), repris par les pages Scénarios, Tableau de bord et rapports. */
export const referenceStudy = computeStudy(defaultStudy)

/** Nombre de points ajoutés dans l'encadré « Potentiel de déploiement » et excédent mensuel correspondant (scénario réaliste). */
export const deploymentPoints = 10
export const deploymentGain = deploymentPoints * referenceStudy.balance
