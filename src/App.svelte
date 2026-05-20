<script lang="ts">
  import { onMount } from 'svelte';
  import Home from './components/Home.svelte';
  import Dashboard from './components/Dashboard.svelte';
  import Icon from './components/Icon.svelte';
  import { api } from './utils/api';

  interface SavedLink {
    slug: string;
    original_url: string;
    short_url: string;
    created_at: string;
    clicks?: number;
  }

  interface Toast {
    id: string;
    message: string;
    type: 'success' | 'error' | 'info';
  }

  // Svelte 5 Reactive States
  let activeTab = $state<'home' | 'dashboard'>('home');
  let links = $state<SavedLink[]>([]);
  let toasts = $state<Toast[]>([]);

  // Load from localStorage on mount and sync with backend API
  onMount(async () => {
    try {
      const stored = localStorage.getItem('shortener_history');
      if (stored) {
        links = JSON.parse(stored);
      }
    } catch (err) {
      console.error('Error reading localStorage history:', err);
    }

    try {
      const res = await api.listLinks();
      if (res && res.records) {
        const apiLinks = res.records.map(record => ({
          slug: record.slug,
          original_url: record.original_url,
          short_url: record.short_url,
          created_at: record.created_at,
          clicks: record.clicks
        }));

        const mergedMap = new Map<string, SavedLink>();
        
        // Load local ones first
        links.forEach(link => {
          mergedMap.set(link.slug.toLowerCase(), link);
        });
        
        // Merge or overwrite with API ones
        apiLinks.forEach(link => {
          mergedMap.set(link.slug.toLowerCase(), link);
        });

        // Sort chronologically descending
        links = Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }
    } catch (err) {
      console.error('Failed to sync links from backend API:', err);
      addToast('Could not fetch existing links from the server.', 'error');
    }
  });

  // Sync to localStorage when links array changes
  $effect(() => {
    try {
      localStorage.setItem('shortener_history', JSON.stringify(links));
    } catch (err) {
      console.error('Error writing localStorage history:', err);
    }
  });

  // Toast Manager functions
  function addToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const id = Math.random().toString(36).substring(2, 9);
    toasts = [...toasts, { id, message, type }];
    
    // Auto-remove toast after 4 seconds
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }

  function removeToast(id: string) {
    toasts = toasts.filter(t => t.id !== id);
  }

  // State manipulation handlers
  function handleCreated(newLink: SavedLink) {
    // Add to top of list, prevent duplicates
    links = [newLink, ...links.filter(l => l.slug.toLowerCase() !== newLink.slug.toLowerCase())];
  }

  function handleUpdate(slug: string, updatedFields: Partial<SavedLink>) {
    links = links.map(link => {
      if (link.slug.toLowerCase() === slug.toLowerCase()) {
        return { ...link, ...updatedFields };
      }
      return link;
    });
  }

  function handleDelete(slug: string) {
    links = links.filter(link => link.slug.toLowerCase() !== slug.toLowerCase());
  }
</script>

<div class="app-container">
  
  <!-- Navigation Header -->
  <header class="navbar">
    <a href="/" class="logo-container" onclick={(e) => { e.preventDefault(); activeTab = 'home'; }}>
      <Icon name="logo" size={26} color="var(--swatch-ube-800)" strokeWidth={2.5} />
      <span class="logo-text">intip.in</span>
    </a>
    
    <nav class="nav-links">
      <button 
        class="nav-btn {activeTab === 'home' ? 'active' : ''}" 
        onclick={() => activeTab = 'home'}
      >
        <Icon name="link" size={14} />
        Shorten
      </button>
      <button 
        class="nav-btn {activeTab === 'dashboard' ? 'active' : ''}" 
        onclick={() => activeTab = 'dashboard'}
      >
        <Icon name="stats" size={14} />
        Dashboard
        {#if links.length > 0}
          <span style="font-size: 11px; background: var(--swatch-ube-800); color: #fff; padding: 1px 6px; border-radius: 10px; font-weight: 600;">
            {links.length}
          </span>
        {/if}
      </button>
    </nav>
  </header>

  <!-- Router Switch Board -->
  <main class="main-content">
    {#if activeTab === 'home'}
      <Home 
        {addToast} 
        onCreated={handleCreated} 
        switchToDashboard={() => activeTab = 'dashboard'} 
      />
    {:else}
      <Dashboard 
        {links} 
        onDelete={handleDelete} 
        onUpdate={handleUpdate} 
        onCreated={handleCreated} 
        {addToast} 
        switchToHome={() => activeTab = 'home'} 
      />
    {/if}
  </main>

  <!-- Global Footer -->
  <footer class="footer">
    <p>
      &copy; {new Date().getFullYear()} <strong>intip.in</strong>. Built beautifully with Svelte 5 and TypeScript. 
      Backend API zone <a href="https://intip.ajiahmad.my.id" target="_blank" rel="noopener noreferrer" class="footer-link">intip.ajiahmad.my.id</a>.
    </p>
  </footer>

  <!-- Floating Toast Notifications Overlay -->
  <div class="toast-container" aria-live="polite">
    {#each toasts as toast (toast.id)}
      <div class="toast {toast.type}">
        <span style="display: flex; align-items: center; justify-content: center;">
          {#if toast.type === 'success'}
            <Icon name="check" size={18} color="var(--success)" strokeWidth={2.5} />
          {:else}
            <Icon name={toast.type} size={18} color={toast.type === 'error' ? 'var(--danger)' : 'var(--badge-blue-text)'} />
          {/if}
        </span>
        <span style="font-weight: 500;">{toast.message}</span>
        <button class="toast-close" onclick={() => removeToast(toast.id)} aria-label="Close notification">
          <Icon name="close" size={14} />
        </button>
      </div>
    {/each}
  </div>

</div>
