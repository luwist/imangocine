import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { ACTIVITY_LABELS, ActivityAction, ActivityLog, ActivityLogEntry } from '@app/services';

@Component({
  imports: [CommonModule, TableModule, SkeletonModule],
  selector: 'app-activity',
  styleUrl: './activity.scss',
  templateUrl: './activity.html',
})
export class Activity {
  private readonly _activityLog = inject(ActivityLog);

  readonly labels = ACTIVITY_LABELS;
  readonly entries = signal<ActivityLogEntry[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  readonly rows = computed<(ActivityLogEntry | number)[]>(() =>
    this.loading() ? this.skeletonRows : this.entries(),
  );

  labelFor(action: ActivityAction): string {
    return this.labels[action] ?? action;
  }

  async ngOnInit(): Promise<void> {
    try {
      const activityLog = await this._activityLog.list();

      console.log(activityLog);

      this.entries.set(activityLog);
    } catch {
      this.error.set('No se pudo cargar el log de actividad. Intentá de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }
}
