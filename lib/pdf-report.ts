// Générateur de rapports PDF (jsPDF) : mise en page REGEDEK, graphiques vectoriels et tableaux colorés.
// jsPDF est chargé à la demande pour ne pas alourdir le premier affichage.
import type { jsPDF as JsPDF } from 'jspdf'
import { modules, type ModuleKey } from '@/lib/module-data'
import { computeStudy, convertStudy, convertStudyInput, defaultStudy, deploymentGain, deploymentPoints, studySite } from '@/lib/study'
import { formatRate, fxFactor } from '@/lib/currency'
import { categorical, collectedTonnes, formatMoney, formatNumber, subscribedHouseholds, months, monthlyCosts, monthlyRevenue, network, networkKpis, palette, parseNumber, performance, topPoints, wasteSplit } from '@/lib/report-data'
import { findReport, slug, withCurrency, type ReportContext, type ReportId } from '@/lib/reports'
import { regedek } from '@/lib/regedek'
import { baseVerdict, breakpoints, computeInvestment, defaultInvest, DSCR_COVENANT, fundUses, HORIZON, investFields, sensitivity, START_YEAR, stressTests } from '@/lib/investment'

type RGB = [number, number, number]
type Box = { x: number; y: number; w: number; h: number }
type Item = { label: string; value: number; color?: string }
type Kpi = { label: string; value: string; note?: string; tone?: string }
type AutoTable = (doc: JsPDF, options: Record<string, unknown>) => void

const rgb = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

/** Les polices standard du PDF ne couvrent que le Latin-1 : on remplace les rares caractères hors de ce jeu. */
const clean = (text: string) => text
  .replace(/[   ]/g, ' ').replace(/−/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
  .replace(/[–—]/g, '-').replace(/…/g, '...').replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/→/g, '->').replace(/≈/g, '~').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/Σ/g, 'Somme')

const niceMax = (value: number) => {
  if (value <= 0) return 1
  const pow = 10 ** Math.floor(Math.log10(value))
  const n = value / pow
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow
}
const shortNumber = (value: number) => {
  const abs = Math.abs(value)
  if (abs >= 1e9) return `${formatNumber(value / 1e9, abs >= 1e10 ? 1 : 2)} Md`
  if (abs >= 1e6) return `${formatNumber(value / 1e6, 1)} M`
  if (abs >= 1e3) return `${formatNumber(value / 1e3, abs >= 1e4 ? 0 : 1)} k`
  return formatNumber(value)
}

const statusColor = (text: string): string | null => {
  if (/^(Opérationnel|Élevée|Haute|Disponible|Actif|Planifié)$/.test(text)) return palette.green
  if (/^(À déployer|À étudier|À valider|Proposé|Moyenne|Estimé|En étude)$/.test(text)) return palette.amber
  return null
}

class ReportPdf {
  readonly W = 210
  readonly H = 297
  readonly M = 14
  y = 0
  private headed = new Set<number>()

  constructor(private doc: JsPDF, private autoTable: AutoTable, private title: string, private ctx: ReportContext, private accent: string, private logo: string | null) {}

  /** Tronque un libellé pour qu'il tienne dans la largeur donnée. */
  private fit(value: string, width: number, size: number) {
    this.doc.setFontSize(size)
    let text = clean(value)
    if (this.doc.getTextWidth(text) <= width) return text
    while (text.length > 1 && this.doc.getTextWidth(`${text}...`) > width) text = text.slice(0, -1)
    return `${text.trimEnd()}...`
  }

  // ---------- outils de base ----------
  private text(value: string, x: number, y: number, opts: { size?: number; style?: 'normal' | 'bold'; color?: string; align?: 'left' | 'right' | 'center'; maxWidth?: number } = {}) {
    const { size = 9, style = 'normal', color = palette.ink, align = 'left', maxWidth } = opts
    this.doc.setFont('helvetica', style); this.doc.setFontSize(size); this.doc.setTextColor(...rgb(color))
    this.doc.text(clean(value), x, y, { align, maxWidth })
  }
  private fill(color: string) { this.doc.setFillColor(...rgb(color)) }
  private stroke(color: string, width = 0.2) { this.doc.setDrawColor(...rgb(color)); this.doc.setLineWidth(width) }
  private lines(value: string, width: number, size: number) { this.doc.setFontSize(size); return this.doc.splitTextToSize(clean(value), width) as string[] }
  private get pageNumber() { return this.doc.getNumberOfPages() }

  // ---------- en-têtes, sections, pieds de page ----------
  header(subtitle: string, period: string) {
    const { doc, W, M } = this
    this.fill(palette.dark); doc.rect(0, 0, W, 34, 'F')
    this.fill(this.accent); doc.rect(0, 34, W, 1.4, 'F')
    if (this.logo) {
      this.fill('#ffffff'); doc.roundedRect(M, 5.5, 52, 23, 2.5, 2.5, 'F')
      doc.addImage(this.logo, 'PNG', M + 2.5, 7.5, 47, 47 * 274 / 640)
      this.text('SmartWaste', M + 58, 15, { size: 12, style: 'bold', color: '#ffffff' })
      this.text("Plateforme d'aide à la décision", M + 58, 20, { size: 8, color: '#b7cbc3' })
    } else {
      this.fill(palette.lime); doc.roundedRect(M, 9, 12, 12, 3, 3, 'F')
      this.text('R', M + 6, 17.6, { size: 13, style: 'bold', color: palette.dark, align: 'center' })
      this.text('REGEDEK', M + 16, 14.5, { size: 12, style: 'bold', color: '#ffffff' })
      this.text('SmartWaste · Kinshasa', M + 16, 19.5, { size: 8, color: '#b7cbc3' })
    }
    this.text('RAPPORT', W - M, 13.5, { size: 7.5, style: 'bold', color: palette.lime, align: 'right' })
    this.text(`Généré le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`, W - M, 19, { size: 8, color: '#d2e0da', align: 'right' })
    this.text(`${this.ctx.profileName} · ${this.ctx.profileRole}`, W - M, 23.5, { size: 7.5, color: '#9fb8ae', align: 'right' })
    this.text(this.title, M, 49, { size: 21, style: 'bold', color: palette.dark })
    this.fill(this.accent); doc.rect(M, 52.5, 16, 1.2, 'F')
    const sub = this.lines(subtitle, W - 2 * M, 9.5)
    this.text(sub.join('\n'), M, 59, { size: 9.5, color: palette.muted })
    let y = 59 + sub.length * 4.4 + 1
    this.text(`Période : ${period}   ·   Devise : ${this.ctx.currency === 'CDF' ? `CDF (1 USD = ${formatRate(this.ctx.rate)} CDF)` : 'USD'}   ·   Préparé pour : ${this.ctx.profileName}`, M, y, { size: 8, color: palette.ink })
    y += 5
    this.fill(palette.limeTint); this.stroke('#dce9d0'); doc.roundedRect(M, y, W - 2 * M, 8, 1.5, 1.5, 'FD')
    this.fill(palette.moss); doc.circle(M + 4, y + 4, 1.1, 'F')
    this.text('Données fictives de démonstration — montants indicatifs, à valider avec les équipes REGEDEK avant tout usage.', M + 7.5, y + 5.2, { size: 7.8, color: '#53694f' })
    this.y = y + 14
    this.headed.add(1)
  }

  private compactHeader() {
    const { doc, W, M } = this
    this.fill(palette.dark); doc.rect(0, 0, W, 12, 'F')
    this.fill(this.accent); doc.rect(0, 12, W, 0.8, 'F')
    if (this.logo) { this.fill('#ffffff'); doc.roundedRect(M, 1.8, 22, 8.4, 1.4, 1.4, 'F'); doc.addImage(this.logo, 'PNG', M + 1, 2.2, 20, 20 * 274 / 640) }
    else this.text('REGEDEK', M, 7.8, { size: 8.5, style: 'bold', color: '#ffffff' })
    this.text(this.title, W - M, 7.8, { size: 8, color: '#d2e0da', align: 'right' })
    this.headed.add(this.pageNumber)
  }

  ensure(height: number) {
    if (this.y + height > this.H - 16) { this.doc.addPage(); this.compactHeader(); this.y = 22 }
  }

  section(title: string, subtitle?: string) {
    this.ensure(subtitle ? 30 : 24)
    this.fill(this.accent); this.doc.roundedRect(this.M, this.y - 3.4, 2.2, 5.2, 0.6, 0.6, 'F')
    this.text(title, this.M + 4.5, this.y + 0.8, { size: 12.5, style: 'bold', color: palette.dark })
    if (subtitle) this.text(subtitle, this.M + 4.5, this.y + 5.6, { size: 8, color: palette.muted })
    this.y += subtitle ? 10 : 7
  }

  footer() {
    const total = this.doc.getNumberOfPages()
    for (let i = 1; i <= total; i++) {
      this.doc.setPage(i)
      this.stroke(palette.line); this.doc.line(this.M, this.H - 11, this.W - this.M, this.H - 11)
      this.text(`${regedek.name} — ${regedek.fullName} · www.regedek.cd · ${this.title} · Données fictives`, this.M, this.H - 6.5, { size: 7, color: palette.muted })
      this.text(`Page ${i} / ${total}`, this.W - this.M, this.H - 6.5, { size: 7, style: 'bold', color: palette.green, align: 'right' })
    }
  }

  save(filename: string) { this.footer(); this.doc.save(filename) }

  // ---------- blocs ----------
  kpis(items: Kpi[], cols = 3) {
    const gap = 4, w = (this.W - 2 * this.M - gap * (cols - 1)) / cols, h = 22
    for (let i = 0; i < items.length; i += cols) {
      this.ensure(h + 4)
      items.slice(i, i + cols).forEach((k, j) => {
        const x = this.M + j * (w + gap), y = this.y
        this.fill('#ffffff'); this.stroke(palette.line); this.doc.roundedRect(x, y, w, h, 2, 2, 'FD')
        this.fill(k.tone ?? this.accent); this.doc.roundedRect(x, y, 1.6, h, 0.8, 0.8, 'F')
        this.text(k.label, x + 5, y + 6, { size: 7.5, color: palette.muted, maxWidth: w - 8 })
        this.text(k.value, x + 5, y + 13.5, { size: 13.5, style: 'bold', color: k.tone === palette.red ? palette.red : palette.ink, maxWidth: w - 8 })
        if (k.note) this.text(k.note, x + 5, y + 18.6, { size: 7, color: k.tone === palette.red ? palette.red : palette.green, maxWidth: w - 8 })
      })
      this.y += h + 4
    }
    this.y += 2
  }

  insight(title: string, body: string, tone = palette.green) {
    const lines = this.lines(body, this.W - 2 * this.M - 16, 9)
    const h = 12 + lines.length * 4.3
    this.ensure(h + 4)
    this.fill(palette.tint); this.stroke('#d8e9de'); this.doc.roundedRect(this.M, this.y, this.W - 2 * this.M, h, 2.5, 2.5, 'FD')
    this.fill(tone); this.doc.circle(this.M + 6, this.y + 7, 2.6, 'F')
    this.text('!', this.M + 6, this.y + 8.3, { size: 9, style: 'bold', color: '#ffffff', align: 'center' })
    this.text(title.toUpperCase(), this.M + 12, this.y + 6, { size: 7.5, style: 'bold', color: palette.green })
    this.text(lines.join('\n'), this.M + 12, this.y + 11.5, { size: 9, color: '#2b4740' })
    this.y += h + 6
  }

  infoStrip(items: { label: string; value: string }[]) {
    const h = 13, w = (this.W - 2 * this.M) / items.length
    this.ensure(h + 5)
    this.fill('#ffffff'); this.stroke(palette.line); this.doc.roundedRect(this.M, this.y, this.W - 2 * this.M, h, 2, 2, 'FD')
    items.forEach((it, i) => {
      const x = this.M + i * w
      if (i) { this.stroke(palette.line); this.doc.line(x, this.y + 2.5, x, this.y + h - 2.5) }
      this.text(it.label.toUpperCase(), x + 4, this.y + 5, { size: 6.3, style: 'bold', color: palette.muted })
      let size = 8.8
      this.doc.setFont('helvetica', 'bold'); this.doc.setFontSize(size)
      while (size > 6.5 && this.doc.getTextWidth(clean(it.value)) > w - 7) { size -= 0.3; this.doc.setFontSize(size) }
      this.text(it.value, x + 4, this.y + 10, { size, style: 'bold', color: palette.ink })
    })
    this.y += h + 6
  }

  /** Une rangée de cartes graphiques ; chaque carte reçoit sa zone de tracé. */
  row(height: number, cards: { title: string; subtitle?: string; weight?: number; draw: (box: Box) => void }[]) {
    this.ensure(height + 4)
    const gap = 4, total = cards.reduce((s, c) => s + (c.weight ?? 1), 0)
    let x = this.M
    const width = this.W - 2 * this.M - gap * (cards.length - 1)
    cards.forEach((card) => {
      const w = width * (card.weight ?? 1) / total
      this.fill('#ffffff'); this.stroke(palette.line); this.doc.roundedRect(x, this.y, w, height, 2.5, 2.5, 'FD')
      this.text(card.title, x + 5, this.y + 7, { size: 9.5, style: 'bold', color: palette.dark, maxWidth: w - 10 })
      if (card.subtitle) this.text(card.subtitle, x + 5, this.y + 11.2, { size: 7, color: palette.muted, maxWidth: w - 10 })
      const top = card.subtitle ? 15 : 12
      card.draw({ x: x + 5, y: this.y + top, w: w - 10, h: height - top - 5 })
      x += w + gap
    })
    this.y += height + 5
  }

  table(head: string[], body: (string | number)[][], opts: { totals?: (string | number)[]; numericFrom?: number } = {}) {
    this.ensure(Math.min(22 + body.length * 8 + (opts.totals ? 8 : 0), 90)) // évite d'isoler l'en-tête d'un petit tableau en bas de page
    const rows = body.map((r) => r.map((v) => clean(withCurrency(String(v), this.ctx))))
    const foot = opts.totals ? [opts.totals.map((v) => clean(String(v)))] : undefined
    this.autoTable(this.doc, {
      head: [head.map(clean)], body: rows, foot, showFoot: 'lastPage', startY: this.y, theme: 'plain',
      margin: { left: this.M, right: this.M, top: 22, bottom: 18 },
      styles: { font: 'helvetica', fontSize: 8.2, cellPadding: { top: 2.6, bottom: 2.6, left: 2.6, right: 2.6 }, textColor: rgb(palette.ink), lineColor: rgb(palette.line), lineWidth: { bottom: 0.15 } },
      headStyles: { fillColor: rgb(palette.dark), textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.8 },
      footStyles: { fillColor: rgb(palette.tint), textColor: rgb(palette.dark), fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [247, 250, 248] },
      columnStyles: { 0: { fontStyle: 'bold' } },
      didParseCell: (data: { section: string; column: { index: number }; cell: { raw: unknown; styles: Record<string, unknown> } }) => {
        if (data.section !== 'body') return
        const raw = String(data.cell.raw ?? '')
        if (opts.numericFrom !== undefined && data.column.index >= opts.numericFrom) data.cell.styles.halign = 'right'
        if (/^\+/.test(raw)) { data.cell.styles.textColor = rgb(palette.green); data.cell.styles.fontStyle = 'bold' }
        else if (/^-\s?\d/.test(raw)) { data.cell.styles.textColor = rgb(palette.red); data.cell.styles.fontStyle = 'bold' }
        const status = statusColor(raw)
        if (status) { data.cell.styles.textColor = rgb(status); data.cell.styles.fontStyle = 'bold' }
      },
      didDrawPage: () => { if (!this.headed.has(this.pageNumber)) this.compactHeader() },
    })
    this.y = (this.doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  }

  // ---------- graphiques ----------
  /** Échelle à graduations rondes (pas de 1, 2, 2,5 ou 5 × 10ⁿ). */
  private axisScale(values: number[], padNegative = false) {
    const max = Math.max(0, ...values), min = Math.min(0, ...values)
    const raw = (max - min || 1) / 4
    const pow = 10 ** Math.floor(Math.log10(raw)), n = raw / pow
    const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow
    const bottom = Math.floor(min / step) * step
    let top = Math.ceil(max / step) * step
    const padded = padNegative && min < 0 && min - bottom < step * 0.4 ? bottom - step : bottom
    if (top <= padded) top = padded + step
    return { top, bottom: padded, step }
  }

  lineChart(box: Box, labels: string[], series: { name: string; values: number[]; color: string; area?: boolean }[], format: (v: number) => string) {
    const { doc } = this
    const legendH = 6, plot = { x: box.x + 11, y: box.y + 2, w: box.w - 13, h: box.h - 10 - legendH }
    const { top, bottom, step } = this.axisScale(series.flatMap((s) => s.values))
    const yOf = (v: number) => plot.y + plot.h - ((v - bottom) / (top - bottom)) * plot.h
    const xOf = (i: number) => plot.x + (i * plot.w) / (labels.length - 1)
    for (let v = bottom; v <= top + step / 2; v += step) {
      const y = yOf(v)
      this.stroke(v === 0 && bottom < 0 ? '#b9cbc2' : '#edf2ef', v === 0 && bottom < 0 ? 0.35 : 0.2); doc.line(plot.x, y, plot.x + plot.w, y)
      this.text(shortNumber(v), plot.x - 1.8, y + 1, { size: 6.2, color: palette.muted, align: 'right' })
    }
    const every = Math.ceil(labels.length / 12)
    labels.forEach((l, i) => { if (i % every === 0) this.text(l, xOf(i), plot.y + plot.h + 4.5, { size: 6.2, color: palette.muted, align: 'center' }) })
    series.forEach((s) => {
      const pts = s.values.map((v, i) => [xOf(i), yOf(v)] as const)
      if (s.area) {
        const base = yOf(Math.max(0, bottom))
        const poly = [[pts[0][0], base] as const, ...pts, [pts[pts.length - 1][0], base] as const]
        const deltas = poly.slice(1).map((p, i) => [p[0] - poly[i][0], p[1] - poly[i][1]])
        const [r, g, b] = rgb(s.color)
        doc.setFillColor(Math.round(r + (255 - r) * 0.86), Math.round(g + (255 - g) * 0.86), Math.round(b + (255 - b) * 0.86))
        doc.lines(deltas, poly[0][0], poly[0][1], [1, 1], 'F', true)
      }
      this.stroke(s.color, 0.7)
      doc.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], 'S')
      pts.forEach(([x, y]) => { this.fill('#ffffff'); doc.circle(x, y, 0.95, 'F'); this.fill(s.color); doc.circle(x, y, 0.6, 'F') })
    })
    const last = series[0]
    this.text(format(last.values[last.values.length - 1]), plot.x + plot.w, yOf(last.values[last.values.length - 1]) - 2.2, { size: 6.8, style: 'bold', color: last.color, align: 'right' })
    this.legend(series.map((s) => ({ label: s.name, color: s.color })), box.x + 2, box.y + box.h - 1)
  }

  private legend(items: { label: string; color: string }[], x: number, y: number) {
    let cx = x
    items.forEach((it) => {
      this.fill(it.color); this.doc.roundedRect(cx, y - 2.2, 3, 2.2, 0.5, 0.5, 'F')
      this.text(it.label, cx + 4.2, y - 0.4, { size: 6.8, color: palette.ink })
      this.doc.setFontSize(6.8); cx += 4.2 + this.doc.getTextWidth(clean(it.label)) + 6
    })
  }

  barChart(box: Box, items: Item[], format: (v: number) => string) {
    const { doc } = this
    const plot = { x: box.x + 11, y: box.y + 4, w: box.w - 12, h: box.h - 14 }
    const { top, bottom, step } = this.axisScale(items.map((i) => i.value), true)
    const yOf = (v: number) => plot.y + plot.h - ((v - bottom) / (top - bottom)) * plot.h
    for (let v = bottom; v <= top + step / 2; v += step) {
      const y = yOf(v)
      this.stroke(v === 0 ? '#b9cbc2' : '#edf2ef', v === 0 ? 0.35 : 0.2); doc.line(plot.x, y, plot.x + plot.w, y)
      this.text(shortNumber(v), plot.x - 1.8, y + 1, { size: 6.2, color: palette.muted, align: 'right' })
    }
    const slot = plot.w / items.length, bw = Math.min(16, slot * 0.58)
    items.forEach((it, i) => {
      const cx = plot.x + slot * i + slot / 2, y0 = yOf(0), y1 = yOf(it.value)
      const color = it.color ?? (it.value < 0 ? palette.red : categorical[i % categorical.length])
      this.fill(color); doc.roundedRect(cx - bw / 2, Math.min(y0, y1), bw, Math.max(0.6, Math.abs(y1 - y0)), 0.8, 0.8, 'F')
      this.text(format(it.value), cx, it.value >= 0 ? y1 - 1.6 : y1 + 3.6, { size: 6.4, style: 'bold', color: it.value < 0 ? palette.red : palette.ink, align: 'center' })
      const label = this.lines(it.label, slot - 1, 6.3).slice(0, 2)
      this.text(label.join('\n'), cx, plot.y + plot.h + 4.2, { size: 6.3, color: palette.muted, align: 'center' })
    })
  }

  hBarChart(box: Box, items: Item[], format: (v: number) => string, max?: number) {
    const { doc } = this
    const labelW = Math.min(38, box.w * 0.34), valueW = 22
    const barX = box.x + labelW, barW = box.w - labelW - valueW
    const top = max ?? niceMax(Math.max(...items.map((i) => i.value)))
    const rowH = Math.min(9, box.h / items.length)
    items.forEach((it, i) => {
      const y = box.y + i * rowH + rowH / 2
      this.text(this.fit(it.label, labelW - 2, 7.2), box.x, y + 1.1, { size: 7.2, color: palette.ink })
      this.fill('#eef3f0'); doc.roundedRect(barX, y - 1.9, barW, 3.8, 1.9, 1.9, 'F')
      const w = Math.max(1.5, (Math.max(0, it.value) / top) * barW)
      this.fill(it.color ?? categorical[i % categorical.length]); doc.roundedRect(barX, y - 1.9, w, 3.8, 1.9, 1.9, 'F')
      this.text(format(it.value), box.x + box.w, y + 1.1, { size: 7.2, style: 'bold', color: palette.ink, align: 'right' })
    })
  }

  /** Tornado : barres autour d'une valeur de base (variation défavorable à gauche, favorable à droite). */
  tornado(box: Box, items: { label: string; low: number; high: number; lowLabel: string; highLabel: string }[], base: number, format: (v: number) => string) {
    const { doc } = this
    const labelW = 40, plot = { x: box.x + labelW, w: box.w - labelW - 2 }
    const values = items.flatMap((i) => [i.low, i.high]).concat(base, 0)
    const min = Math.min(...values), max = Math.max(...values), span = max - min || 1
    const xOf = (v: number) => plot.x + 14 + ((v - min) / span) * (plot.w - 28)
    const rowH = Math.min(8, (box.h - 8) / items.length)
    const top = box.y + 6
    this.stroke(palette.dark, 0.35); doc.line(xOf(base), top - 2, xOf(base), top + items.length * rowH)
    this.text(`Base ${format(base)}`, xOf(base), top - 3, { size: 6.4, style: 'bold', color: palette.dark, align: 'center' })
    if (min < 0) { this.stroke(palette.red, 0.25); doc.line(xOf(0), top, xOf(0), top + items.length * rowH) }
    items.forEach((it, i) => {
      const cy = top + i * rowH + rowH / 2
      this.text(this.fit(it.label, labelW - 2, 7), box.x, cy + 1.1, { size: 7, color: palette.ink })
      for (const [v, label] of [[it.low, it.lowLabel], [it.high, it.highLabel]] as const) {
        const x0 = Math.min(xOf(base), xOf(v)), w = Math.max(0.6, Math.abs(xOf(v) - xOf(base)))
        this.fill(v < 0 ? palette.red : v < base ? palette.amber : palette.green); doc.roundedRect(x0, cy - 2.2, w, 4.4, 0.8, 0.8, 'F')
        const left = v < base
        this.text(label, left ? x0 - 1.2 : x0 + w + 1.2, cy + 1.1, { size: 6, color: palette.muted, align: left ? 'right' : 'left' })
      }
    })
  }

  donut(box: Box, items: Item[], center: { value: string; label: string }, format: (v: number) => string) {
    const { doc } = this
    const total = items.reduce((s, i) => s + i.value, 0) || 1
    const legendW = Math.min(62, box.w * 0.55)
    const stacked = Math.min(box.h / 2 - 1, (box.w - legendW - 8) / 2) < 12
    const r = stacked ? Math.min(box.h * 0.3, box.w / 2 - 2) : Math.min(box.h / 2 - 1, (box.w - legendW - 8) / 2)
    const cx = stacked ? box.x + box.w / 2 : box.x + r + 1, cy = stacked ? box.y + r + 1 : box.y + box.h / 2
    let angle = -Math.PI / 2
    items.forEach((it, i) => {
      const sweep = (it.value / total) * Math.PI * 2
      this.fill(it.color ?? categorical[i % categorical.length])
      const steps = Math.max(2, Math.ceil(sweep / 0.05))
      for (let s = 0; s < steps; s++) {
        const a0 = angle + (sweep * s) / steps, a1 = angle + (sweep * (s + 1)) / steps + 0.004
        doc.triangle(cx, cy, cx + r * Math.cos(a0), cy + r * Math.sin(a0), cx + r * Math.cos(a1), cy + r * Math.sin(a1), 'F')
      }
      angle += sweep
    })
    this.fill('#ffffff'); doc.circle(cx, cy, r * 0.6, 'F')
    this.text(center.value, cx, cy + 0.6, { size: r > 16 ? 12 : 10, style: 'bold', color: palette.dark, align: 'center' })
    this.text(center.label, cx, cy + 4.6, { size: 6.2, color: palette.muted, align: 'center' })
    const drawEntry = (it: Item, i: number, x: number, y: number, w: number) => {
      const value = clean(format(it.value))
      this.doc.setFontSize(7.2); const vw = this.doc.getTextWidth(value)
      this.fill(it.color ?? categorical[i % categorical.length]); doc.roundedRect(x, y - 2, 3, 3, 0.6, 0.6, 'F')
      this.text(this.fit(it.label, w - 5 - vw - 2, 7.2), x + 5, y + 0.4, { size: 7.2, color: palette.ink })
      this.text(value, x + w, y + 0.4, { size: 7.2, style: 'bold', color: palette.dark, align: 'right' })
    }
    if (stacked) {
      const colW = (box.w - 4) / 2, top = cy + r + 6
      items.forEach((it, i) => drawEntry(it, i, box.x + (i % 2) * (colW + 4), top + Math.floor(i / 2) * 6, colW))
    } else {
      const lx = cx + r + 7, lw = box.x + box.w - lx, rowH = Math.min(8, box.h / items.length)
      const startY = cy - (rowH * items.length) / 2 + rowH / 2
      items.forEach((it, i) => drawEntry(it, i, lx, startY + i * rowH, lw))
    }
  }

  groupedBars(box: Box, groups: string[], series: { name: string; values: number[]; color: string }[], format: (v: number) => string) {
    const { doc } = this
    const plot = { x: box.x + 11, y: box.y + 4, w: box.w - 12, h: box.h - 18 }
    const { top, bottom, step } = this.axisScale(series.flatMap((s) => s.values), true)
    const yOf = (v: number) => plot.y + plot.h - ((v - bottom) / (top - bottom)) * plot.h
    for (let v = bottom; v <= top + step / 2; v += step) {
      const y = yOf(v)
      this.stroke(v === 0 ? '#b9cbc2' : '#edf2ef', v === 0 ? 0.35 : 0.2); doc.line(plot.x, y, plot.x + plot.w, y)
      this.text(shortNumber(v), plot.x - 1.8, y + 1, { size: 6.2, color: palette.muted, align: 'right' })
    }
    const slot = plot.w / groups.length, bw = Math.min(9, (slot * 0.74) / series.length)
    groups.forEach((g, gi) => {
      const start = plot.x + slot * gi + (slot - bw * series.length) / 2
      series.forEach((s, si) => {
        const v = s.values[gi], x = start + si * bw, y0 = yOf(0), y1 = yOf(v)
        this.fill(v < 0 ? palette.red : s.color); doc.roundedRect(x + 0.4, Math.min(y0, y1), bw - 0.8, Math.max(0.6, Math.abs(y1 - y0)), 0.6, 0.6, 'F')
        this.text(shortNumber(v), x + bw / 2, v >= 0 ? y1 - 1.3 : y1 + 3.2, { size: 5.6, color: v < 0 ? palette.red : palette.ink, align: 'center' })
      })
      this.text(g, plot.x + slot * gi + slot / 2, plot.y + plot.h + 4.5, { size: 7, style: 'bold', color: palette.ink, align: 'center' })
    })
    void format
    this.legend(series.map((s) => ({ label: s.name, color: s.color })), box.x + 2, box.y + box.h - 1)
  }

  stackedBar(box: Box, items: Item[], format: (v: number) => string) {
    const { doc } = this
    const total = items.reduce((s, i) => s + i.value, 0) || 1
    let x = box.x
    items.forEach((it, i) => {
      const w = (it.value / total) * box.w
      this.fill(it.color ?? categorical[i % categorical.length]); doc.rect(x, box.y + 2, w, 9, 'F')
      if (w > 9) this.text(`${formatNumber((it.value / total) * 100)} %`, x + w / 2, box.y + 7.8, { size: 7, style: 'bold', color: '#ffffff', align: 'center' })
      x += w
    })
    const colW = box.w / Math.min(items.length, 3)
    items.forEach((it, i) => {
      const cx = box.x + (i % 3) * colW, cy = box.y + 18 + Math.floor(i / 3) * 8
      this.fill(it.color ?? categorical[i % categorical.length]); doc.roundedRect(cx, cy - 2.4, 3, 3, 0.6, 0.6, 'F')
      this.text(this.fit(it.label, colW - 22, 7.2), cx + 5, cy, { size: 7.2, color: palette.ink })
      this.text(format(it.value), cx + colW - 4, cy, { size: 7.2, style: 'bold', color: palette.dark, align: 'right' })
    })
  }
}

// ---------- assemblage des rapports ----------

const columnItems = (rows: string[][], col: number, colorize = true): Item[] => rows
  .map((r, i) => ({ label: r[0], value: parseNumber(r[col] ?? ''), color: colorize ? undefined : categorical[i % categorical.length] }))
  .filter((i) => Number.isFinite(i.value))

let logoCache: Promise<string | null> | null = null
/** Charge le logo officiel (public/regedek-logo.png) en data URL ; le rapport reste générable sans lui. */
function loadLogo() {
  logoCache ??= fetch('/regedek-logo.png')
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('logo'))))
    .then((blob) => new Promise<string | null>((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => resolve(null); reader.readAsDataURL(blob) }))
    .catch(() => { logoCache = null; return null })
  return logoCache
}

async function createPdf(title: string, ctx: ReportContext, accent: string) {
  const [{ jsPDF }, autoTableModule, logo] = await Promise.all([import('jspdf'), import('jspdf-autotable'), loadLogo()])
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: `REGEDEK — ${title}`, subject: title, author: 'REGEDEK SmartWaste', creator: 'REGEDEK SmartWaste (prototype)' })
  return new ReportPdf(doc, autoTableModule.default as unknown as AutoTable, title, ctx, accent, logo)
}

const moduleKpis = (key: ModuleKey, ctx: ReportContext, tone: string): Kpi[] => modules[key].metrics.map((m, i) => ({
  label: m.label, value: withCurrency(m.value, ctx, 1e7), note: m.note, tone: i === 0 ? tone : categorical[(i + 1) % categorical.length],
}))

export async function exportReportPdf(id: ReportId, ctx: ReportContext) {
  const report = findReport(id)
  const c = ctx.currency
  // Les données sources sont en USD : tout est converti ici, avant mise en forme et tracé des graphiques.
  const k = fxFactor(c, ctx.rate)
  const fx = (rows: string[][]) => rows.map((r) => r.map((v) => withCurrency(v, ctx)))
  const mod = (key: ModuleKey) => ({ ...modules[key], rows: fx(modules[key].rows) })
  const points = topPoints.map(([code, commune, rev, cost, res]) => [code, commune, rev * k, cost * k, res * k] as const)
  const money = (v: number) => formatMoney(v, c)
  const shortMoney = (v: number) => `${shortNumber(v)} ${c}`
  const pdf = await createPdf(report.title, ctx, report.color)
  pdf.header(report.description, report.period)

  if (id === 'synthese') {
    pdf.section('Indicateurs clés', 'Situation du réseau sur la période')
    pdf.kpis(networkKpis.map((kpi) => ({ label: kpi.label, value: 'money' in kpi ? formatMoney(kpi.money * k, c, 'signed' in kpi) : kpi.value, note: kpi.note, tone: kpi.tone })))
    pdf.row(78, [
      { title: 'Évolution financière du réseau', subtitle: 'Recettes et charges prévisionnelles · 12 mois', weight: 1.55, draw: (b) => pdf.lineChart(b, months, [{ name: 'Recettes', values: monthlyRevenue.map((v) => v * k), color: palette.green, area: true }, { name: 'Charges', values: monthlyCosts.map((v) => v * k), color: palette.sage }], money) },
      { title: 'Répartition des déchets', subtitle: `${formatNumber(collectedTonnes)} t collectées par mois`, draw: (b) => pdf.donut(b, wasteSplit, { value: `${formatNumber(collectedTonnes)} t`, label: 'par mois' }, (v) => `${formatNumber(v, 1)} %`) },
    ])
    pdf.row(62, [
      { title: 'Performance des points', subtitle: `Sur ${network.operational} points opérationnels`, draw: (b) => pdf.hBarChart(b, performance, (v) => `${v} pts`) },
      { title: 'Excédent des meilleurs points', subtitle: 'Résultat mensuel', weight: 1.2, draw: (b) => pdf.barChart(b, points.map((p, i) => ({ label: p[0], value: p[4], color: categorical[i] })), shortMoney) },
    ])
    pdf.section('Meilleures performances', 'Points de collecte classés par excédent mensuel')
    pdf.table(['Point', 'Commune', `Recettes (${c})`, `Charges (${c})`, `Résultat (${c})`], points.map((p) => [p[0], p[1], formatNumber(p[2]), formatNumber(p[3]), `+${formatNumber(p[4])}`]), { numericFrom: 2 })
    pdf.insight('Potentiel de déploiement', `Déployer ${deploymentPoints} points supplémentaires à Gombe pourrait générer un excédent estimé à +${money(deploymentGain * k)} par mois, selon le scénario réaliste.`)
  }

  if (id === 'performance') {
    const m = mod('Points de collecte')
    pdf.section('Indicateurs du réseau')
    pdf.kpis(moduleKpis('Points de collecte', ctx, report.color))
    pdf.row(70, [
      { title: 'Résultat mensuel par point', subtitle: 'Points opérationnels', weight: 1.3, draw: (b) => pdf.barChart(b, columnItems(m.rows, 3), shortMoney) },
      { title: 'Résultat des points opérationnels', subtitle: `${network.operational} points sur ${network.total} renseignés`, draw: (b) => pdf.donut(b, performance, { value: `${network.operational}`, label: 'points' }, (v) => `${v}`) },
    ])
    pdf.row(52, [{ title: 'Capacité mensuelle par point', subtitle: 'Tonnes traitées par mois', draw: (b) => pdf.hBarChart(b, columnItems(m.rows, 2), (v) => `${v} t`) }])
    pdf.section('Détail des points de collecte')
    pdf.table(m.columns, m.rows)
    pdf.section('Meilleures performances')
    pdf.table(['Point', 'Commune', `Recettes (${c})`, `Charges (${c})`, `Résultat (${c})`], points.map((p) => [p[0], p[1], formatNumber(p[2]), formatNumber(p[3]), `+${formatNumber(p[4])}`]), { numericFrom: 2 })
    pdf.insight('À retenir', m.insight)
  }

  if (id === 'territoires') {
    const m = mod('Territoires & zones')
    pdf.section('Indicateurs de couverture')
    pdf.kpis(moduleKpis('Territoires & zones', ctx, report.color))
    pdf.row(64, [
      { title: 'Couverture par commune', subtitle: 'Part des ménages abonnés', draw: (b) => pdf.hBarChart(b, columnItems(m.rows, 3).map((i) => ({ ...i, color: i.value >= 20 ? palette.green : i.value >= 5 ? palette.moss : palette.amber })), (v) => `${formatNumber(v, 1)} %`, 30) },
      { title: 'Excédent potentiel', subtitle: `Points à créer × résultat d'un point type, par mois (${c})`, draw: (b) => pdf.barChart(b, columnItems(m.rows, 5), shortMoney) },
    ])
    pdf.row(56, [{ title: 'Ménages estimés par commune', draw: (b) => pdf.hBarChart(b, columnItems(m.rows, 1, false), (v) => formatNumber(v)) }])
    pdf.section('Détail des territoires')
    pdf.table(m.columns, m.rows)
    pdf.insight('À retenir', m.insight)
  }

  if (id === 'modele') {
    const sc = mod('Scénarios'), tf = mod('Tarification'), inv = mod('Investissements')
    pdf.section('Scénarios de croissance', 'Hypothèses d’adhésion et de recouvrement')
    pdf.kpis(moduleKpis('Scénarios', ctx, report.color))
    pdf.row(70, [{ title: 'Recettes et résultat par scénario', subtitle: `Montants mensuels (${c})`, draw: (b) => pdf.groupedBars(b, sc.rows.map((r) => r[0]), [{ name: 'Recettes / mois', values: sc.rows.map((r) => parseNumber(r[3])), color: palette.green }, { name: 'Résultat / mois', values: sc.rows.map((r) => parseNumber(r[4])), color: palette.amber }], money) }])
    pdf.table(sc.columns, sc.rows)
    pdf.section('Tarification', 'Offres et recettes estimées')
    pdf.row(62, [
      { title: 'Recettes estimées par offre', draw: (b) => pdf.barChart(b, columnItems(tf.rows, 5), shortMoney) },
      { title: 'Ménages par offre', draw: (b) => pdf.donut(b, columnItems(tf.rows, 3, false), { value: formatNumber(subscribedHouseholds), label: 'ménages' }, (v) => formatNumber(v)) },
    ])
    pdf.table(tf.columns, tf.rows)
    const communes = modules.Tarification.secondary!
    pdf.ensure(40 + communes.rows.length * 8)
    pdf.section(communes.title, communes.subtitle)
    pdf.table(communes.columns, communes.rows.map((r) => r.map((v) => withCurrency(v, ctx))), { totals: communes.totals!.map((v) => withCurrency(v, ctx)) })
    pdf.section('Investissements', 'Coût total par poste (coût unitaire × quantité cible)')
    const capex = inv.rows.map((r, i) => ({ label: r[0], value: parseNumber(r[2]) * parseNumber(r[3]), color: categorical[i % categorical.length] }))
    const capexTotal = capex.reduce((s, i) => s + i.value, 0)
    pdf.row(50, [{ title: 'CAPEX par poste', subtitle: `Total indicatif : ${money(capexTotal)}`, draw: (b) => pdf.hBarChart(b, capex, shortMoney) }])
    pdf.table([...inv.columns, `Total (${c})`], inv.rows.map((r, i) => [...r, formatNumber(capex[i].value)]), { totals: ['Total', '', '', '', '', formatNumber(capexTotal)] })
    pdf.insight('À retenir', `${sc.insight} ${inv.insight}`)
  }

  if (id === 'valorisation') {
    const m = mod('Valorisation')
    pdf.section('Indicateurs de valorisation')
    pdf.kpis(moduleKpis('Valorisation', ctx, report.color))
    pdf.row(66, [
      { title: 'Part du flux par filière', draw: (b) => pdf.donut(b, columnItems(m.rows, 1, false).map((i, k) => ({ ...i, color: wasteSplit[k]?.color ?? palette.mist })), { value: `${formatNumber(collectedTonnes)} t`, label: 'par mois' }, (v) => `${formatNumber(v, 1)} %`) },
      { title: 'Recette nette par filière', subtitle: `Par mois (${c})`, draw: (b) => pdf.barChart(b, columnItems(m.rows, 3).map((i, k) => ({ ...i, color: [palette.green, palette.teal, palette.amber][k] })), shortMoney) },
    ])
    pdf.row(48, [{ title: 'Volume estimé par filière', subtitle: 'Tonnes par mois', draw: (b) => pdf.hBarChart(b, columnItems(m.rows, 2).map((i, k) => ({ ...i, color: [palette.green, palette.teal, palette.amber, palette.sage][k] })), (v) => `${formatNumber(v)} t`) }])
    pdf.section('Détail des filières')
    pdf.table(m.columns, m.rows)
    pdf.insight('À retenir', m.insight)
  }

  if (id === 'recettes') {
    const m = mod('Répartition des recettes')
    pdf.section('Équilibre financier mensuel')
    pdf.kpis(moduleKpis('Répartition des recettes', ctx, report.color))
    const parts = columnItems(m.rows, 1, false)
    pdf.row(42, [{ title: 'Affectation des recettes', subtitle: 'Part de chaque destination', draw: (b) => pdf.stackedBar(b, parts, (v) => `${formatNumber(v, 1)} %`) }])
    pdf.row(58, [
      { title: 'Répartition', draw: (b) => pdf.donut(b, parts, { value: '100 %', label: 'des recettes' }, (v) => `${formatNumber(v, 1)} %`) },
      { title: 'Montants estimés', subtitle: `Par mois (${c})`, draw: (b) => pdf.hBarChart(b, columnItems(m.rows, 2, false), shortMoney) },
    ])
    pdf.section('Détail des affectations')
    pdf.table(m.columns, m.rows)
    pdf.insight('À retenir', m.insight)
  }

  if (id === 'etude') {
    const usd = ctx.study ?? defaultStudy
    const s = convertStudy(computeStudy(usd), k)
    const input = convertStudyInput(usd, k)
    pdf.infoStrip([{ label: 'Point', value: studySite.id }, { label: 'Quartier', value: studySite.area }, { label: 'Opérateur', value: studySite.operator }, { label: 'Mise en service', value: studySite.start }, { label: 'Scénario', value: input.scenario }])
    pdf.section('Résultats financiers', 'Calcul déterministe à partir des hypothèses ci-dessous')
    const negative = s.balance < 0
    pdf.kpis([
      { label: 'Recettes mensuelles', value: money(s.totalIncome), note: `dont ${money(s.collected)} d'abonnements`, tone: palette.green },
      { label: 'Charges mensuelles (OPEX)', value: money(input.opex), note: `${money(input.opex * 0.7)} fixes · ${money(input.opex * 0.3)} variables`, tone: palette.sage },
      { label: 'Résultat d’exploitation', value: formatMoney(s.balance, c, true), note: negative ? 'Déficit à couvrir' : 'Excédent mensuel', tone: negative ? palette.red : palette.green },
      { label: 'Taux de couverture', value: `${formatNumber(s.coverage, 1)} %`, note: 'Recettes / charges', tone: s.coverage >= 100 ? palette.teal : palette.amber },
      { label: 'Seuil de rentabilité', value: `${formatNumber(s.breakEven)} abonnés`, note: `${formatNumber(s.projected)} abonnés prévus`, tone: palette.moss },
      { label: 'Retour sur investissement', value: s.payback ? `${formatNumber(s.payback, 1)} ans` : 'Non atteint', note: `CAPEX ${money(input.capex)}`, tone: s.payback ? palette.green : palette.red },
    ])
    const cumulative = Array.from({ length: 13 }, (_, m) => -input.capex + s.balance * m * 3)
    pdf.row(76, [
      { title: 'Trésorerie cumulée', subtitle: 'CAPEX inclus · par trimestre sur 3 ans', weight: 1.5, draw: (b) => pdf.lineChart(b, cumulative.map((_, i) => (i === 0 ? 'T0' : `T${i}`)), [{ name: 'Trésorerie cumulée', values: cumulative, color: s.balance > 0 ? palette.green : palette.red, area: true }], money) },
      { title: 'Composition des recettes', subtitle: 'Par mois', draw: (b) => pdf.donut(b, [{ label: 'Abonnements', value: s.collected, color: palette.green }, { label: 'PET & bio-makala', value: input.otherRevenue, color: palette.moss }], { value: shortNumber(s.totalIncome), label: c }, shortMoney) },
    ])
    pdf.section('Hypothèses de l’étude')
    pdf.table(['Paramètre', 'Valeur', 'Paramètre', 'Valeur'], [
      ['Ménages accessibles', formatNumber(input.households), 'Valorisation nette', money(input.otherRevenue)],
      ['Taux d’adhésion', `${input.adoption} %`, 'Charges d’exploitation (OPEX)', money(input.opex)],
      ['Forfait mensuel', money(input.fee), 'Investissement initial (CAPEX)', money(input.capex)],
      ['Taux de recouvrement', `${input.recovery} %`, 'Tarif d’équilibre indicatif', money(s.equilibriumFee)],
    ])
    pdf.section('Comparaison des scénarios', 'La colonne du scénario actif reprend les valeurs saisies')
    pdf.row(70, [{ title: 'Recettes, charges et résultat mensuels', subtitle: `En ${c}`, draw: (b) => pdf.groupedBars(b, s.scenarioSummaries.map((x) => (x.name === input.scenario ? `${x.name} (actif)` : x.name)), [
      { name: 'Recettes', values: s.scenarioSummaries.map((x) => x.revenue), color: palette.green },
      { name: 'Charges', values: s.scenarioSummaries.map((x) => x.opex), color: palette.sage },
      { name: 'Résultat', values: s.scenarioSummaries.map((x) => x.balance), color: palette.amber },
    ], money) }])
    pdf.table(['Indicateur', ...s.scenarioSummaries.map((x) => x.name)], [
      ['Taux d’adhésion', ...s.scenarioSummaries.map((x) => `${x.adoption} %`)],
      ['Taux de recouvrement', ...s.scenarioSummaries.map((x) => `${x.recovery} %`)],
      ['Abonnés prévisionnels', ...s.scenarioSummaries.map((x) => formatNumber(x.subscribers))],
      ['Valorisation nette', ...s.scenarioSummaries.map((x) => money(x.valuation))],
      ['Recettes mensuelles', ...s.scenarioSummaries.map((x) => money(x.revenue))],
      ['Charges mensuelles', ...s.scenarioSummaries.map((x) => money(x.opex))],
      ['Résultat mensuel', ...s.scenarioSummaries.map((x) => formatMoney(x.balance, c, true))],
    ], { numericFrom: 1 })
    pdf.insight(s.balance > 0 ? 'Recommandation · scénario viable' : 'Recommandation · hypothèses à réviser', s.balance > 0
      ? `Le point génère un excédent mensuel estimé à ${money(s.balance)}. Confirmez le tarif, le recouvrement et les débouchés de valorisation avant validation.`
      : `Le déficit mensuel estimé est de ${money(Math.abs(s.balance))}. Révisez le tarif, le nombre d'abonnés ou la structure de coûts.`, s.balance > 0 ? palette.green : palette.red)
  }

  if (id === 'investisseur') {
    const a = ctx.invest ?? defaultInvest
    const r = computeInvestment(a)
    const sens = sensitivity(a), stress = stressTests(a), breaks = breakpoints(a)
    const signed = (v: number) => formatMoney(v * k, c, true)
    const short = (v: number) => `${shortNumber(v * k)} ${c}`
    const p = (v: number | null, d = 1) => (v === null ? 'n.d.' : `${formatNumber(v, d)} %`)
    const ratio = (v: number | null) => (v === null ? '-' : formatNumber(v, 2))
    const yrs = (v: number | null) => (v === null ? `> ${HORIZON} ans` : `${formatNumber(v, 1)} ans`)
    const verdict = baseVerdict(r)
    pdf.infoStrip([{ label: 'Programme', value: `${a.points} nouveaux points` }, { label: 'Investissement', value: short(a.capex) }, { label: 'Horizon', value: `${START_YEAR} - ${START_YEAR + HORIZON - 1}` }, { label: 'Taux d’actualisation', value: `${formatNumber(a.discountRate, 1)} %` }])
    pdf.section('Synthèse pour l’investisseur', 'Rentabilité, liquidité et capacité de remboursement')
    const good = palette.green, bad = palette.red
    pdf.kpis([
      { label: 'VAN du projet', value: signed(r.npv), note: `à ${formatNumber(a.discountRate, 1)} %, sans valeur résiduelle`, tone: r.npv >= 0 ? good : bad },
      { label: 'TRI du projet', value: p(r.irr), note: `rendement exigé ${formatNumber(a.discountRate, 1)} %`, tone: r.irr !== null && r.irr >= a.discountRate ? good : bad },
      { label: 'TRI des fonds propres', value: p(r.equityIrr), note: `${short(r.equity)} de fonds propres`, tone: palette.teal },
      { label: 'Délai de récupération', value: yrs(r.payback), note: `actualisé : ${yrs(r.discountedPayback)}`, tone: palette.amber },
      { label: 'Besoin de financement max.', value: short(r.peakFunding), note: 'creux de trésorerie cumulée', tone: palette.sage },
      { label: 'DSCR minimal', value: ratio(r.minDscr), note: `moyenne ${ratio(r.avgDscr)} - seuil ${formatNumber(DSCR_COVENANT, 1)}`, tone: r.minDscr === null || r.minDscr >= DSCR_COVENANT ? good : bad },
    ])
    const resisted = stress.filter((s) => s.verdict === 'Résiste').length
    const rec = breaks[0]
    const fragile = resisted < stress.length / 2 || (rec.threshold !== null && rec.current - rec.threshold < 5)
    const robust = `${fragile ? 'Robustesse : plan fragile, à sécuriser.' : 'Robustesse : plan robuste.'} Le plan résiste à ${resisted} des ${stress.length} chocs testés${rec.threshold !== null ? ` ; la VAN s'annule si le recouvrement passe sous ${formatNumber(rec.threshold, 1)} % (actuel ${formatNumber(rec.current)} %)` : ''}. Hypothèses à sécuriser en priorité : « ${sens[0].label} » et « ${sens[1].label} ».`
    pdf.insight(`Avis : ${verdict === 'Résiste' ? 'programme rentable et finançable' : verdict === 'Sous tension' ? 'programme sous tension' : 'programme en rupture'}`, `Le programme de ${a.points} points dégage une VAN de ${signed(r.npv)} et un TRI de ${p(r.irr)} pour un rendement exigé de ${formatNumber(a.discountRate, 1)} %. Le DSCR minimal est de ${ratio(r.minDscr)}. ${robust} Le détail figure en pages suivantes.`, verdict === 'Résiste' && !fragile ? palette.green : verdict === 'Sous tension' ? palette.amber : palette.red)
    pdf.section('Montage financier', 'Origine et utilisation des fonds')
    pdf.row(58, [
      { title: 'Origine des fonds', subtitle: short(r.totalCapex), draw: (b) => pdf.donut(b, [{ label: 'Subvention', value: r.grant * k, color: palette.moss }, { label: 'Prêt', value: r.loan * k, color: palette.green }, { label: 'Fonds propres', value: r.equity * k, color: palette.teal }], { value: `${shortNumber(r.totalCapex * k)}`, label: c }, (v) => `${shortNumber(v)} ${c}`) },
      { title: 'Utilisation des fonds', subtitle: 'Postes de la page Investissements', draw: (b) => pdf.hBarChart(b, fundUses(a).map((u, i) => ({ label: u.label, value: u.value * k, color: categorical[i % categorical.length] })), (v) => `${shortNumber(v)} ${c}`) },
    ])
    pdf.section(`Projection financière ${START_YEAR} - ${START_YEAR + HORIZON - 1}`, 'Flux de trésorerie disponibles du projet (fin d’année)')
    pdf.row(64, [
      { title: 'Flux annuel disponible', subtitle: c, draw: (b) => pdf.barChart(b, r.rows.map((y) => ({ label: String(y.year), value: y.fcf * k, color: y.fcf < 0 ? palette.red : palette.green })), (v) => shortNumber(v)) },
      { title: 'Trésorerie cumulée', subtitle: c, draw: (b) => pdf.lineChart(b, r.rows.map((y) => String(y.year).slice(2)), [{ name: 'Cumul', values: r.rows.map((y) => y.cumulative * k), color: palette.dark, area: true }], (v) => shortNumber(v)) },
    ])
    pdf.table(['Année', 'Points', `Recettes (k ${c})`, `Charges (k ${c})`, `EBE (k ${c})`, `Impôt (k ${c})`, `Invest. (k ${c})`, `Flux (k ${c})`, `Cumul (k ${c})`, 'DSCR'], r.rows.map((y) => [y.year, y.pointsOpen, formatNumber(Math.round(y.revenue * k / 1000)), formatNumber(Math.round(y.charges * k / 1000)), formatNumber(Math.round(y.ebitda * k / 1000)), formatNumber(Math.round(y.tax * k / 1000)), formatNumber(Math.round((y.capex + y.renewal) * k / 1000)), formatNumber(Math.round(y.fcf * k / 1000)), formatNumber(Math.round(y.cumulative * k / 1000)), y.dscr === null ? (y.debtService > 0 ? 'différé' : '-') : formatNumber(y.dscr, 2)]), { numericFrom: 1 })
    pdf.section('Capacité de remboursement', `Prêt de ${short(r.loan)} à ${formatNumber(a.loanRate, 1)} % sur ${a.loanYears} ans dont ${a.graceYears} an(s) de différé`)
    const dscrYears = r.rows.filter((y) => y.dscr !== null)
    if (dscrYears.length) pdf.row(52, [{ title: 'DSCR par année', subtitle: `Seuil bancaire usuel : ${formatNumber(DSCR_COVENANT, 1)}`, draw: (b) => pdf.barChart(b, dscrYears.map((y) => ({ label: String(y.year), value: Math.round(y.dscr! * 100) / 100, color: y.dscr! < 1 ? palette.red : y.dscr! < DSCR_COVENANT ? palette.amber : palette.green })), (v) => formatNumber(v, 2)) }])
    pdf.section('Sensibilité de la VAN', 'Une hypothèse varie à la fois, les autres restent au plan de base')
    pdf.row(Math.max(60, 20 + sens.length * 8), [{ title: 'Tornado de sensibilité', subtitle: `VAN en ${c} - orange : dégradation, rouge : VAN négative, vert : amélioration`, draw: (b) => pdf.tornado(b, sens.map((x) => ({ label: x.label, low: x.low * k, high: x.high * k, lowLabel: x.lowLabel, highLabel: x.highLabel })), r.npv * k, (v) => `${shortNumber(v)} ${c}`) }])
    pdf.table(['Hypothèse', 'Défavorable', `VAN (${c})`, 'Favorable', `VAN (${c})`], sens.map((x) => [x.label, ` ${x.lowLabel}`, formatMoney(x.low * k, c, true), ` ${x.highLabel}`, formatMoney(x.high * k, c, true)]))
    pdf.ensure(40 + stress.length * 10)
    pdf.section('Tests de résistance', 'Chocs défavorables appliqués au plan de base')
    pdf.table(['Choc', 'Hypothèse', `VAN (${c})`, 'TRI', 'DSCR min.', 'Verdict'], stress.map((x) => [x.name, ` ${x.detail}`, `${x.npv > 0 ? '+' : x.npv < 0 ? '-' : ''}${shortNumber(Math.abs(x.npv) * k)} ${c}`, p(x.irr), ratio(x.minDscr), x.verdict]))
    pdf.ensure(40 + breaks.length * 9)
    pdf.section('Seuils de rupture', 'Valeur à partir de laquelle la VAN devient nulle (ou le DSCR tombe à 1)')
    pdf.table(['Hypothèse', 'Valeur actuelle', 'Seuil de rupture', 'Marge'], breaks.map((b) => {
      const f = (v: number) => (b.money ? (b.digits ? `${formatNumber(v * k, b.digits)} ${c}` : formatMoney(v * k, c)) : `${formatNumber(v, b.digits)} ${b.unit}`)
      const margin = b.threshold === null ? null : b.direction === 'min' ? b.current - b.threshold : b.threshold - b.current
      return [b.label, f(b.current), b.threshold === null ? 'Hors plage' : f(b.threshold), margin === null ? '-' : b.unit === '%' ? `${formatNumber(margin, 1)} pts` : `${formatNumber(margin / (b.current || 1) * 100, 1)} %`]
    }))
    pdf.ensure(60)
    pdf.section('Hypothèses du plan', 'Montants en USD convertis dans la devise du rapport')
    pdf.table(['Groupe', 'Hypothèse', 'Valeur'], investFields.flatMap((g) => g.fields.map((fl) => [g.group, fl.label, fl.money ? formatMoney(a[fl.key] * k, c) : `${formatNumber(a[fl.key], 1)} ${fl.unit}`])))
    pdf.insight('Méthode et limites', `Analyse incrémentale du programme (flux des nouveaux points uniquement), points mis en service à 60 % la première année et 40 % la deuxième, 6 mois d'exploitation l'année d'ouverture, impôt avec report des pertes, renouvellement des équipements à partir de la 4e année, aucune valeur résiduelle (approche prudente). Les données sont des valeurs de démonstration à valider par les équipes REGEDEK, un audit des hypothèses et les partenaires financiers.`, palette.dark)
  }

  pdf.save(`regedek-${slug(report.title)}.pdf`)
}

const moduleCharts: Partial<Record<ModuleKey, { title: string; col: number; kind: 'bars' | 'hbars' | 'donut'; unit?: string; money?: boolean }>> = {
  'Points de collecte': { title: 'Résultat mensuel par point', col: 3, kind: 'bars', money: true },
  'Territoires & zones': { title: 'Excédent potentiel par commune', col: 5, kind: 'hbars', money: true },
  'Scénarios': { title: 'Résultat mensuel par scénario', col: 4, kind: 'bars', money: true },
  'Tarification': { title: 'Recettes estimées par offre', col: 5, kind: 'bars', money: true },
  'Investissements': { title: 'Quantité cible par poste', col: 3, kind: 'hbars' },
  'Valorisation': { title: 'Part du flux par filière', col: 1, kind: 'donut', unit: '%' },
  'Répartition des recettes': { title: 'Part des recettes par destination', col: 1, kind: 'donut', unit: '%' },
}

/** Rapport PDF d'une page module, à partir des lignes actuellement affichées (recherche et filtre appliqués). */
export async function exportModulePdf(key: ModuleKey, rows: string[][], ctx: ReportContext) {
  const m = modules[key]
  rows = rows.map((r) => r.map((v) => withCurrency(v, ctx)))
  const pdf = await createPdf(m.title, ctx, palette.green)
  pdf.header(m.description, `${rows.length} lignes exportées`)
  pdf.section('Indicateurs')
  pdf.kpis(moduleKpis(key, ctx, palette.green))
  const chart = moduleCharts[key]
  if (chart) {
    const items = columnItems(rows, chart.col, chart.kind !== 'donut')
    const format = (v: number) => (chart.money ? `${shortNumber(v)} ${ctx.currency}` : chart.unit ? `${formatNumber(v)} ${chart.unit}` : formatNumber(v))
    if (items.length) pdf.row(chart.kind === 'hbars' ? Math.max(40, 18 + items.length * 9) : 66, [{ title: chart.title, subtitle: 'Lignes affichées au moment de l’export', draw: (b) => (chart.kind === 'bars' ? pdf.barChart(b, items, format) : chart.kind === 'hbars' ? pdf.hBarChart(b, items, format) : pdf.donut(b, items, { value: `${items.length}`, label: 'entrées' }, format)) }])
  }
  pdf.section(`${m.title} — vue détaillée`, `${rows.length} lignes`)
  pdf.table(m.columns, rows)
  if (m.secondary) {
    pdf.ensure(40 + m.secondary.rows.length * 8) // titre et tableau sur la même page
    pdf.section(m.secondary.title, m.secondary.subtitle)
    pdf.table(m.secondary.columns, m.secondary.rows.map((r) => r.map((v) => withCurrency(v, ctx))), m.secondary.totals ? { totals: m.secondary.totals.map((v) => withCurrency(v, ctx)) } : {})
  }
  pdf.insight('Point de vigilance', m.insight)
  pdf.save(`regedek-${slug(m.title)}.pdf`)
}
