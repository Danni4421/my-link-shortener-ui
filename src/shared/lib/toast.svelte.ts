export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

class ToastService {
  toasts = $state<Toast[]>([]);

  add(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const id = Math.random().toString(36).substring(2, 9);
    this.toasts = [...this.toasts, { id, message, type }];
    
    // Auto-remove toast after 4 seconds
    setTimeout(() => {
      this.remove(id);
    }, 4000);
  }

  remove(id: string) {
    this.toasts = this.toasts.filter(t => t.id !== id);
  }
}

export const toastService = new ToastService();
