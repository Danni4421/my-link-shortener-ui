<script lang="ts">
  import { linkStore } from '../../../entities/link/model/store.svelte';
  import Icon from '../../../shared/ui/icon/icon.svelte';

  let { activeTab = $bindable() } = $props<{
    activeTab: 'home' | 'dashboard';
  }>();
</script>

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
      {#if linkStore.links.length > 0}
        <span style="font-size: 11px; background: var(--swatch-ube-800); color: #fff; padding: 1px 6px; border-radius: 10px; font-weight: 600;">
          {linkStore.links.length}
        </span>
      {/if}
    </button>
  </nav>
</header>
