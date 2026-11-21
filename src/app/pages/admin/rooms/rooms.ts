import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Room } from '@app/services';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [CommonModule, TableModule, ButtonModule, Skeleton, FormsModule, ToggleSwitchModule],
  selector: 'app-rooms',
  styleUrl: './rooms.scss',
  templateUrl: './rooms.html',
})
export class Rooms implements OnInit {
  private _roomRepository = inject(Room);

  rooms = signal<any[]>([]);
  loading = signal(true);
  skeletonRows = [1, 2, 3, 4, 5, 6];

  async ngOnInit() {
    try {
      const rooms = await this._roomRepository.getList();

      console.log(rooms);

      this.rooms.set(rooms);
    } finally {
      this.loading.set(false);
    }
  }

  async onChange(event: any, room: any) {
    const status = event.checked;

    console.log(status);

    await this._roomRepository.updateRoomTableById(
      {
        is_active: status,
      },
      room.id,
    );
  }
}
