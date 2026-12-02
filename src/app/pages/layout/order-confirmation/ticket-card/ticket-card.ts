import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, LOCALE_ID, resource } from '@angular/core';
import { MinuteToHoursPipe } from '@app/pipes';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

@Component({
  imports: [CommonModule, MinuteToHoursPipe],
  selector: 'app-ticket-card',
  styleUrl: './ticket-card.scss',
  templateUrl: './ticket-card.html',
})
export class TicketCard {
  private readonly _locale = inject(LOCALE_ID);
  private readonly _datePipe = new DatePipe(this._locale);
  private readonly _currencyPipe = new CurrencyPipe(this._locale);
  private readonly _durationPipe = new MinuteToHoursPipe();

  readonly order = input.required<any>();

  readonly qr = resource({
    params: () => this.order()?.code,
    loader: ({ params: code }) =>
      code
        ? QRCode.toDataURL(code, {
            width: 512,
            margin: 1,
            errorCorrectionLevel: 'M',
          })
        : Promise.resolve(''),
  });

  private readonly _tickets = computed<any[]>(() => this.order()?.tickets ?? []);

  readonly movie = computed<any>(() => this.order()?.showtimes?.movies ?? {});
  readonly showtime = computed<any>(() => this.order()?.showtimes ?? {});
  readonly room = computed<any>(() => this.order()?.showtimes?.rooms ?? {});
  readonly orderItems = computed<any[]>(() => this.order()?.order_items ?? []);

  readonly buyer = computed<any | null>(() => {
    const orderId = this.order()?.id;

    if (!orderId) return null;

    try {
      const raw = sessionStorage.getItem('imangocine_order_buyer');

      if (!raw) return null;

      const buyer = JSON.parse(raw);

      return buyer?.orderId === orderId ? buyer : null;
    } catch {
      return null;
    }
  });

  readonly seatCodes = computed(() =>
    this._tickets()
      .map((seat: any) => seat.seat_code)
      .join(', '),
  );

  money(value: any): string {
    return this._money(value);
  }

  languageLabel(language?: string): string {
    return this._languageLabel(language);
  }

  itemName(item: any): string {
    return item?.combo?.name ?? item?.product?.name ?? 'Producto';
  }

  download(): void {
    const dataUrl = this.qr.value();
    if (!dataUrl) return;

    const link = document.createElement('a');

    link.href = dataUrl;
    link.download = `ticket-${this.order()?.code}.png`;

    link.click();
  }

  downloadPdf(): void {
    const order = this.order();
    const qrDataUrl = this.qr.value();

    if (!order || !qrDataUrl) return;

    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const margin = 18;
    const pageWidth = doc.internal.pageSize.getWidth();
    const contentWidth = pageWidth - margin * 2;
    const qrSize = 42;
    const qrX = pageWidth - margin - qrSize;

    const showtime = order.showtimes ?? {};
    const movie = showtime.movies ?? {};
    const room = showtime.rooms ?? {};
    const tickets = this._tickets();

    doc.setFillColor(29, 81, 254);
    doc.rect(0, 0, pageWidth, 32, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('IMANGO CINE', margin, 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Comprobante de compra', margin, 24);

    doc.setFontSize(9);
    doc.text(`Orden ${this._format(order.code)}`, pageWidth - margin, 16, {
      align: 'right',
    });
    doc.text(this._formatDate(order.created_at, "d 'de' MMMM 'de' yyyy"), pageWidth - margin, 23, {
      align: 'right',
    });

    let y = 44;

    doc.setTextColor(29, 29, 29);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);

    const titleLines = doc.splitTextToSize(
      this._format(movie.title),
      qrX - margin - 10,
    ) as string[];
    doc.text(titleLines, margin, y);
    y += titleLines.length * 7 + 3;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(110, 110, 110);

    const movieMeta = [
      movie.released ? this._formatDate(movie.released, 'yyyy') : '',
      this._durationPipe.transform(movie.duration ?? 0),
      this._languageLabel(showtime.language),
    ]
      .filter(Boolean)
      .join('  |  ');

    if (movieMeta) doc.text(movieMeta, margin, y);

    doc.addImage(qrDataUrl, 'PNG', qrX, 40, qrSize, qrSize);

    doc.setFontSize(8);
    doc.setTextColor(136, 136, 136);
    doc.text('Escaneá en la entrada', qrX + qrSize / 2, 40 + qrSize + 6, {
      align: 'center',
    });

    y = Math.max(y + 6, 40 + qrSize + 16);

    y = this._section(doc, 'Función', y, contentWidth);
    y = this._row(doc, 'Sala', this._format(room.name), y, contentWidth);
    y = this._row(
      doc,
      'Fecha',
      this._formatDate(showtime.starts_at, "EEEE d 'de' MMMM 'de' yyyy"),
      y,
      contentWidth,
    );
    y = this._row(doc, 'Hora', this._formatDate(showtime.starts_at, 'HH:mm'), y, contentWidth);
    y = this._row(doc, 'Formato', this._format(showtime.format), y, contentWidth);
    y += 3;

    y = this._section(doc, 'Butacas', y, contentWidth);
    y = this._seatTable(doc, tickets, y, contentWidth);

    const buyer = this.buyer();

    if (buyer) {
      const fullName = `${buyer.firstName ?? ''} ${buyer.lastName ?? ''}`.trim();

      y = this._section(doc, 'Comprador', y, contentWidth);
      y = this._row(doc, 'Nombre', this._format(fullName), y, contentWidth);
      y = this._row(doc, 'Email', this._format(buyer.email), y, contentWidth);
      y += 3;
    }

    const items: any[] = order.order_items ?? [];

    if (items.length) {
      y = this._section(doc, 'Candy bar', y, contentWidth);

      items.forEach((item: any) => {
        const name = item.combo?.name ?? item.product?.name ?? 'Producto';
        const quantity = Number(item.quantity ?? 1);

        y = this._row(
          doc,
          `${quantity} x ${this._format(name)}`,
          this._money(Number(item.unit_price ?? 0) * quantity),
          y,
          contentWidth,
        );
      });

      y += 3;
    }

    y = this._section(doc, 'Resumen de pago', y, contentWidth);
    y = this._row(doc, 'Subtotal', this._money(order.subtotal), y, contentWidth);
    y = this._row(doc, 'Descuento', `- ${this._money(order.discount_amount)}`, y, contentWidth);
    y = this._row(doc, 'Total', this._money(order.total), y, contentWidth);
    y = this._row(doc, 'Estado', this._format(order.status), y, contentWidth);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(136, 136, 136);
    doc.text(`Código de orden: ${this._format(order.code)}`, margin, 285);
    doc.text('Gracias por elegirnos. Presentá este comprobante al ingresar.', margin, 290);

    const fileName = `ticket-${String(order.code ?? 'orden').replace(/[^a-zA-Z0-9-_]/g, '_')}.pdf`;
    doc.save(fileName);
  }

  private _section(doc: jsPDF, title: string, y: number, width: number): number {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(29, 81, 254);
    doc.text(title.toUpperCase(), 18, y);

    doc.setDrawColor(225, 225, 228);
    doc.line(18, y + 3, 18 + width, y + 3);

    return y + 10;
  }

  private _row(doc: jsPDF, label: string, value: string, y: number, width: number): number {
    const valueX = 18 + 72;
    const valueWidth = width - 72;
    const lines = doc.splitTextToSize(this._format(value), valueWidth) as string[];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(136, 136, 136);
    doc.text(label, 18, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(29, 29, 29);
    doc.text(lines, valueX, y);

    return y + Math.max(lines.length, 1) * 5 + 2;
  }

  private _seatTable(doc: jsPDF, tickets: any[], y: number, width: number): number {
    const startX = 18;
    const priceX = startX + width;

    doc.setFillColor(245, 245, 247);
    doc.rect(startX, y - 5, width, 8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text('Butaca', startX + 2, y);
    doc.text('Tipo', startX + 55, y);
    doc.text('Precio', priceX - 2, y, { align: 'right' });

    y += 8;

    if (!tickets.length) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(29, 29, 29);
      doc.text('-', startX + 2, y);
      return y + 6;
    }

    tickets.forEach((ticket: any) => {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(29, 29, 29);
      doc.text(this._format(ticket.seat_code), startX + 2, y);
      doc.text(this._seatTypeLabel(ticket.seat_type), startX + 55, y);
      doc.text(this._money(ticket.price), priceX - 2, y, { align: 'right' });
      y += 6;
    });

    return y + 4;
  }

  private _format(value: any): string {
    return value === null || value === undefined || value === '' ? '-' : String(value);
  }

  private _formatDate(value: any, pattern: string): string {
    if (!value) return '-';

    return this._datePipe.transform(value, pattern, undefined, this._locale) ?? '-';
  }

  private _money(value: any): string {
    const amount = Number(value ?? 0);

    if (Number.isNaN(amount)) return '-';

    return this._currencyPipe.transform(amount, 'ARS', 'symbol', '1.2-2', this._locale) ?? '-';
  }

  private _languageLabel(language?: string): string {
    switch (language) {
      case 'original':
        return 'Original';
      case 'subtitled':
        return 'Subtitulado';
      case 'dubbed':
        return 'Doblado';
      default:
        return '';
    }
  }

  private _seatTypeLabel(type?: string): string {
    switch (type) {
      case 'standard':
        return 'Estándar';
      case 'vip':
        return 'VIP';
      case 'accessible':
        return 'Accesible';
      default:
        return this._format(type);
    }
  }
}
