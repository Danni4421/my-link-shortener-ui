<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../../../shared/api/api';
  import { linkStore } from '../../../entities/link/model/store.svelte';
  import { toastService } from '../../../shared/lib/toast.svelte';
  import LinkCard from '../../../entities/link/ui/linkcard.svelte';
  import Icon from '../../../shared/ui/icon/icon.svelte';
  import { Effect } from 'effect';

  let { 
    switchToHome 
  } = $props<{
    switchToHome: () => void;
  }>();

  // Local state variables
  let searchQuery = $state('');
  let inspectSlug = $state('');
  let inspecting = $state(false);

  // Filter links by search query
  let filteredLinks = $derived(
    linkStore.links.filter(link => 
      link.slug.toLowerCase().includes(searchQuery.toLowerCase()) || 
      link.original_url.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  async function handleInspect(e: Event) {
    e.preventDefault();
    if (!inspectSlug.trim()) {
      toastService.add('Please enter a slug to inspect', 'error');
      return;
    }

    const cleanSlug = inspectSlug.trim().replace(/^\//, ''); // strip leading slash if any
    
    // Check if we already have it
    const existing = linkStore.links.find(l => l.slug.toLowerCase() === cleanSlug.toLowerCase());
    
    inspecting = true;
    try {
      const stats = await Effect.runPromise(api.getStats(cleanSlug));
      
      if (existing) {
        linkStore.updateLocal(existing.slug, { clicks: stats.clicks, original_url: stats.original_url });
        toastService.add(`Link "/${cleanSlug}" synced and updated!`, 'success');
      } else {
        // Import it
        const importedLink = {
          slug: stats.slug,
          original_url: stats.original_url,
          short_url: api.getShortUrl(stats.slug),
          created_at: stats.created_at,
          clicks: stats.clicks
        };
        linkStore.addImported(importedLink);
        toastService.add(`Imported slug "/${cleanSlug}" into your dashboard history!`, 'success');
      }
      inspectSlug = '';
    } catch (err: any) {
      toastService.add(err.error || `Could not find short link with slug "/${cleanSlug}"`, 'error');
    } finally {
      inspecting = false;
    }
  }

  onMount(() => {
    linkStore.bulkSyncStats();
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
    {#if linkStore.links.length > 0}
      <button 
        class="btn btn-secondary btn-sm" 
        onclick={() => linkStore.bulkSyncStats()} 
        disabled={linkStore.syncingAll}
        title="Sync click counts from API"
      >
        <Icon name="refresh" size={14} class={linkStore.syncingAll ? 'spinner' : ''} />
        {linkStore.syncingAll ? 'Syncing...' : 'Sync Click Counters'}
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
  {#if linkStore.links.length === 0}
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
        />
      {/each}
    </div>
  {/if}
</div>
