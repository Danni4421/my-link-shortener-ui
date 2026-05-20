import { api } from "../../../shared/api/api";
import { toastService } from "../../../shared/lib/toast.svelte";
import { Effect } from "effect";

export interface SavedLink {
  slug: string;
  original_url: string;
  short_url: string;
  created_at: string;
  clicks?: number;
}

class LinkStore {
  links = $state<SavedLink[]>([]);
  loading = $state(false);
  syncingAll = $state(false);

  loadLocal() {
    try {
      const stored = localStorage.getItem("shortener_history");
      if (stored) {
        this.links = JSON.parse(stored);
      }
    } catch (err) {
      console.error("Error reading localStorage history:", err);
    }
  }

  saveLocal() {
    try {
      localStorage.setItem("shortener_history", JSON.stringify(this.links));
    } catch (err) {
      console.error("Error writing localStorage history:", err);
    }
  }

  async syncWithBackend() {
    this.loading = true;
    const fetchEffect = api.listLinks().pipe(
      Effect.map((res) => {
        const apiLinks = res.records.map((record) => ({
          slug: record.slug,
          original_url: record.original_url,
          short_url: record.short_url,
          created_at: record.created_at,
          clicks: record.clicks,
        }));

        const mergedMap = new Map<string, SavedLink>();
        this.links.forEach((l) => mergedMap.set(l.slug.toLowerCase(), l));
        apiLinks.forEach((l) => mergedMap.set(l.slug.toLowerCase(), l));

        return Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      })
    );

    try {
      const sorted = await Effect.runPromise(fetchEffect);
      this.links = sorted;
      this.saveLocal();
    } catch (err: any) {
      console.error("Failed to sync links from backend:", err);
      toastService.add("Could not fetch existing links from the server.", "error");
    } finally {
      this.loading = false;
    }
  }

  async bulkSyncStats() {
    if (this.links.length === 0 || this.syncingAll) return;
    this.syncingAll = true;

    // Create parallel Effects for each slug stats fetch
    const syncTasks = this.links.map((link) =>
      api.getStats(link.slug).pipe(
        Effect.map((stats) => ({ slug: link.slug, clicks: stats.clicks, original_url: stats.original_url })),
        // Fallback to null on failure so one failure doesn't abort everything
        Effect.catchAll(() => Effect.succeed(null))
      )
    );

    try {
      const results = await Effect.runPromise(Effect.all(syncTasks, { concurrency: 5 }));
      let updatedCount = 0;
      
      this.links = this.links.map((link) => {
        const found = results.find((r) => r && r.slug.toLowerCase() === link.slug.toLowerCase());
        if (found) {
          updatedCount++;
          return { ...link, clicks: found.clicks, original_url: found.original_url };
        }
        return link;
      });

      this.saveLocal();
      toastService.add(`Refreshed click counts for ${updatedCount} links.`, "success");
    } catch (err) {
      console.error("Bulk sync error:", err);
      toastService.add("Failed to refresh some link statistics", "error");
    } finally {
      this.syncingAll = false;
    }
  }

  async refreshSingleStats(slug: string) {
    try {
      const stats = await Effect.runPromise(api.getStats(slug));
      this.links = this.links.map((link) =>
        link.slug.toLowerCase() === slug.toLowerCase()
          ? { ...link, clicks: stats.clicks, original_url: stats.original_url }
          : link
      );
      this.saveLocal();
      toastService.add(`Refreshed stats for /${slug}!`, "success");
    } catch (err: any) {
      const msg = err.error || `Could not refresh stats for /${slug}`;
      toastService.add(msg, "error");
    }
  }

  async shortenLink(url: string, customSlug?: string) {
    this.loading = true;
    try {
      const result = await Effect.runPromise(api.shorten(url, customSlug));
      const newLink: SavedLink = {
        slug: result.slug,
        original_url: result.original_url,
        short_url: result.short_url,
        created_at: result.created_at,
        clicks: 0,
      };
      
      this.links = [newLink, ...this.links.filter((l) => l.slug.toLowerCase() !== result.slug.toLowerCase())];
      this.saveLocal();
      toastService.add("Link shortened successfully!", "success");
      this.loading = false;
      return result;
    } catch (err: any) {
      this.loading = false;
      const msg = err.error || "Failed to shorten URL";
      toastService.add(msg, "error");
      throw err;
    }
  }

  async updateDestination(slug: string, newUrl: string) {
    try {
      const result = await Effect.runPromise(api.updateDestination(slug, newUrl));
      this.links = this.links.map((link) =>
        link.slug.toLowerCase() === slug.toLowerCase()
          ? { ...link, original_url: result.original_url }
          : link
      );
      this.saveLocal();
      toastService.add(`Successfully updated destination for /${slug}!`, "success");
    } catch (err: any) {
      const msg = err.error || `Failed to update destination for /${slug}`;
      toastService.add(msg, "error");
      throw err;
    }
  }

  async deleteSlug(slug: string) {
    try {
      await Effect.runPromise(api.deleteSlug(slug));
      this.links = this.links.filter((link) => link.slug.toLowerCase() !== slug.toLowerCase());
      this.saveLocal();
      toastService.add(`Deleted link /${slug} successfully`, "success");
    } catch (err: any) {
      const msg = err.error || `Failed to delete short link /${slug}`;
      toastService.add(msg, "error");
      throw err;
    }
  }

  addImported(link: SavedLink) {
    this.links = [link, ...this.links.filter((l) => l.slug.toLowerCase() !== link.slug.toLowerCase())];
    this.saveLocal();
  }

  deleteLocal(slug: string) {
    this.links = this.links.filter((link) => link.slug.toLowerCase() !== slug.toLowerCase());
    this.saveLocal();
  }

  updateLocal(slug: string, fields: Partial<SavedLink>) {
    this.links = this.links.map((link) =>
      link.slug.toLowerCase() === slug.toLowerCase()
        ? { ...link, ...fields }
        : link
    );
    this.saveLocal();
  }
}

export const linkStore = new LinkStore();
