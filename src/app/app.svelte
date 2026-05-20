<script lang="ts">
  import { onMount } from 'svelte';
  import { linkStore } from '../entities/link/model/store.svelte';
  import { toastService } from '../shared/lib/toast.svelte';
  import Navbar from '../widgets/navbar/ui/navbar.svelte';
  import Footer from '../widgets/footer/ui/footer.svelte';
  import Home from '../pages/home/ui/home.svelte';
  import Dashboard from '../pages/dashboard/ui/dashboard.svelte';
  import Icon from '../shared/ui/icon/icon.svelte';

  // Svelte 5 Reactive States
  let activeTab = $state<'home' | 'dashboard'>('home');

  onMount(() => {
    linkStore.loadLocal();
    linkStore.syncWithBackend();
  });
</script>

<div class="app-container">
  
  <!-- Navigation Header Widget -->
  <Navbar bind:activeTab />

  <!-- Router Switch Board Page Slices -->
  <main class="main-content">
    {#if activeTab === 'home'}
      <Home 
        switchToDashboard={() => activeTab = 'dashboard'} 
      />
    {:else}
      <Dashboard 
        switchToHome={() => activeTab = 'home'} 
      />
    {/if}
  </main>

  <!-- Global Footer Widget -->
  <Footer />

  <!-- Floating Toast Notifications Overlay -->
  <div class="toast-container" aria-live="polite">
    {#each toastService.toasts as toast (toast.id)}
      <div class="toast {toast.type}">
        <span style="display: flex; align-items: center; justify-content: center;">
          {#if toast.type === 'success'}
            <Icon name="check" size={18} color="var(--success)" strokeWidth={2.5} />
          {:else}
            <Icon name={toast.type} size={18} color={toast.type === 'error' ? 'var(--danger)' : 'var(--badge-blue-text)'} />
          {/if}
        </span>
        <span style="font-weight: 500;">{toast.message}</span>
        <button class="toast-close" onclick={() => toastService.remove(toast.id)} aria-label="Close notification">
          <Icon name="close" size={14} />
        </button>
      </div>
    {/each}
  </div>

</div>
