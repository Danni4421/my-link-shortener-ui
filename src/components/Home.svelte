<script lang="ts">
  import { api, type ShortenResponse } from '../utils/api';
  import Icon from './Icon.svelte';

  interface SavedLink {
    slug: string;
    original_url: string;
    short_url: string;
    created_at: string;
    clicks?: number;
  }

  let { 
    addToast, 
    onCreated, 
    switchToDashboard 
  } = $props<{
    addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
    onCreated: (link: SavedLink) => void;
    switchToDashboard: () => void;
  }>();

  // Local state variables
  let destinationUrl = $state('');
  let customSlug = $state('');
  let loading = $state(false);
  let result = $state<ShortenResponse | null>(null);
  let showCustomOption = $state(false);
  let copied = $state(false);

  // Validate inputs on change
  let urlError = $derived(
    destinationUrl && !isValidUrl(destinationUrl) 
      ? 'Please enter a valid URL including http:// or https://' 
      : ''
  );

  let slugError = $derived(
    customSlug && !/^[a-zA-Z0-9-_]{3,50}$/.test(customSlug)
      ? 'Slug must be 3-50 characters (letters, numbers, hyphens, and underscores only)'
      : ''
  );

  function isValidUrl(str: string): boolean {
    try {
      const url = new URL(str);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  async function handleShorten(e: Event) {
    e.preventDefault();
    if (!destinationUrl) {
      addToast('Please enter a destination URL', 'error');
      return;
    }
    if (urlError) {
      addToast(urlError, 'error');
      return;
    }
    if (customSlug && slugError) {
      addToast(slugError, 'error');
      return;
    }

    loading = true;
    try {
      const data = await api.shorten(destinationUrl, customSlug);
      result = data;
      addToast('Link shortened successfully!', 'success');
      
      // Save link to parent and local storage history
      onCreated({
        slug: data.slug,
        original_url: data.original_url,
        short_url: data.short_url,
        created_at: data.created_at,
        clicks: 0
      });
    } catch (err: any) {
      addToast(err.error || 'Failed to shorten URL', 'error');
    } finally {
      loading = false;
    }
  }

  async function copyToClipboard() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.short_url);
      copied = true;
      addToast('Short URL copied!', 'success');
      setTimeout(() => { copied = false; }, 2000);
    } catch (err) {
      addToast('Failed to copy short URL', 'error');
    }
  }

  function resetForm() {
    destinationUrl = '';
    customSlug = '';
    result = null;
    showCustomOption = false;
  }
</script>

<div class="landing-container" style="display: flex; flex-direction: column; align-items: center; text-align: center;">
  {#if !result}
    <div class="hero-section" style="max-width: 700px; margin: 40px auto 20px;">
      <h1>Shorten Links. Share Instantly.</h1>
      <p class="subtitle" style="margin: 0 auto 40px;">
        An elegant, ultra-fast URL shortener inspired by <span style="color: var(--swatch-ube-800); font-weight: 600;">intip.in</span>. 
        Track real-time link clicks, customize short slugs, and generate QR codes instantly.
      </p>
    </div>

    <div class="card" style="width: 100%; max-width: 640px; margin: 0 auto;">
      <form onsubmit={handleShorten} style="display: flex; flex-direction: column; gap: 20px;">
        
        <!-- Long Destination URL Input -->
        <div class="form-group">
          <label for="destination-url" class="form-label">Destination URL</label>
          <div class="input-wrapper">
            <span class="input-icon">
              <Icon name="link" size={18} />
            </span>
            <input
              id="destination-url"
              type="text"
              class="input-field has-icon"
              bind:value={destinationUrl}
              placeholder="Paste your long URL here (e.g. https://google.com)"
              disabled={loading}
              autocomplete="off"
            />
          </div>
          {#if urlError}
            <span style="font-size: 12px; color: var(--danger); text-align: left; margin-top: 4px;">{urlError}</span>
          {/if}
        </div>

        <!-- Toggle for Custom Alias -->
        <div style="text-align: left;">
          <button 
            type="button" 
            class="btn btn-secondary btn-sm" 
            onclick={() => showCustomOption = !showCustomOption}
            style="border-color: {showCustomOption ? 'var(--swatch-ube-800)' : 'var(--border-oat)'}"
          >
            <Icon name={showCustomOption ? 'close' : 'sparkles'} size={14} />
            {showCustomOption ? 'Hide Custom Slug Option' : 'Customize Short Slug (Optional)'}
          </button>
        </div>

        <!-- Collapsible Custom Alias Field -->
        {#if showCustomOption}
          <div class="form-group" style="animation: slideUp var(--transition-fast) forwards;">
            <label for="custom-slug" class="form-label">Custom Link Alias</label>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-family: var(--font-sans); color: var(--text-secondary); font-size: 14px; white-space: nowrap;">
                intip.ajiahmad.my.id/
              </span>
              <div class="input-wrapper" style="flex-grow: 1;">
                <input
                  id="custom-slug"
                  type="text"
                  class="input-field"
                  bind:value={customSlug}
                  placeholder="custom-slug"
                  disabled={loading}
                  autocomplete="off"
                />
              </div>
            </div>
            {#if slugError}
              <span style="font-size: 12px; color: var(--danger); text-align: left; margin-top: 4px;">{slugError}</span>
            {:else}
              <span style="font-size: 11px; color: var(--text-muted); text-align: left; margin-top: 4px;">
                Only letters, numbers, hyphens, and underscores allowed (3-50 characters).
              </span>
            {/if}
          </div>
        {/if}

        <!-- Shorten Action Button -->
        <button 
          type="submit" 
          class="btn" 
          disabled={loading || !!urlError || (showCustomOption && !!slugError)}
          style="margin-top: 8px; width: 100%;"
        >
          {#if loading}
            <Icon name="refresh" size={18} class="spinner" /> Shortening...
          {:else}
            Shorten Link / Intip!
          {/if}
        </button>

      </form>
    </div>
  {:else}
    <!-- Success Card View -->
    <div class="card" style="width: 100%; max-width: 600px; margin: 40px auto 0; padding: 40px;">
      <div class="success-card">
        
        <div class="success-icon-wrap">
          <Icon name="check" size={32} strokeWidth={3} />
        </div>

        <h2 style="margin-bottom: 8px;">Link Shortened Successfully!</h2>
        <p style="font-size: 14px; color: var(--text-secondary); margin-bottom: 30px;">
          Your long URL is now ready to share. Here is your short link:
        </p>

        <!-- Short URL Box -->
        <div class="shortened-result-container">
          <a href={result.short_url} target="_blank" rel="noopener noreferrer" class="shortened-url">
            {result.short_url}
          </a>
          <button class="btn btn-secondary btn-icon-only" onclick={copyToClipboard} title="Copy Link">
            {#if copied}
              <Icon name="check" size={16} color="var(--success)" />
            {:else}
              <Icon name="copy" size={16} />
            {/if}
          </button>
        </div>

        <!-- Dynamic QR Code Display -->
        <p style="font-size: 13px; font-weight: 500; color: var(--text-secondary); margin-top: 10px;">Scan QR Code</p>
        <div class="qr-container">
          <img 
            src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data={encodeURIComponent(result.short_url)}" 
            alt="Short Link QR Code" 
            class="qr-image" 
          />
        </div>

        <!-- Bottom Action Rows -->
        <div style="display: flex; flex-direction: column; gap: 12px; width: 100%; margin-top: 24px;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            <button class="btn btn-secondary" onclick={resetForm}>
              Shorten Another
            </button>
            <button class="btn" onclick={switchToDashboard}>
              View in Dashboard
            </button>
          </div>
          
          <span style="font-size: 12px; color: var(--text-muted); text-align: center; word-break: break-all; margin-top: 10px;">
            Original URL: {result.original_url}
          </span>
        </div>

      </div>
    </div>
  {/if}
</div>
