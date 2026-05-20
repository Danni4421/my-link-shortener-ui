<script lang="ts">
  import { api } from '../utils/api';
  import Icon from './Icon.svelte';

  interface SavedLink {
    slug: string;
    original_url: string;
    short_url: string;
    created_at: string;
    clicks?: number;
  }

  let { 
    link, 
    onDelete, 
    onUpdate, 
    addToast 
  } = $props<{
    link: SavedLink;
    onDelete: (slug: string) => void;
    onUpdate: (slug: string, updatedFields: Partial<SavedLink>) => void;
    addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  }>();

  // Local component states
  let isEditing = $state(false);
  let editUrl = $state('');
  let isDeleting = $state(false);
  let copied = $state(false);
  let refreshing = $state(false);
  let loading = $state(false);

  // Keep editUrl synced if link updates externally
  $effect(() => {
    editUrl = link.original_url;
  });

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(link.short_url);
      copied = true;
      addToast('Copied to clipboard!', 'success');
      setTimeout(() => { copied = false; }, 2000);
    } catch (err) {
      addToast('Failed to copy to clipboard', 'error');
    }
  }

  async function refreshClicks() {
    if (refreshing) return;
    refreshing = true;
    try {
      const stats = await api.getStats(link.slug);
      onUpdate(link.slug, { clicks: stats.clicks });
      addToast(`Clicks updated for /${link.slug}`, 'info');
    } catch (err: any) {
      addToast(err.error || 'Failed to sync statistics', 'error');
    } finally {
      refreshing = false;
    }
  }

  async function saveEdit() {
    if (loading) return;
    
    // URL Validation
    try {
      new URL(editUrl);
    } catch {
      addToast('Please enter a valid absolute URL (e.g. https://google.com)', 'error');
      return;
    }

    if (editUrl === link.original_url) {
      isEditing = false;
      return;
    }

    loading = true;
    try {
      const result = await api.updateDestination(link.slug, editUrl);
      onUpdate(link.slug, { original_url: result.original_url });
      addToast('Destination URL updated successfully!', 'success');
      isEditing = false;
    } catch (err: any) {
      addToast(err.error || 'Failed to update URL destination', 'error');
    } finally {
      loading = false;
    }
  }

  async function confirmDelete() {
    if (loading) return;
    loading = true;
    try {
      await api.deleteSlug(link.slug);
      onDelete(link.slug);
      addToast('Short link deleted successfully', 'success');
    } catch (err: any) {
      // If backend says 404, we still delete it locally as it's dead
      if (err.error === 'Short URL not found') {
        onDelete(link.slug);
        addToast('Link not found on server, removed locally', 'info');
      } else {
        addToast(err.error || 'Failed to delete short link', 'error');
      }
    } finally {
      loading = false;
      isDeleting = false;
    }
  }

  function formatDate(dateStr: string) {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(undefined, { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });
    } catch {
      return 'Unknown';
    }
  }
</script>

<div class="link-card">
  {#if isDeleting}
    <div class="edit-form" style="margin-top: 0; background: rgba(252, 121, 129, 0.08); border-color: rgba(252, 121, 129, 0.2);">
      <div style="display: flex; flex-direction: column; gap: 8px; text-align: left;">
        <span style="font-weight: 600; color: var(--text-primary);">Delete shortened link "/{link.slug}"?</span>
        <span style="font-size: 13px; color: var(--text-secondary);">This action is permanent. The short link will no longer redirect to the target URL.</span>
      </div>
      <div style="display: flex; gap: 10px; margin-top: 8px;">
        <button class="btn btn-sm btn-danger" onclick={confirmDelete} disabled={loading}>
          {#if loading}
            <Icon name="refresh" size={14} class="spinner" /> Deleting...
          {:else}
            Yes, Delete
          {/if}
        </button>
        <button class="btn btn-sm btn-secondary" onclick={() => isDeleting = false} disabled={loading}>
          Cancel
        </button>
      </div>
    </div>
  {:else}
    <div class="link-info">
      <div class="link-slug-row">
        <a href={link.short_url} target="_blank" rel="noopener noreferrer" class="link-short-url">
          intip.ajiahmad.my.id/{link.slug}
        </a>
        <div class="link-meta">
          <button type="button" class="meta-badge clicks" onclick={refreshClicks} title="Click to refresh statistics">
            <Icon name="clicks" size={12} class={refreshing ? 'spinner' : ''} />
            {link.clicks !== undefined ? link.clicks : '?'} click{link.clicks === 1 ? '' : 's'}
          </button>
          <span class="meta-item">
            <Icon name="calendar" size={12} />
            {formatDate(link.created_at)}
          </span>
        </div>
      </div>
      
      {#if isEditing}
        <div class="edit-form">
          <div class="form-group" style="margin-bottom: 0;">
            <label for="edit-url-{link.slug}" class="form-label">New Destination URL</label>
            <div class="input-wrapper">
              <input
                id="edit-url-{link.slug}"
                type="text"
                class="input-field"
                bind:value={editUrl}
                placeholder="https://example.com/new-path"
                disabled={loading}
              />
            </div>
          </div>
          <div style="display: flex; gap: 10px;">
            <button class="btn btn-sm" onclick={saveEdit} disabled={loading}>
              {#if loading}
                <Icon name="refresh" size={14} class="spinner" /> Saving...
              {:else}
                Save Change
              {/if}
            </button>
            <button class="btn btn-sm btn-secondary" onclick={() => { isEditing = false; editUrl = link.original_url; }} disabled={loading}>
              Cancel
            </button>
          </div>
        </div>
      {:else}
        <span class="link-original" title={link.original_url}>
          Destination: {link.original_url}
        </span>
      {/if}
    </div>

    {#if !isEditing}
      <div class="link-actions">
        <button 
          class="btn btn-secondary btn-icon-only" 
          onclick={copyToClipboard} 
          title="Copy short link"
        >
          {#if copied}
            <Icon name="check" size={16} color="var(--success)" />
          {:else}
            <Icon name="copy" size={16} />
          {/if}
        </button>

        <button 
          class="btn btn-secondary btn-icon-only" 
          onclick={() => isEditing = true} 
          title="Edit destination URL"
        >
          <Icon name="edit" size={16} />
        </button>

        <button 
          class="btn btn-secondary btn-icon-only" 
          onclick={() => isDeleting = true} 
          title="Delete link"
        >
          <Icon name="trash" size={16} color="var(--text-muted)" />
        </button>

        <a 
          href={link.short_url} 
          target="_blank" 
          rel="noopener noreferrer" 
          class="btn btn-secondary btn-icon-only" 
          title="Open short URL"
        >
          <Icon name="external" size={16} />
        </a>
      </div>
    {/if}
  {/if}
</div>
