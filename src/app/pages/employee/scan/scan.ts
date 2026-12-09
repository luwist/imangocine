import { CommonModule } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService, Order, OrderValidationMode, OrderValidationResult } from '@app/services';

type ScannerStatus = 'idle' | 'starting' | 'active' | 'unsupported' | 'denied';

interface DetectedBarcode {
  rawValue: string;
}

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-scan',
  styleUrl: './scan.scss',
  templateUrl: './scan.html',
})
export class Scan {
  private readonly _orderService = inject(Order);
  private readonly _authService = inject(AuthService);
  private readonly _destroyRef = inject(DestroyRef);

  readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');

  readonly mode = signal<OrderValidationMode>('tickets');
  readonly manualCode = signal('');
  readonly scanning = signal(false);
  readonly scannerStatus = signal<ScannerStatus>('idle');
  readonly scannerMessage = signal('');
  readonly busy = signal(false);
  readonly result = signal<OrderValidationResult | null>(null);
  readonly errorMessage = signal('');

  private _stream: MediaStream | null = null;
  private _detector: any = null;
  private _rafId: number | null = null;
  private _lastCode = '';
  private _lastScanAt = 0;

  constructor() {
    this._destroyRef.onDestroy(() => this.stopScanner());
  }

  setMode(mode: OrderValidationMode): void {
    this.mode.set(mode);
    this.result.set(null);
    this.errorMessage.set('');
    this._lastCode = '';
  }

  async startScanner(): Promise<void> {
    if (this.scanning()) return;

    const Detector = (window as any).BarcodeDetector;

    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      this.scannerStatus.set('unsupported');
      this.scannerMessage.set('Tu navegador no puede leer QR. Ingresá el código a mano.');

      return;
    }

    this.scannerStatus.set('starting');
    this.scannerMessage.set('');
    this._lastCode = '';

    try {
      this._stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      this._detector = new Detector({ formats: ['qr_code'] });
      this.scanning.set(true);
      this.scannerStatus.set('active');

      queueMicrotask(() => this._attachStream());
      this._detectLoop();
    } catch {
      this.scannerStatus.set('denied');
      this.scannerMessage.set('No se pudo abrir la cámara. Ingresá el código a mano.');
      this._stopStream();
    }
  }

  stopScanner(): void {
    this.scanning.set(false);
    this.scannerStatus.set('idle');
    this.scannerMessage.set('');
    this._lastCode = '';
    this._stopLoop();
    this._stopStream();
  }

  validateManual(): Promise<void> {
    return this._validate(this.manualCode());
  }

  private async _validate(code: string): Promise<void> {
    const normalized = code?.trim();

    if (!normalized || this.busy()) return;

    this.busy.set(true);
    this.errorMessage.set('');
    this.result.set(null);

    try {
      const profile = await this._authService.getCurrentProfile();

      if (!profile?.id) throw new Error('No hay un empleado autenticado.');

      const result = await this._orderService.validateByCode(normalized, this.mode(), profile.id);

      this.result.set(result);
      this.manualCode.set('');
    } catch (error: any) {
      this.errorMessage.set(error?.message ?? 'No se pudo validar el código.');
    } finally {
      this.busy.set(false);
    }
  }

  private _attachStream(): void {
    const video = this.video()?.nativeElement;

    if (!video || !this._stream) return;

    video.srcObject = this._stream;
    void video.play().catch(() => undefined);
  }

  private _detectLoop = async (): Promise<void> => {
    if (!this.scanning()) return;

    const video = this.video()?.nativeElement;

    if (video && this._detector && video.readyState >= 2) {
      try {
        const codes: DetectedBarcode[] = await this._detector.detect(video);
        const raw = codes[0]?.rawValue?.trim();
        const now = Date.now();

        if (raw && (raw !== this._lastCode || now - this._lastScanAt > 2000)) {
          this._lastCode = raw;
          this._lastScanAt = now;
          void this._validate(raw);
        }
      } catch {}
    }

    this._rafId = requestAnimationFrame(() => void this._detectLoop());
  };

  private _stopLoop(): void {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  private _stopStream(): void {
    this._stream?.getTracks().forEach((track) => track.stop());
    this._stream = null;

    const video = this.video()?.nativeElement;

    if (video) video.srcObject = null;
  }
}
