import { Component, OnDestroy, computed, input, output, signal } from '@angular/core';

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

@Component({
  selector: 'app-image-uploader',
  standalone: true,
  template: `
    <div class="image-uploader" [class.image-uploader--dragging]="dragging()">
      <div
        class="image-uploader__dropzone"
        role="button"
        tabindex="0"
        (click)="fileInput.click()"
        (keydown.enter)="fileInput.click()"
        (dragover)="onDragOver($event)"
        (dragleave)="dragging.set(false)"
        (drop)="onDrop($event)"
      >
        @if (preview()) {
          <img class="image-uploader__preview" [src]="preview()" alt="Vista previa" />
          <div class="image-uploader__overlay">
            <i class="image-uploader__overlay-icon pi pi-camera"></i>
            <span class="image-uploader__overlay-text">
              {{ dragging() ? 'Soltá para reemplazar' : 'Cambiar imagen' }}
            </span>
          </div>
        } @else {
          <i class="image-uploader__icon pi pi-image"></i>
          <p class="image-uploader__title">Arrastrá una imagen o hacé clic para subirla</p>
          <p class="image-uploader__hint">JPG o PNG, hasta 2 MB</p>
        }
      </div>

      <input
        #fileInput
        type="file"
        hidden
        accept="image/jpeg,image/png"
        (change)="onFileChange($event)"
      />

      @if (error()) {
        <small class="image-uploader__error">{{ error() }}</small>
      }
    </div>
  `,
  styles: `
    .image-uploader__dropzone {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.25rem;
      min-height: 220px;
      padding: 1rem;
      cursor: pointer;
      overflow: hidden;
      border: 1px solid var(--p-content-border-color);
      border-radius: 1rem;
      background: var(--p-content-background);
    }

    /* Prevents dragleave from firing when the cursor moves over a child element */
    .image-uploader__dropzone > * {
      pointer-events: none;
    }

    .image-uploader--dragging .image-uploader__dropzone {
      border-style: dashed;
      border-color: var(--p-primary-color);
    }

    .image-uploader__icon {
      margin-bottom: 0.5rem;
      font-size: 1.75rem;
    }

    .image-uploader__title,
    .image-uploader__hint {
      margin: 0;
    }

    .image-uploader__hint {
      color: var(--p-text-muted-color);
    }

    .image-uploader__preview {
      max-width: 100%;
      max-height: 220px;
      object-fit: contain;
    }

    .image-uploader__overlay {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.25rem;
      background: rgb(0 0 0 / 0.6);
      color: #fff;
      opacity: 0;
      transition: opacity 0.15s;
    }

    .image-uploader__overlay-icon {
      font-size: 1.5rem;
    }

    .image-uploader__dropzone:hover .image-uploader__overlay,
    .image-uploader__dropzone:focus-visible .image-uploader__overlay,
    .image-uploader--dragging .image-uploader__overlay {
      opacity: 1;
    }

    .image-uploader__error {
      display: block;
      margin-top: 0.25rem;
      color: var(--p-red-400);
    }
  `,
})
export class ImageUploaderComponent implements OnDestroy {
  /** URL of an already saved image (edit mode) */
  currentUrl = input<string | null>(null);

  /** Emits the valid file the user picked */
  fileSelected = output<File>();

  protected dragging = signal(false);
  protected error = signal<string | null>(null);

  private localPreview = signal<string | null>(null);

  // Shows the new image if the user picked one, otherwise the saved one
  protected preview = computed(() => this.localPreview() ?? this.currentUrl());

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.handleFile(file);
  }

  protected onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.handleFile(file);
    input.value = ''; // allows picking the same file again
  }

  private handleFile(file: File): void {
    // On validation errors the previous image is kept
    if (!ALLOWED_TYPES.includes(file.type)) {
      this.error.set('Solo se permiten imágenes JPG o PNG.');
      return;
    }
    if (file.size > MAX_SIZE) {
      this.error.set('La imagen no puede superar los 2 MB.');
      return;
    }

    this.error.set(null);
    this.revokeLocalPreview();
    this.localPreview.set(URL.createObjectURL(file));
    this.fileSelected.emit(file);
  }

  private revokeLocalPreview(): void {
    const url = this.localPreview();
    if (url) URL.revokeObjectURL(url);
  }

  ngOnDestroy(): void {
    this.revokeLocalPreview();
  }
}
