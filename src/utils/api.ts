export interface ShortenResponse {
  short_url: string;
  slug: string;
  original_url: string;
  created_at: string;
}

export interface StatsResponse {
  slug: string;
  original_url: string;
  clicks: number;
  created_at: string;
}

export interface UpdateResponse {
  short_url: string;
  slug: string;
  original_url: string;
  created_at: string;
}

export interface DeleteResponse {
  message: string;
}

export interface ListLinksRecord {
  id?: string;
  slug: string;
  original_url: string;
  created_at: string;
  clicks: number;
  short_url: string;
}

export interface ListLinksResponse {
  records: ListLinksRecord[];
  cursor?: string;
}

export interface ApiError {
  error: string;
  details?: Array<{
    code?: string;
    validation?: string;
    message: string;
    path: Array<string | number>;
  }>;
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errData: ApiError;
    try {
      errData = await response.json();
    } catch {
      errData = { error: `HTTP error! status: ${response.status}` };
    }
    throw errData;
  }
  return response.json() as Promise<T>;
}

export const api = {
  /**
   * Generates a shortened URL slug for a given long URL.
   */
  async shorten(url: string, customSlug?: string): Promise<ShortenResponse> {
    const body: Record<string, string> = { url };
    if (customSlug && customSlug.trim() !== '') {
      body.custom_slug = customSlug.trim();
    }

    const response = await fetch(`${BASE_URL}/api/shorten`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    return handleResponse<ShortenResponse>(response);
  },

  /**
   * Fetches usage analytics for a specific shortened URL.
   */
  async getStats(slug: string): Promise<StatsResponse> {
    const cleanSlug = encodeURIComponent(slug.trim());
    const response = await fetch(`${BASE_URL}/api/stats/${cleanSlug}`, {
      method: 'GET',
    });

    return handleResponse<StatsResponse>(response);
  },

  /**
   * Updates the target (original) URL destination associated with an existing slug.
   */
  async updateDestination(slug: string, newUrl: string): Promise<UpdateResponse> {
    const cleanSlug = encodeURIComponent(slug.trim());
    const response = await fetch(`${BASE_URL}/api/url/${cleanSlug}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: newUrl }),
    });

    return handleResponse<UpdateResponse>(response);
  },

  /**
   * Deletes a shortened URL record.
   */
  async deleteSlug(slug: string): Promise<DeleteResponse> {
    const cleanSlug = encodeURIComponent(slug.trim());
    const response = await fetch(`${BASE_URL}/api/url/${cleanSlug}`, {
      method: 'DELETE',
    });

    return handleResponse<DeleteResponse>(response);
  },

  /**
   * Lists all shortened URL records with cursor pagination support.
   */
  async listLinks(limit?: number, cursor?: string): Promise<ListLinksResponse> {
    const params = new URLSearchParams();
    if (limit !== undefined) {
      params.append('limit', limit.toString());
    }
    if (cursor) {
      params.append('cursor', cursor);
    }
    const queryString = params.toString();
    const url = `${BASE_URL}/api/links${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
    });

    return handleResponse<ListLinksResponse>(response);
  },

  /**
   * Resolves the full short URL link for a given slug.
   */
  getShortUrl(slug: string): string {
    return `${BASE_URL}/${slug}`;
  }
};
