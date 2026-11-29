import { Service } from '@angular/core';
import type { jsPDF as JsPdf } from 'jspdf';
import type { CellObject, WorkSheet } from 'xlsx';
import { DashboardReport, MoviePeriodRow } from './report';

export interface ReportExportContext {
  periodLabel: string;
  from: Date;
  to: Date;
}

interface PdfColumn {
  header: string;
  width: number;
  align?: 'left' | 'right';
}

const MARGIN = 14;
const PRIMARY = '#1D51FE';

@Service()
export class ReportExport {
  async toExcel(report: DashboardReport, context: ReportExportContext): Promise<void> {
    const XLSX = await import('xlsx');
    const workbook = XLSX.utils.book_new();
    const dateRange = `${this._formatDate(context.from)} - ${this._formatDate(context.to)}`;

    const summarySheet = XLSX.utils.aoa_to_sheet([
      ['Reporte de facturación'],
      ['Período', context.periodLabel],
      ['Desde', this._formatDate(context.from)],
      ['Hasta', this._formatDate(context.to)],
      [],
      ['Indicador', 'Valor'],
      ['Facturación', report.summary.billing],
      ['Órdenes pagadas', report.summary.orders],
      ['Entradas vendidas', report.summary.tickets],
      ['Unidades de candy bar', report.summary.candyUnits],
      ['Ticket promedio', report.summary.averageOrder],
    ]);
    summarySheet['!cols'] = [
      { wch: 24 },
      { wch: Math.max(dateRange.length, context.periodLabel.length) + 2 },
    ];
    this._setCurrency(summarySheet, 'B', 7);
    this._setCurrency(summarySheet, 'B', 11);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen');

    const billingSheet = XLSX.utils.json_to_sheet(
      report.billing.map((row) => ({
        Orden: row.code,
        Fecha: this._formatDateTime(new Date(row.createdAt)),
        Película: row.movie,
        Sala: row.room,
        Entradas: row.tickets,
        Subtotal: row.subtotal,
        Descuento: row.discount,
        Total: row.total,
      })),
    );
    billingSheet['!cols'] = [
      { wch: 16 },
      { wch: 19 },
      { wch: 32 },
      { wch: 14 },
      { wch: 11 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
    ];
    this._setCurrency(billingSheet, 'F', report.billing.length + 1);
    this._setCurrency(billingSheet, 'G', report.billing.length + 1);
    this._setCurrency(billingSheet, 'H', report.billing.length + 1);
    XLSX.utils.book_append_sheet(workbook, billingSheet, 'Facturación');

    XLSX.utils.book_append_sheet(
      workbook,
      this._moviePeriodSheet(report.weeklyMovies, XLSX),
      'Películas por semana',
    );
    XLSX.utils.book_append_sheet(
      workbook,
      this._moviePeriodSheet(report.monthlyMovies, XLSX),
      'Películas por mes',
    );

    const candySheet = XLSX.utils.json_to_sheet(
      report.candy.map((row) => ({
        Producto: row.name,
        Unidades: row.units,
        Ingresos: row.revenue,
      })),
    );
    candySheet['!cols'] = [{ wch: 32 }, { wch: 12 }, { wch: 16 }];
    this._setCurrency(candySheet, 'C', report.candy.length + 1);
    XLSX.utils.book_append_sheet(workbook, candySheet, 'Candy Bar');

    XLSX.writeFile(workbook, `reporte-facturacion_${this._fileDate(context.to)}.xlsx`);
  }

  async toPdf(report: DashboardReport, context: ReportExportContext): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const contentWidth = pageWidth - MARGIN * 2;
    let y = this._pdfHeader(doc, context, contentWidth);

    y = this._pdfSummary(doc, report, y, contentWidth);
    y += 10;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(29, 29, 29);
    doc.text('Detalle de facturación', MARGIN, y);
    y += 6;

    y = this._pdfTable(
      doc,
      [
        { header: 'Orden', width: 0.1 },
        { header: 'Fecha', width: 0.14, align: 'right' },
        { header: 'Película', width: 0.28 },
        { header: 'Sala', width: 0.11 },
        { header: 'Entradas', width: 0.09, align: 'right' },
        { header: 'Subtotal', width: 0.1, align: 'right' },
        { header: 'Descuento', width: 0.1, align: 'right' },
        { header: 'Total', width: 0.08, align: 'right' },
      ],
      report.billing.map((row) => [
        row.code,
        this._formatDateTime(new Date(row.createdAt)),
        row.movie,
        row.room,
        String(row.tickets),
        this._currency(row.subtotal),
        this._currency(row.discount),
        this._currency(row.total),
      ]),
      y,
      contentWidth,
      'No hay ventas en el período seleccionado.',
    );

    y = this._pdfSectionTitle(doc, 'Películas más vistas por semana', y, contentWidth);
    y = this._pdfTable(
      doc,
      [
        { header: 'Semana', width: 0.2 },
        { header: 'Película', width: 0.6 },
        { header: 'Entradas', width: 0.2, align: 'right' },
      ],
      report.weeklyMovies.map((row) => [row.label, row.movie, String(row.tickets)]),
      y,
      contentWidth,
      'Sin datos para el período seleccionado.',
    );

    y = this._pdfSectionTitle(doc, 'Películas más vistas por mes', y, contentWidth);
    y = this._pdfTable(
      doc,
      [
        { header: 'Mes', width: 0.2 },
        { header: 'Película', width: 0.6 },
        { header: 'Entradas', width: 0.2, align: 'right' },
      ],
      report.monthlyMovies.map((row) => [row.label, row.movie, String(row.tickets)]),
      y,
      contentWidth,
      'Sin datos para el período seleccionado.',
    );

    y = this._pdfSectionTitle(doc, 'Productos más vendidos del candy bar', y, contentWidth);
    this._pdfTable(
      doc,
      [
        { header: 'Producto', width: 0.5 },
        { header: 'Unidades', width: 0.2, align: 'right' },
        { header: 'Ingresos', width: 0.3, align: 'right' },
      ],
      report.candy.map((row) => [row.name, String(row.units), this._currency(row.revenue)]),
      y,
      contentWidth,
      'Sin datos para el período seleccionado.',
    );

    this._pdfFooter(doc, context);
    doc.save(`reporte-facturacion_${this._fileDate(context.to)}.pdf`);
  }

  private _moviePeriodSheet(rows: MoviePeriodRow[], XLSX: typeof import('xlsx')): WorkSheet {
    const periods = new Map<string, string>();
    const movies: string[] = [];

    for (const row of rows) {
      periods.set(row.period, row.label);
      if (!movies.includes(row.movie)) movies.push(row.movie);
    }

    const counts = new Map<string, Map<string, number>>();
    for (const row of rows) {
      const byMovie = counts.get(row.period) ?? new Map<string, number>();
      byMovie.set(row.movie, row.tickets);
      counts.set(row.period, byMovie);
    }

    const sheet = XLSX.utils.json_to_sheet(
      Array.from(periods.entries()).map(([period, label]) => {
        const entry: Record<string, string | number> = { Período: label };
        for (const movie of movies) {
          entry[movie] = counts.get(period)?.get(movie) ?? 0;
        }

        return entry;
      }),
    );

    sheet['!cols'] = [{ wch: 24 }, ...movies.map(() => ({ wch: 26 }))];

    return sheet;
  }

  private _setCurrency(sheet: WorkSheet, column: string, lastRow: number): void {
    for (let row = 2; row <= lastRow; row += 1) {
      const cell = sheet[`${column}${row}`] as CellObject | undefined;
      if (cell) cell.z = '"$"#,##0.00';
    }
  }

  private _pdfHeader(doc: JsPdf, context: ReportExportContext, contentWidth: number): number {
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFillColor(...this._rgb(PRIMARY));
    doc.rect(0, 0, pageWidth, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('IMANGO CINE', MARGIN, 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Reporte de facturación', MARGIN, 20);
    doc.text(context.periodLabel, pageWidth - MARGIN, 12, { align: 'right' });
    doc.setFontSize(8);
    doc.text(`Generado el ${this._formatDateTime(new Date())}`, pageWidth - MARGIN, 20, {
      align: 'right',
    });

    doc.setTextColor(29, 29, 29);
    doc.setDrawColor(220, 220, 224);
    doc.line(MARGIN, 33, MARGIN + contentWidth, 33);

    return 41;
  }

  private _pdfSummary(
    doc: JsPdf,
    report: DashboardReport,
    y: number,
    contentWidth: number,
  ): number {
    const values = [
      ['Facturación', this._currency(report.summary.billing)],
      ['Órdenes pagadas', String(report.summary.orders)],
      ['Entradas vendidas', String(report.summary.tickets)],
      ['Unidades candy', String(report.summary.candyUnits)],
      ['Ticket promedio', this._currency(report.summary.averageOrder)],
    ];
    const cardWidth = contentWidth / values.length;

    doc.setFillColor(246, 247, 250);
    doc.roundedRect(MARGIN, y - 6, contentWidth, 18, 2, 2, 'F');

    values.forEach(([label, value], index) => {
      const x = MARGIN + cardWidth * index + 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 128);
      doc.text(label, x, y + 1);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(29, 29, 29);
      doc.text(value, x, y + 8);
    });

    return y + 18;
  }

  private _pdfSectionTitle(doc: JsPdf, title: string, y: number, contentWidth: number): number {
    let currentY = y + 12;
    if (currentY > doc.internal.pageSize.getHeight() - 24) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(29, 29, 29);
    doc.text(title, MARGIN, currentY);
    doc.setDrawColor(220, 220, 224);
    doc.line(MARGIN, currentY + 3, MARGIN + contentWidth, currentY + 3);

    return currentY + 9;
  }

  private _pdfTable(
    doc: JsPdf,
    columns: PdfColumn[],
    rows: string[][],
    startY: number,
    contentWidth: number,
    emptyMessage: string,
  ): number {
    const pageHeight = doc.internal.pageSize.getHeight();
    const bottomLimit = pageHeight - 18;
    const widths = columns.map((column) => column.width * contentWidth);
    let y = startY;

    const drawHeader = (): void => {
      if (y > bottomLimit - 14) {
        doc.addPage();
        y = 20;
      }

      doc.setFillColor(...this._rgb(PRIMARY));
      doc.rect(MARGIN, y - 5, contentWidth, 9, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);

      let x = MARGIN;
      columns.forEach((column, index) => {
        const align = column.align ?? 'left';
        const textX = align === 'right' ? x + widths[index] - 2 : x + 2;
        doc.text(column.header, textX, y, { align });
        x += widths[index];
      });

      y += 9;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(40, 40, 44);
    };

    drawHeader();

    const body = rows.length ? rows : [[emptyMessage, ...columns.slice(1).map(() => '')]];

    body.forEach((row, rowIndex) => {
      const lines = row.map((value, index) => doc.splitTextToSize(value, widths[index] - 4));
      const rowHeight = Math.max(...lines.map((line) => line.length)) * 4 + 4;

      if (y + rowHeight > bottomLimit) {
        doc.addPage();
        y = 20;
        drawHeader();
      }

      if (rowIndex % 2 === 1) doc.setFillColor(246, 247, 250);
      else doc.setFillColor(255, 255, 255);
      doc.rect(MARGIN, y - 4, contentWidth, rowHeight, 'F');

      let x = MARGIN;
      lines.forEach((line, index) => {
        const align = columns[index].align ?? 'left';
        const textX = align === 'right' ? x + widths[index] - 2 : x + 2;
        doc.text(line, textX, y, { align });
        x += widths[index];
      });

      y += rowHeight;
    });

    doc.setDrawColor(230, 230, 234);
    doc.line(MARGIN, y - 3, MARGIN + contentWidth, y - 3);

    return y + 2;
  }

  private _pdfFooter(doc: JsPdf, context: ReportExportContext): void {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const pages = doc.getNumberOfPages();

    for (let page = 1; page <= pages; page += 1) {
      doc.setPage(page);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(136, 136, 140);
      doc.text(context.periodLabel, MARGIN, pageHeight - 7);
      doc.text(`${page} / ${pages}`, pageWidth - MARGIN, pageHeight - 7, { align: 'right' });
    }
  }

  private _currency(value: number): string {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
    }).format(value);
  }

  private _formatDate(value: Date): string {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(value);
  }

  private _formatDateTime(value: Date): string {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(value);
  }

  private _fileDate(value: Date): string {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(
      value.getDate(),
    ).padStart(2, '0')}`;
  }

  private _rgb(hex: string): [number, number, number] {
    const value = hex.replace('#', '');
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16),
    ];
  }
}
