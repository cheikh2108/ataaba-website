import ExcelJS from 'exceljs'
import { isAdmin } from '@/lib/admin-auth'
import { applyAdminFilter, formatDateDakar, listInscriptions, parseAdminFilter, STATUT_LABELS } from '@/lib/inscriptions'
import { loadCatalogue } from '@/lib/catalogue'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** Fichier Excel des inscrits (toutes formations, ou une seule avec ?formation=slug). */
export async function GET(req: Request) {
  if (!isAdmin()) return new Response('Accès refusé', { status: 401 })

  const { formations, sessions } = await loadCatalogue()
  const params = Object.fromEntries(new URL(req.url).searchParams)
  const filter = parseAdminFilter(params, formations.map((f) => f.slug))
  const formation = filter.formation ? formations.find((f) => f.slug === filter.formation) : undefined
  const rows = applyAdminFilter(await listInscriptions(), filter)
  const sessionTitle = (id: string) => sessions.find((s) => s.id === id)?.title ?? id

  const wb = new ExcelJS.Workbook()
  wb.creator = 'ATAABA EXPERTISE'
  wb.created = new Date()
  const ws = wb.addWorksheet('Inscrits', { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = [
    { header: 'Date', key: 'date', width: 18 },
    { header: 'Nom', key: 'nom', width: 20 },
    { header: 'Prénom(s)', key: 'prenoms', width: 24 },
    { header: 'Téléphone', key: 'telephone', width: 16 },
    { header: 'Formation choisie', key: 'formation', width: 42 },
    { header: '2e programme', key: 'formation2', width: 36 },
    { header: 'Formule', key: 'formule', width: 18 },
    { header: 'Session', key: 'session', width: 36 },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Profil', key: 'profil', width: 26 },
    { header: 'Statut', key: 'statut', width: 14 },
  ]
  for (const r of rows) {
    ws.addRow({
      date: formatDateDakar(r.createdAt),
      nom: r.nom.toUpperCase(),
      prenoms: r.prenoms,
      telephone: r.telephone,
      formation: r.formationTitre,
      formation2: r.formation2Titre ?? '',
      formule: r.formule === 'double' ? 'Double programme' : 'Programme simple',
      session: sessionTitle(r.session),
      email: r.email ?? '',
      profil: r.profil ?? '',
      statut: STATUT_LABELS[r.statut],
    })
  }
  const header = ws.getRow(1)
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A6B' } }
  header.alignment = { vertical: 'middle' }
  header.height = 22
  ws.autoFilter = { from: 'A1', to: 'K1' }

  const buffer = await wb.xlsx.writeBuffer()
  const day = new Date().toLocaleDateString('fr-CA', { timeZone: 'Africa/Dakar' })
  const filename = `inscrits-ataaba${formation ? `-${formation.slug}` : ''}-${day}.xlsx`
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
