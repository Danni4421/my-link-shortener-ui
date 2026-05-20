import { Effect } from "effect";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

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

export class HttpError {
  readonly _tag = "HttpError";
  constructor(readonly status: number, readonly error: string, readonly details?: any) {}
}

export class NetworkError {
  readonly _tag = "NetworkError";
  constructor(readonly message: string) {}
}

export class JsonParseError {
  readonly _tag = "JsonParseError";
  constructor(readonly message: string) {}
}

function fetchEffect(url: string, init?: RequestInit) {
  return Effect.tryPromise({
    try: () => fetch(url, init),
    catch: (error) => new NetworkError(String(error))
  }).pipe(
    Effect.flatMap((response): Effect.Effect<any, HttpError | JsonParseError, never> => {
      if (!response.ok) {
        return Effect.tryPromise({
          try: () => response.json(),
          catch: (error) => new JsonParseError(String(error))
        }).pipe(
          Effect.flatMap((errJson: any) => 
            Effect.fail(new HttpError(response.status, errJson.error || "Unknown Error", errJson.details))
          ),
          Effect.catchAll(() => 
            Effect.fail(new HttpError(response.status, `HTTP error! status: ${response.status}`))
          )
        );
      }
      return Effect.tryPromise({
        try: () => response.json(),
        catch: (error) => new JsonParseError(String(error))
      });
    })
  );
}

export const api = {
  /**
   * Generates a shortened URL slug for a given long URL.
   */
  shorten(url: string, customSlug?: string): Effect.Effect<ShortenResponse, HttpError | NetworkError | JsonParseError> {
    const body: Record<string, string> = { url };
    if (customSlug && customSlug.trim() !== '') {
      body.custom_slug = customSlug.trim();
    }
    return fetchEffect(`${BASE_URL}/api/shorten`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }) as Effect.Effect<ShortenResponse, HttpError | NetworkError | JsonParseError>;
  },

  /**
   * Fetches usage analytics for a specific shortened URL.
   */
  getStats(slug: string): Effect.Effect<StatsResponse, HttpError | NetworkError | JsonParseError> {
    const cleanSlug = encodeURIComponent(slug.trim());
    return fetchEffect(`${BASE_URL}/api/stats/${cleanSlug}`, {
      method: "GET",
    }) as Effect.Effect<StatsResponse, HttpError | NetworkError | JsonParseError>;
  },

  /**
   * Updates the target (original) URL destination associated with an existing slug.
   */
  updateDestination(slug: string, newUrl: string): Effect.Effect<UpdateResponse, HttpError | NetworkError | JsonParseError> {
    const cleanSlug = encodeURIComponent(slug.trim());
    return fetchEffect(`${BASE_URL}/api/url/${cleanSlug}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: newUrl }),
    }) as Effect.Effect<UpdateResponse, HttpError | NetworkError | JsonParseError>;
  },

  /**
   * Deletes a shortened URL record.
   */
  deleteSlug(slug: string): Effect.Effect<DeleteResponse, HttpError | NetworkError | JsonParseError> {
    const cleanSlug = encodeURIComponent(slug.trim());
    return fetchEffect(`${BASE_URL}/api/url/${cleanSlug}`, {
      method: "DELETE",
    }) as Effect.Effect<DeleteResponse, HttpError | NetworkError | JsonParseError>;
  },

  /**
   * Lists all shortened URL records with cursor pagination support.
   */
  listLinks(limit?: number, cursor?: string): Effect.Effect<ListLinksResponse, HttpError | NetworkError | JsonParseError> {
    const params = new URLSearchParams();
    if (limit !== undefined) {
      params.append('limit', limit.toString());
    }
    if (cursor) {
      params.append('cursor', cursor);
    }
    const queryString = params.toString();
    const url = `${BASE_URL}/api/links${queryString ? `?${queryString}` : ''}`;
    return fetchEffect(url, {
      method: "GET",
    }) as Effect.Effect<ListLinksResponse, HttpError | NetworkError | JsonParseError>;
  },

  /**
   * Resolves the full short URL link for a given slug.
   */
  getShortUrl(slug: string): string {
    return `${BASE_URL}/${slug}`;
  }
};
