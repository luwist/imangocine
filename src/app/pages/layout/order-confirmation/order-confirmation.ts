import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { Order } from '@app/services';
import { TicketCard } from './ticket-card/ticket-card';

@Component({
  imports: [CommonModule, RouterLink, SkeletonModule, TicketCard],
  selector: 'app-order-confirmation',
  styleUrl: './order-confirmation.scss',
  templateUrl: './order-confirmation.html',
})
export class OrderConfirmation implements OnInit {
  order = signal<any>(null);
  loading = signal(true);

  ticketCount = computed(() => this.order()?.tickets?.length ?? 0);
  total = computed(() => Number(this.order()?.total ?? 0));

  private _route = inject(ActivatedRoute);
  private _orderRepository = inject(Order);

  async ngOnInit() {
    const orderId = this._route.snapshot.paramMap.get('orderId');

    if (!orderId) {
      this.loading.set(false);
      return;
    }

    try {
      this.order.set(await this._orderRepository.getById(orderId));
    } finally {
      this.loading.set(false);
    }
  }
}
