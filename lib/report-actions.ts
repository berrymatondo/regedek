// Points d'entrée des exports (PDF ou CSV), avec enregistrement dans l'historique de session.
import type { ModuleKey } from '@/lib/module-data'
import { modules } from '@/lib/module-data'
import { exportModuleCsv, exportReportCsv, findReport, recordReport, type ReportContext, type ReportId } from '@/lib/reports'

export type ExportFormat = 'PDF' | 'CSV'

export async function downloadReport(id: ReportId, format: ExportFormat, ctx: ReportContext) {
  if (format === 'PDF') {
    const { exportReportPdf } = await import('@/lib/pdf-report')
    await exportReportPdf(id, ctx)
  } else {
    exportReportCsv(id, ctx)
  }
  recordReport(findReport(id).title, format, ctx)
}

export async function downloadModule(key: ModuleKey, rows: string[][], format: ExportFormat, ctx: ReportContext) {
  if (format === 'PDF') {
    const { exportModulePdf } = await import('@/lib/pdf-report')
    await exportModulePdf(key, rows, ctx)
  } else {
    exportModuleCsv(key, rows, ctx)
  }
  recordReport(modules[key].title, format, ctx)
}
