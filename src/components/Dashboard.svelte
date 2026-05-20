<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../utils/api';
  import LinkCard from './LinkCard.svelte';
  import Icon from './Icon.svelte';

  interface SavedLink {
    slug: string;
    original_url: string;
    short_url: string;
    created_at: string;
    clicks?: number;
  }

  let { 
    links, 
    onDelete, 
    onUpdate, 
    onCreated, 
    addToast, 
    switchToHome 
  } = $props<{
    links: SavedLink[];
    onDelete: (slug: string) => void;
    onUpdate: (slug: string, updatedFields: Partial<SavedLink>) => void;
    onCreated: (link: SavedLink) => void;
    addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
    switchToHome: () => void;
  }>();

  // Local state variables
  let searchQuery = $state('');
  let inspectSlug = $state('');
  let inspecting = $state(false);
  let refreshingAll = $state(false);

  // Filter links by search query
  let filteredLinks = $derived(
    links.filter(link => 
      link.slug.toLowerCase().includes(searchQuery.toLowerCase()) || 
      link.original_url.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  async function syncAllStats() {
    if (links.length === 0 || refreshingAll) return;
    refreshingAll = true;
    try {
      // Fetch stats in parallel for all saved slugs
      const promises = links.map(async (link) => {
        try {
          const stats = await api.getStats(link.slug);
          return { slug: link.slug, clicks: stats.clicks };
        } catch {
          return null;
        }
      });
      
      const results = await Promise.all(promises);
      let updatedCount = 0;
      
      results.forEach(result => {
        if (result) {
          onUpdate(result.slug, { clicks: result.clicks });
          updatedCount++;
        }
      });
      
      addToast(`Refreshed click counts for ${updatedCount} links.`, 'success');
    } catch {
      addToast('Failed to refresh some link statistics', 'error');
    } finally {
      refreshingAll = false;
    }
  }

  async function handleInspect(e: Event) {
    e.preventDefault();
    if (!inspectSlug.trim()) {
      addToast('Please enter a slug to inspect', 'error');
      return;
    }

    const cleanSlug = inspectSlug.trim().replace(/^\//, ''); // strip leading slash if any
    
    // Check if we already have it
    const existing = links.find(l => l.slug.toLowerCase() === cleanSlug.toLowerCase());
    
    inspecting = true;
    try {
      const stats = await api.getStats(cleanSlug);
      
      if (existing) {
        onUpdate(existing.slug, { clicks: stats.clicks, original_url: stats.original_url });
        addToast(`Link "/${cleanSlug}" synced and updated!`, 'success');
      } else {
        // Import it
        const importedLink: SavedLink = {
          slug: stats.slug,
          original_url: stats.original_url,
          short_url: api.getShortUrl(stats.slug),
          created_at: stats.created_at,
          clicks: stats.clicks
        };
        onCreated(importedLink);
        addToast(`Imported slug "/${cleanSlug}" into your dashboard history!`, 'success');
      }
      inspectSlug = '';
    } catch (err: any) {
      addToast(err.error || `Could not find short link with slug "/${cleanSlug}"`, 'error');
    } finally {
      inspecting = false;
    }
  }

  onMount(() => {
    syncAllStats();
  });
</script>

<div class="dashboard-container">
  <div class="dashboard-header">
    <div style="text-align: left;">
      <h2>Your Shortened Links</h2>
      <p style="font-size: 14px; color: var(--text-secondary);">
        Manage your URLs, edit destinations, delete short links, and view click statistics.
      </p>
    </div>

    <!-- Toolbar controls -->
    {#if links.length > 0}
      <button 
        class="btn btn-secondary btn-sm" 
        onclick={syncAllStats} 
        disabled={refreshingAll}
        title="Sync click counts from API"
      >
        <Icon name="refresh" size={14} class={refreshingAll ? 'spinner' : ''} />
        {refreshingAll ? 'Syncing...' : 'Sync Click Counters'}
      </button>
    {/if}
  </div>

  <!-- Search & Import Rows -->
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; align-items: start;">
    
    <!-- Local Search Filter -->
    <div class="card" style="padding: 20px; border-radius: var(--radius-card); text-align: left;">
      <div class="form-group" style="margin-bottom: 0;">
        <label for="search-input" class="form-label">Search History</label>
        <div class="input-wrapper">
          <span class="input-icon">
            <Icon name="search" size={16} />
          </span>
          <input
            id="search-input"
            type="text"
            class="input-field has-icon"
            bind:value={searchQuery}
            placeholder="Search by slug or original URL..."
          />
        </div>
      </div>
    </div>

    <!-- Import / Inspect slug card -->
    <div class="card" style="padding: 20px; border-radius: var(--radius-card); text-align: left;">
      <form onsubmit={handleInspect} class="form-group" style="margin-bottom: 0;">
        <label for="inspect-input" class="form-label">Import / Inspect Existing Slug</label>
        <div style="display: flex; gap: 10px;">
          <div class="input-wrapper" style="flex-grow: 1;">
            <span class="input-icon" style="color: var(--swatch-ube-800); font-weight: 600; font-family: var(--font-sans);">/</span>
            <input
              id="inspect-input"
              type="text"
              class="input-field"
              style="padding-left: 28px;"
              bind:value={inspectSlug}
              placeholder="e.g. example-slug"
              disabled={inspecting}
            />
          </div>
          <button type="submit" class="btn btn-sm" disabled={inspecting || !inspectSlug.trim()}>
            {#if inspecting}
              <Icon name="refresh" size={14} class="spinner" />
            {:else}
              Inspect
            {/if}
          </button>
        </div>
      </form>
    </div>

  </div>

  <!-- Links List -->
  {#if links.length === 0}
    <!-- Absolute Empty State -->
    <div class="card" style="padding: 40px 20px;">
      <div class="empty-state">
        <div style="width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.02); border: 1px solid var(--border-oat); border-radius: 50%; color: var(--text-muted);">
          <Icon name="link" size={24} />
        </div>
        <h3 style="font-family: var(--font-sans); font-size: 18px; margin-top: 8px;">No Shortened Links Yet</h3>
        <p style="font-size: 14px; color: var(--text-secondary); max-width: 320px; margin: 0 auto 16px;">
          You haven't shortened any links on this device or imported any slugs yet.
        </p>
        <button class="btn btn-sm" onclick={switchToHome}>
          Shorten a URL Now
        </button>
      </div>
    </div>
  {:else if filteredLinks.length === 0}
    <!-- No Search Results -->
    <div class="card" style="padding: 40px 20px;">
      <div class="empty-state">
        <Icon name="search" size={24} color="var(--text-muted)" />
        <h3 style="font-family: var(--font-sans); font-size: 18px; margin-top: 8px;">No Search Matches</h3>
        <p style="font-size: 14px; color: var(--text-secondary); max-width: 320px; margin: 0 auto;">
          No links matched your search term "{searchQuery}". Try a different slug or domain.
        </p>
      </div>
    </div>
  {:else}
    <!-- Link List Rendering -->
    <div class="link-list">
      {#each filteredLinks as item (item.slug)}
        <LinkCard 
          link={item} 
          onDelete={onDelete} 
          onUpdate={onUpdate} 
          {addToast} 
        />
      {/each}
    </div>
  {/if}
</div>
